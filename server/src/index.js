require("dotenv").config();

const crypto = require("crypto");
const path = require("path");
const express = require("express");
const cors = require("cors");
const rateLimit = require("express-rate-limit");

const multer = require("multer");
const { getGitHubAuthUrl, exchangeCodeForToken, fetchGitHubUser, signToken, CLIENT_URL } = require("./auth");
const { requireAuth, requireRole, clearCachedUser } = require("./middleware");
const {
  findOrCreateUser,
  getUser,
  updateUser,
  createTeam,
  getTeam,
  getTeamsByMentor,
  updateTeam,
  deleteTeam,
  findTeamByInviteCode,
  getTeamMembers,
  createTask,
  getTask,
  getTasksByTeam,
  createSubmission,
  getSubmission,
  getSubmissionsByTask,
  getSubmissionsByInternAndTask,
  getSubmissionsByTeam,
  updateSubmission,
  recoverStaleReviews,
  saveReview,
  getReview,
  getTeamAnalytics,
  getInternAnalytics,
  getTechStackScores,
  getTechStackSummary,
  getTechStackMembers,
  uploadSubmissionMedia,
  createNotification,
  getNotifications,
  getUnreadCount,
  markNotificationRead,
  markAllNotificationsRead,
  deleteAllNotifications,
} = require("./db");
const { fetchPRFiles, postReview, getPRHead, fetchRepoFiles, parseRepoUrl, commitReviewFiles, insertInlineComments, fetchRepoLanguages } = require("./github");
const { reviewFile, generateSummary } = require("./gemini");
const { parsePRFiles, getValidLineNumbers, isNoiseFile } = require("./diff-parser");

const app = express();
app.use(cors({ origin: CLIENT_URL, credentials: true }));

// Rate limiters
const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 30, message: { error: "Too many auth attempts, try again later" } });
const submissionLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 20, message: { error: "Too many submissions, try again later" } });

// File upload (max 5 files, 10MB each)
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024, files: 5 } });

// Capture raw body buffer for webhook signature verification, then parse JSON
app.use(express.json({
  limit: '25mb',
  verify: (req, _res, buf) => {
    req.rawBody = buf;
  },
}));

/**
 * Verify GitHub webhook signature (X-Hub-Signature-256).
 */
function verifyWebhookSignature(req, res, next) {
  const secret = process.env.GITHUB_WEBHOOK_SECRET;
  if (!secret) {
    console.warn("WARNING: GITHUB_WEBHOOK_SECRET not set, skipping signature verification");
    return next();
  }

  const signature = req.headers["x-hub-signature-256"];
  if (!signature) {
    return res.status(401).json({ error: "Missing signature header" });
  }

  const expected = "sha256=" + crypto.createHmac("sha256", secret).update(req.rawBody).digest("hex");

  const sigBuf = Buffer.from(signature);
  const expectedBuf = Buffer.from(expected);

  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return res.status(401).json({ error: "Invalid signature" });
  }

  next();
}

const SEVERITY_EMOJI = {
  critical: "\u{1F6A8}",
  warning: "\u{26A0}\u{FE0F}",
  suggestion: "\u{1F4A1}",
  praise: "\u{2B50}",
};

// ─── Auth Routes ─────────────────────────────────────────────────────────────

app.get("/auth/github", authLimiter, (req, res) => {
  res.redirect(getGitHubAuthUrl());
});

app.get("/auth/github/callback", authLimiter, async (req, res) => {
  const { code } = req.query;
  if (!code) return res.status(400).json({ error: "Missing code" });

  try {
    const accessToken = await exchangeCodeForToken(code);
    const ghUser = await fetchGitHubUser(accessToken);

    const user = await findOrCreateUser({
      githubId: ghUser.id,
      login: ghUser.login,
      name: ghUser.name,
      avatarUrl: ghUser.avatar_url,
      githubAccessToken: accessToken,
    });

    const token = signToken(user);
    res.redirect(`${CLIENT_URL}/auth/callback#token=${token}`);
  } catch (err) {
    console.error("OAuth callback error:", err);
    res.redirect(`${CLIENT_URL}/login?error=auth_failed`);
  }
});

app.get("/auth/me", requireAuth, (req, res) => {
  res.json({ user: req.user });
});

// ─── Team Routes ─────────────────────────────────────────────────────────────

app.post("/api/teams", requireAuth, async (req, res) => {
  const { name } = req.body;
  if (!name) return res.status(400).json({ error: "Team name is required" });

  const team = await createTeam(name, req.user.id);

  // Only set role/teamId if user doesn't have one yet (first team)
  if (!req.user.teamId) {
    await updateUser(req.user.id, { role: "mentor", teamId: team.id });
    clearCachedUser(req.user.id);
  }

  res.status(201).json({ team });
});

app.post("/api/teams/join", requireAuth, async (req, res) => {
  const { inviteCode } = req.body;
  if (!inviteCode) return res.status(400).json({ error: "Invite code is required" });

  if (req.user.teamId) {
    return res.status(400).json({ error: "You already belong to a team" });
  }

  const team = await findTeamByInviteCode(inviteCode);
  if (!team) return res.status(404).json({ error: "Invalid invite code" });

  await updateUser(req.user.id, { role: "intern", teamId: team.id });
  clearCachedUser(req.user.id);

  res.json({ team });
});

app.get("/api/teams", requireAuth, requireRole("mentor"), async (req, res) => {
  const teams = await getTeamsByMentor(req.user.id);
  // Enrich with member count
  const enriched = await Promise.all(
    teams.map(async (team) => {
      const members = await getTeamMembers(team.id);
      return { ...team, memberCount: members.length };
    })
  );
  res.json({ teams: enriched });
});

app.put("/api/teams/:teamId", requireAuth, requireRole("mentor"), async (req, res) => {
  const team = await getTeam(req.params.teamId);
  if (!team) return res.status(404).json({ error: "Team not found" });
  if (team.mentorId !== req.user.id) return res.status(403).json({ error: "Not your team" });

  const { name, description } = req.body;
  const updates = {};
  if (name) updates.name = name;
  if (description !== undefined) updates.description = description;

  await updateTeam(req.params.teamId, updates);
  res.json({ team: { ...team, ...updates } });
});

app.delete("/api/teams/:teamId", requireAuth, requireRole("mentor"), async (req, res) => {
  const team = await getTeam(req.params.teamId);
  if (!team) return res.status(404).json({ error: "Team not found" });
  if (team.mentorId !== req.user.id) return res.status(403).json({ error: "Not your team" });

  // Prevent deleting if only 1 team
  const allTeams = await getTeamsByMentor(req.user.id);
  if (allTeams.length <= 1) {
    return res.status(400).json({ error: "Cannot delete your only team" });
  }

  // Unassign all interns in this team
  const members = await getTeamMembers(req.params.teamId);
  const interns = members.filter((m) => m.role === "intern");
  await Promise.all(
    interns.map((intern) => {
      clearCachedUser(intern.id);
      return updateUser(intern.id, { teamId: null, role: null });
    })
  );

  // If deleting primary team, switch user's teamId to next remaining team
  if (req.user.id && team.id === (await getUser(req.user.id))?.teamId) {
    const nextTeam = allTeams.find((t) => t.id !== req.params.teamId);
    if (nextTeam) {
      await updateUser(req.user.id, { teamId: nextTeam.id });
      clearCachedUser(req.user.id);
    }
  }

  await deleteTeam(req.params.teamId);
  res.json({ success: true });
});

app.get("/api/teams/:teamId", requireAuth, async (req, res) => {
  const team = await getTeam(req.params.teamId);
  if (!team) return res.status(404).json({ error: "Team not found" });

  const members = await getTeamMembers(team.id);
  res.json({ team, members });
});

// ─── Task Routes ─────────────────────────────────────────────────────────────

app.post("/api/tasks", requireAuth, requireRole("mentor"), async (req, res) => {
  let task;
  try {
    const { title, description, deadline, attachments: rawAttachments } = req.body;
    let techStacks = req.body.techStacks;
    if (typeof techStacks === "string") {
      try { techStacks = JSON.parse(techStacks); } catch { techStacks = [techStacks]; }
    }
    if (!title) return res.status(400).json({ error: "Title is required" });

    // Validate attachments (base64 data URLs from client)
    let attachments = [];
    if (Array.isArray(rawAttachments)) {
      attachments = rawAttachments
        .filter((a) => a && a.name && a.url)
        .slice(0, 5)
        .map((a) => ({ name: a.name, type: a.type || "application/octet-stream", url: a.url }));
    }

    task = await createTask({
      teamId: req.user.teamId,
      createdBy: req.user.id,
      title,
      description: description || "",
      deadline: deadline || null,
      techStacks: Array.isArray(techStacks) ? techStacks : [],
      attachments,
    });

    res.status(201).json({ task });
  } catch (err) {
    console.error("Task creation error:", err);
    if (!res.headersSent) res.status(500).json({ error: "Failed to create task" });
    return;
  }

  // Notify all interns in the team about the new task
  try {
    const members = await getTeamMembers(req.user.teamId);
    const interns = members.filter((m) => m.role === "intern");
    await Promise.all(
      interns.map((intern) =>
        createNotification({
          userId: intern.id,
          type: "new_submission",
          title: "New Task Assigned",
          message: `"${task.title}" has been assigned to your team`,
          linkUrl: `/employee/tasks/${task.id}`,
          metadata: { taskId: task.id, taskTitle: task.title },
        })
      )
    );
  } catch (notifErr) {
    console.error("Failed to create task notifications:", notifErr.message);
  }
});

app.get("/api/tasks", requireAuth, async (req, res) => {
  if (!req.user.teamId) return res.json({ tasks: [] });
  const tasks = await getTasksByTeam(req.user.teamId);

  // Enrich tasks with submission stats for mentors
  if (req.user.role === "mentor") {
    const enriched = await Promise.all(
      tasks.map(async (task) => {
        const subs = await getSubmissionsByTask(task.id);
        // Pick latest submission per intern
        const latestByIntern = {};
        for (const s of subs) {
          const ts = s.submittedAt?._seconds || 0;
          if (!latestByIntern[s.internId] || ts > (latestByIntern[s.internId].submittedAt?._seconds || 0)) {
            latestByIntern[s.internId] = s;
          }
        }
        const latest = Object.values(latestByIntern);
        return {
          ...task,
          submissionCount: latest.length,
          pendingVerdictCount: latest.filter((s) => s.status === "reviewed" && !s.mentorVerdict).length,
          acceptedCount: latest.filter((s) => s.mentorVerdict === "accepted").length,
        };
      })
    );
    return res.json({ tasks: enriched });
  }

  // Enrich tasks with latest submission status for interns
  if (req.user.role === "intern") {
    const enriched = await Promise.all(
      tasks.map(async (task) => {
        const subs = await getSubmissionsByInternAndTask(req.user.id, task.id);
        if (subs.length === 0) return { ...task, latestStatus: null, latestSubmittedAt: null };
        const latest = subs[0]; // sorted newest-first
        const displayStatus = latest.mentorVerdict || latest.status;
        return { ...task, latestStatus: displayStatus, latestSubmittedAt: latest.submittedAt };
      })
    );
    return res.json({ tasks: enriched });
  }

  res.json({ tasks });
});

app.get("/api/tasks/:taskId", requireAuth, async (req, res) => {
  const task = await getTask(req.params.taskId);
  if (!task) return res.status(404).json({ error: "Task not found" });

  let submissions = [];
  if (req.user.role === "mentor") {
    submissions = await getSubmissionsByTask(task.id);

    // Enrich submissions with intern details and review score
    const enriched = await Promise.all(
      submissions.map(async (sub) => {
        const intern = await getUser(sub.internId);
        let reviewScore = null;
        if (sub.reviewId) {
          const review = await getReview(sub.reviewId);
          if (review) reviewScore = computeValidatedScore(review);
        }
        return {
          ...sub,
          internName: intern?.name || intern?.login || "Unknown",
          internLogin: intern?.login || "",
          internAvatarUrl: intern?.avatarUrl || "",
          reviewScore,
        };
      })
    );
    submissions = enriched;
  } else {
    submissions = await getSubmissionsByInternAndTask(req.user.id, task.id);
  }

  res.json({ task, submissions });
});

// ─── Submission Routes ───────────────────────────────────────────────────────

// Get recent submissions for mentor's team
app.get("/api/submissions/team", requireAuth, requireRole("mentor"), async (req, res) => {
  try {
    const limit = Math.min(parseInt(req.query.limit) || 20, 50);
    const subs = await getSubmissionsByTeam(req.user.teamId, limit);

    // Enrich with review scores
    const enriched = await Promise.all(
      subs.map(async (s) => {
        let reviewScore = null;
        if (s.reviewId) {
          const review = await getReview(s.reviewId);
          if (review) reviewScore = computeValidatedScore(review);
        }
        return { ...s, reviewScore };
      })
    );

    res.json({ submissions: enriched });
  } catch (err) {
    console.error("Error fetching team submissions:", err);
    res.status(500).json({ error: "Failed to fetch submissions" });
  }
});

app.post("/api/submissions", submissionLimiter, requireAuth, requireRole("intern"), async (req, res) => {
  const { taskId, repoUrl, notes } = req.body;
  if (!taskId || !repoUrl) return res.status(400).json({ error: "taskId and repoUrl are required" });

  const task = await getTask(taskId);
  if (!task) return res.status(404).json({ error: "Task not found" });
  if (task.teamId !== req.user.teamId) return res.status(403).json({ error: "Task not in your team" });

  const existingSubs = await getSubmissionsByInternAndTask(req.user.id, taskId);
  if (existingSubs.length > 0) {
    const latest = existingSubs[0]; // sorted newest-first
    if (latest.status !== "changes_requested" && latest.status !== "failed") {
      return res.status(400).json({ error: "You already submitted for this task" });
    }
  }

  let owner, repo;
  try {
    ({ owner, repo } = parseRepoUrl(repoUrl));
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }

  // Accept media as base64 data URLs from client
  let media = [];
  if (Array.isArray(req.body.media)) {
    media = req.body.media
      .filter((m) => m && m.name && m.url)
      .slice(0, 5)
      .map((m) => ({ name: m.name, type: m.type || "application/octet-stream", url: m.url }));
  }

  const attempt = existingSubs.length + 1;
  const submission = await createSubmission({ taskId, internId: req.user.id, repoUrl, attempt, techStacks: task.techStacks || [], notes: notes || "", media });
  res.status(201).json({ submission });

  // Notify admin of new submission
  try {
    await createNotification({
      userId: task.createdBy,
      type: "new_submission",
      title: "New Submission",
      message: `${req.user.name || req.user.login} submitted for "${task.title}"`,
      linkUrl: `/admin/tasks/${taskId}/submissions/${submission.id}`,
      metadata: { submissionId: submission.id, taskId, taskTitle: task.title, internName: req.user.name || req.user.login },
    });
  } catch (notifErr) {
    console.error("Failed to create new_submission notification:", notifErr.message);
  }

  // Background: run AI review (pass internId for private repo access)
  processSubmissionReview(submission.id, owner, repo, req.user.id).catch((err) => {
    console.error(`Error reviewing submission ${submission.id}:`, err);
  });
});

app.get("/api/submissions/:id", requireAuth, async (req, res) => {
  const submission = await getSubmission(req.params.id);
  if (!submission) return res.status(404).json({ error: "Submission not found" });

  // Enrich submission with intern details
  const intern = await getUser(submission.internId);
  let reviewScore = null;
  let review = null;
  if (submission.reviewId) {
    review = await getReview(submission.reviewId);
    if (review) reviewScore = computeValidatedScore(review);
  }
  const enrichedSubmission = {
    ...submission,
    internName: intern?.name || intern?.login || "Unknown",
    internLogin: intern?.login || "",
    internAvatarUrl: intern?.avatarUrl || "",
    reviewScore,
  };

  // Fetch previous attempts for the same intern+task (sorted newest-first)
  const allAttempts = await getSubmissionsByInternAndTask(submission.internId, submission.taskId);
  const previousAttempts = [];
  for (const att of allAttempts) {
    if (att.id === submission.id) continue;
    let attReview = null;
    if (att.reviewId) {
      attReview = await getReview(att.reviewId);
    }
    previousAttempts.push({ submission: att, review: attReview });
  }

  res.json({ submission: enrichedSubmission, review, previousAttempts });
});

app.patch("/api/submissions/:id/verdict", requireAuth, requireRole("mentor"), async (req, res) => {
  const { verdict, note, scoreOverride } = req.body;
  if (!verdict || !["accepted", "changes_requested"].includes(verdict)) {
    return res.status(400).json({ error: "verdict must be 'accepted' or 'changes_requested'" });
  }

  const submission = await getSubmission(req.params.id);
  if (!submission) return res.status(404).json({ error: "Submission not found" });

  // Verify the submission belongs to the mentor's team
  const task = await getTask(submission.taskId);
  if (!task || task.teamId !== req.user.teamId) {
    return res.status(403).json({ error: "Submission does not belong to your team" });
  }

  const updateData = {
    status: verdict,
    mentorVerdict: verdict,
    mentorNote: note || null,
    reviewedAt: new Date().toISOString(),
  };
  if (scoreOverride != null && typeof scoreOverride === 'number' && scoreOverride >= 0 && scoreOverride <= 10) {
    updateData.mentorScoreOverride = scoreOverride;
  }
  await updateSubmission(submission.id, updateData);

  // Notify intern of verdict
  try {
    const verdictLabel = verdict === "accepted" ? "Accepted" : "Changes Requested";
    await createNotification({
      userId: submission.internId,
      type: "verdict_received",
      title: verdictLabel,
      message: `Your submission for "${task.title}" was ${verdictLabel.toLowerCase()}`,
      linkUrl: `/employee/tasks/${submission.taskId}`,
      metadata: { submissionId: submission.id, taskId: submission.taskId, taskTitle: task.title, verdict },
    });
  } catch (notifErr) {
    console.error("Failed to create verdict_received notification:", notifErr.message);
  }

  res.json({ message: "Verdict recorded" });
});

// ─── Analytics Routes ─────────────────────────────────────────────────────────

app.get("/api/analytics", requireAuth, requireRole("mentor"), async (req, res) => {
  try {
    const analytics = await getTeamAnalytics(req.user.teamId);
    res.json({ analytics });
  } catch (err) {
    console.error("Analytics error:", err);
    res.status(500).json({ error: "Failed to load analytics" });
  }
});

app.get("/api/analytics/me", requireAuth, async (req, res) => {
  try {
    if (!req.user.teamId) return res.status(400).json({ error: "You are not in a team" });
    const analytics = await getInternAnalytics(req.user.id, req.user.teamId);
    if (!analytics) return res.status(404).json({ error: "User not found" });
    res.json({ analytics });
  } catch (err) {
    console.error("Intern analytics error:", err);
    res.status(500).json({ error: "Failed to load analytics" });
  }
});

app.get("/api/analytics/interns/:internId", requireAuth, requireRole("mentor"), async (req, res) => {
  try {
    const analytics = await getInternAnalytics(req.params.internId, req.user.teamId);
    if (!analytics) return res.status(404).json({ error: "Intern not found" });
    if (analytics.intern.id !== req.params.internId) return res.status(403).json({ error: "Intern not in your team" });
    res.json({ analytics });
  } catch (err) {
    console.error("Intern analytics error:", err);
    res.status(500).json({ error: "Failed to load analytics" });
  }
});

// ─── Skill Matrix & Tech Stack Routes ──────────────────────────────────────

app.get("/api/analytics/skill-matrix", requireAuth, async (req, res) => {
  try {
    const scores = await getTechStackScores(req.user.teamId);
    res.json({ scores });
  } catch (err) {
    console.error("Skill matrix error:", err);
    res.status(500).json({ error: "Failed to load skill matrix" });
  }
});

app.get("/api/analytics/tech-stacks", requireAuth, requireRole("mentor"), async (req, res) => {
  try {
    const techStacks = await getTechStackSummary(req.user.teamId);
    res.json({ techStacks });
  } catch (err) {
    console.error("Tech stacks error:", err);
    res.status(500).json({ error: "Failed to load tech stacks" });
  }
});

app.get("/api/analytics/tech-stacks/:techStack/members", requireAuth, requireRole("mentor"), async (req, res) => {
  try {
    const members = await getTechStackMembers(req.user.teamId, req.params.techStack);
    res.json({ members });
  } catch (err) {
    console.error("Tech stack members error:", err);
    res.status(500).json({ error: "Failed to load tech stack members" });
  }
});

// ─── Notification Routes ──────────────────────────────────────────────────────

app.get("/api/notifications", requireAuth, async (req, res) => {
  try {
    const limit = Math.min(parseInt(req.query.limit) || 20, 50);
    const notifications = await getNotifications(req.user.id, limit);
    res.json({ notifications });
  } catch (err) {
    console.error("Notifications error:", err);
    res.status(500).json({ error: "Failed to fetch notifications" });
  }
});

app.get("/api/notifications/unread-count", requireAuth, async (req, res) => {
  try {
    const count = await getUnreadCount(req.user.id);
    res.json({ count });
  } catch (err) {
    console.error("Unread count error:", err);
    res.status(500).json({ error: "Failed to fetch unread count" });
  }
});

app.patch("/api/notifications/read-all", requireAuth, async (req, res) => {
  try {
    await markAllNotificationsRead(req.user.id);
    res.json({ message: "All notifications marked as read" });
  } catch (err) {
    console.error("Mark all read error:", err);
    res.status(500).json({ error: "Failed to mark all as read" });
  }
});

app.delete("/api/notifications", requireAuth, async (req, res) => {
  try {
    await deleteAllNotifications(req.user.id);
    res.json({ message: "All notifications deleted" });
  } catch (err) {
    console.error("Delete all notifications error:", err);
    res.status(500).json({ error: "Failed to delete notifications" });
  }
});

app.patch("/api/notifications/:id/read", requireAuth, async (req, res) => {
  try {
    await markNotificationRead(req.params.id);
    res.json({ message: "Notification marked as read" });
  } catch (err) {
    console.error("Mark read error:", err);
    res.status(500).json({ error: "Failed to mark as read" });
  }
});

// ─── Webhook (unchanged) ────────────────────────────────────────────────────

app.post("/github/webhook", verifyWebhookSignature, async (req, res) => {
  const event = req.headers["x-github-event"];
  if (event !== "pull_request") {
    return res.status(200).json({ message: "Ignored non-PR event" });
  }

  const { action, pull_request, repository } = req.body;
  if (action !== "opened" && action !== "synchronize") {
    return res.status(200).json({ message: `Ignored PR action: ${action}` });
  }

  const owner = repository.owner.login;
  const repo = repository.name;
  const prNumber = pull_request.number;
  const author = pull_request.user.login;
  const fullRepo = `${owner}/${repo}`;

  console.log(`\nReviewing PR #${prNumber} on ${fullRepo} by ${author}`);
  res.status(200).json({ message: "Review started" });

  try {
    await processReview(owner, repo, prNumber, author, fullRepo);
  } catch (err) {
    console.error(`Error reviewing PR #${prNumber}:`, err);
  }
});

// ─── Health ──────────────────────────────────────────────────────────────────

app.get("/health", (req, res) => {
  res.json({ status: "ok" });
});

// ─── Helpers ─────────────────────────────────────────────────────────────────

/**
 * Validate and recalculate overallScore from categoryScores.
 * The LLM may return an incorrect weighted average, so we compute it ourselves.
 */
function computeValidatedScore(reviewOrSummary) {
  if (!reviewOrSummary) return null;
  const weights = { understanding: 30, quality: 25, correctness: 25, best_practices: 20 };
  const cs = reviewOrSummary.categoryScores;

  // Always prefer recalculating from categoryScores
  if (cs && typeof cs === "object") {
    let weightedSum = 0;
    let totalWeight = 0;
    for (const [cat, weight] of Object.entries(weights)) {
      const score = Number(cs[cat]?.score);
      if (!isNaN(score) && score >= 1 && score <= 10) {
        weightedSum += score * weight;
        totalWeight += weight;
      }
    }
    if (totalWeight > 0) {
      return Math.round((weightedSum / totalWeight) * 10) / 10;
    }
  }

  // Fallback: use raw score if valid 1-10
  const raw = Number(reviewOrSummary.overallScore);
  if (!isNaN(raw) && raw >= 1 && raw <= 10) {
    return Math.round(raw * 10) / 10;
  }

  // Last resort: clamp
  if (!isNaN(raw) && raw > 10) return 10;
  return null;
}

function extractCodeSnippet(content, line, contextLines = 3) {
  const lines = content.split("\n");
  const start = Math.max(0, line - 1 - contextLines);
  const end = Math.min(lines.length, line + contextLines);
  return lines.slice(start, end).map((text, i) => ({
    lineNumber: start + i + 1,
    text,
    isTarget: start + i + 1 === line,
  }));
}

function extractSnippetFromPatch(patch, targetLine, contextLines = 3) {
  if (!patch) return null;
  const patchLines = patch.split("\n");
  let currentLine = 0;
  const addedLines = []; // { lineNumber, text }

  for (const pl of patchLines) {
    const hunkMatch = pl.match(/^@@ -\d+(?:,\d+)? \+(\d+)(?:,\d+)? @@/);
    if (hunkMatch) {
      currentLine = parseInt(hunkMatch[1], 10);
      continue;
    }
    if (pl.startsWith("-")) continue; // removed line
    if (pl.startsWith("+")) {
      addedLines.push({ lineNumber: currentLine, text: pl.substring(1) });
      currentLine++;
    } else {
      // context line
      addedLines.push({ lineNumber: currentLine, text: pl.startsWith(" ") ? pl.substring(1) : pl });
      currentLine++;
    }
  }

  const targetIdx = addedLines.findIndex((l) => l.lineNumber === targetLine);
  if (targetIdx === -1) return null;

  const start = Math.max(0, targetIdx - contextLines);
  const end = Math.min(addedLines.length, targetIdx + contextLines + 1);
  return addedLines.slice(start, end).map((l) => ({
    lineNumber: l.lineNumber,
    text: l.text,
    isTarget: l.lineNumber === targetLine,
  }));
}

// ─── Review Processing ──────────────────────────────────────────────────────

async function processReview(owner, repo, prNumber, author, fullRepo, submissionId) {
  const [files, commitSha] = await Promise.all([
    fetchPRFiles(owner, repo, prNumber),
    getPRHead(owner, repo, prNumber),
  ]);

  console.log(`  Fetched ${files.length} files, HEAD: ${commitSha.substring(0, 7)}`);

  const parsedFiles = parsePRFiles(files);
  console.log(`  ${parsedFiles.length} reviewable files after filtering`);

  if (parsedFiles.length === 0) {
    console.log("  No reviewable files, skipping");
    return null;
  }

  const CONCURRENCY = 5;
  const fileReviews = [];

  for (let i = 0; i < parsedFiles.length; i += CONCURRENCY) {
    const batch = parsedFiles.slice(i, i + CONCURRENCY);
    const results = await Promise.allSettled(
      batch.map(async (pf) => {
        console.log(`  Reviewing: ${pf.filename}`);
        const comments = await reviewFile(pf.filename, pf.patch);

        const validLines = getValidLineNumbers(pf);
        const validComments = comments.filter((c) => {
          if (!validLines.has(c.line)) {
            console.log(`    Dropping comment on invalid line ${c.line} in ${pf.filename}`);
            return false;
          }
          return true;
        });

        console.log(`    ${validComments.length} valid comments in ${pf.filename}`);
        return { filename: pf.filename, comments: validComments, patch: pf.patch };
      })
    );

    for (const result of results) {
      if (result.status === "fulfilled") {
        fileReviews.push(result.value);
      } else {
        console.error(`  File review failed:`, result.reason);
      }
    }
  }

  const summary = await generateSummary(fileReviews);
  // Validate & recalculate overallScore from categoryScores
  summary.overallScore = computeValidatedScore(summary);
  console.log(`  Summary score: ${summary.overallScore}/10`);

  // Flatten comments with filename and code snippet attached
  const allComments = fileReviews.flatMap((fr) =>
    fr.comments.map((c) => ({
      ...c,
      filename: fr.filename,
      codeSnippet: extractSnippetFromPatch(fr.patch, c.line) || [],
    }))
  );

  const ghComments = fileReviews.flatMap((fr) =>
    fr.comments.map((c) => ({
      path: fr.filename,
      line: c.line,
      body: `${SEVERITY_EMOJI[c.severity] || ""} **[${(c.severity || "suggestion").toUpperCase()}]** ${c.comment}`,
    }))
  );

  const summaryBody = formatSummary(summary, fileReviews);

  if (ghComments.length > 0 || summaryBody) {
    await postReview(owner, repo, prNumber, commitSha, ghComments, summaryBody);
    console.log(`  Posted review with ${ghComments.length} inline comments`);
  }

  const reviewId = await saveReview({
    repo: fullRepo,
    prNumber,
    author,
    overallScore: summary.overallScore,
    categoryScores: summary.categoryScores || null,
    summary: summary.summary,
    keyFindings: summary.keyFindings,
    comments: allComments,
    submissionId: submissionId || null,
    summaryFileUrl: null,
  });
  console.log("  Review saved to Firestore");

  return reviewId;
}

// Map GitHub language names to our tech stack identifiers
const GITHUB_LANG_TO_TECH_STACK = {
  JavaScript: "nodejs",
  TypeScript: "typescript",
  Python: "python",
  Java: "java",
  "C#": "csharp",
  HTML: "react",      // often paired with React/Vue/Angular
  CSS: "tailwind",
  SCSS: "tailwind",
  Go: "nodejs",       // closest match
  Shell: "docker",    // often infrastructure
  Dockerfile: "docker",
  HCL: "aws",         // Terraform = AWS infra
};

// Detect tech stacks by checking repo languages + common config files
function detectTechStacks(languages, fileNames) {
  const stacks = new Set();

  // Map languages
  for (const lang of Object.keys(languages)) {
    const mapped = GITHUB_LANG_TO_TECH_STACK[lang];
    if (mapped) stacks.add(mapped);
  }

  // Detect frameworks/tools from config files
  const fileSet = new Set(fileNames.map((f) => f.toLowerCase()));
  const hasFile = (name) => fileSet.has(name);
  const hasFilePattern = (pattern) => [...fileSet].some((f) => f.includes(pattern));

  if (hasFile("package.json")) {
    // Check for specific frameworks from filenames
    if (hasFilePattern("next.config")) stacks.add("nextjs");
    if (hasFilePattern("angular.json")) stacks.add("angular");
    if (hasFilePattern("vue.config") || hasFilePattern(".vue")) stacks.add("vue");
    if (hasFilePattern("tailwind.config")) stacks.add("tailwind");
    if (hasFilePattern("graphql") || hasFilePattern(".graphql")) stacks.add("graphql");
  }
  if (hasFile("requirements.txt") || hasFile("pyproject.toml") || hasFile("setup.py")) stacks.add("python");
  if (hasFilePattern("django") || hasFile("manage.py")) stacks.add("django");
  if (hasFile("pom.xml") || hasFile("build.gradle")) stacks.add("java");
  if (hasFilePattern("spring")) stacks.add("spring");
  if (hasFile("dockerfile") || hasFile("docker-compose.yml") || hasFile("docker-compose.yaml")) stacks.add("docker");
  if (hasFilePattern(".sql")) stacks.add("sql");
  if (hasFile(".mongorc.js") || hasFilePattern("mongoose")) stacks.add("mongodb");

  // If we have TypeScript + next.config, remove generic nodejs
  if (stacks.has("nextjs") && stacks.has("nodejs")) stacks.delete("nodejs");
  // If React-related files exist, prefer react over generic HTML mapping
  if (hasFilePattern(".jsx") || hasFilePattern(".tsx")) {
    stacks.add("react");
    stacks.delete("nodejs"); // likely a frontend project
  }
  // Express detection
  if (hasFilePattern("express") || (stacks.has("nodejs") && !stacks.has("react") && !stacks.has("nextjs"))) {
    stacks.add("express");
  }

  return [...stacks];
}

async function processSubmissionReview(submissionId, owner, repo, internId) {
  await updateSubmission(submissionId, { status: "reviewing" });

  // Notify intern that review started
  try {
    const sub = await getSubmission(submissionId);
    const task = sub ? await getTask(sub.taskId) : null;
    if (sub && task) {
      await createNotification({
        userId: internId,
        type: "review_started",
        title: "Review Started",
        message: `Your submission for "${task.title}" is being reviewed`,
        linkUrl: `/employee/tasks/${sub.taskId}`,
        metadata: { submissionId, taskId: sub.taskId, taskTitle: task.title },
      });
    }
  } catch (notifErr) {
    console.error("Failed to create review_started notification:", notifErr.message);
  }

  try {
    const fullRepo = `${owner}/${repo}`;
    console.log(`\nReviewing repo ${fullRepo} directly`);

    // Use the intern's GitHub token for private repo access
    const intern = internId ? await getUser(internId) : null;
    const userToken = intern?.githubAccessToken || null;

    // Fetch all files directly from the default branch
    const { files, author } = await fetchRepoFiles(owner, repo, userToken);
    console.log(`  Fetched ${files.length} files from repo`);

    // Detect tech stacks from the actual repo
    try {
      const languages = await fetchRepoLanguages(owner, repo, userToken);
      const fileNames = files.map((f) => f.filename);
      const detectedStacks = detectTechStacks(languages, fileNames);
      console.log(`  Detected tech stacks: ${detectedStacks.join(", ") || "none"}`);
      if (detectedStacks.length > 0) {
        await updateSubmission(submissionId, { techStacks: detectedStacks });
      }
    } catch (langErr) {
      console.warn("  Could not detect repo languages:", langErr.message);
    }

    // Filter noise files (isNoiseFile imported at top of file)
    const reviewableFiles = files.filter((f) => !isNoiseFile(f.filename));
    console.log(`  ${reviewableFiles.length} reviewable files after filtering`);

    if (reviewableFiles.length === 0) {
      console.log("  No reviewable files, skipping");
      await updateSubmission(submissionId, { status: "reviewed", reviewId: null });
      return;
    }

    // Review files concurrently (max 5 at a time)
    const CONCURRENCY = 5;
    const fileReviews = [];

    for (let i = 0; i < reviewableFiles.length; i += CONCURRENCY) {
      const batch = reviewableFiles.slice(i, i + CONCURRENCY);
      const results = await Promise.allSettled(
        batch.map(async (file) => {
          console.log(`  Reviewing: ${file.filename}`);
          const numberedContent = file.content
            .split("\n")
            .map((line, idx) => `+${idx + 1}\t${line}`)
            .join("\n");

          const comments = await reviewFile(file.filename, numberedContent);

          const totalLines = file.content.split("\n").length;
          const validComments = comments.filter((c) => {
            if (c.line < 1 || c.line > totalLines) {
              console.log(`    Dropping comment on invalid line ${c.line} in ${file.filename}`);
              return false;
            }
            return true;
          });

          console.log(`    ${validComments.length} valid comments in ${file.filename}`);
          return { filename: file.filename, comments: validComments, originalContent: file.content };
        })
      );

      for (const result of results) {
        if (result.status === "fulfilled") {
          fileReviews.push(result.value);
        } else {
          console.error(`  File review failed:`, result.reason);
        }
      }
    }

    const summary = await generateSummary(fileReviews);
    // Validate & recalculate overallScore from categoryScores
    summary.overallScore = computeValidatedScore(summary);
    console.log(`  Summary score: ${summary.overallScore}/10`);

    // Flatten comments with filename and code snippet attached
    const allComments = fileReviews.flatMap((fr) =>
      fr.comments.map((c) => ({
        ...c,
        filename: fr.filename,
        codeSnippet: fr.originalContent ? extractCodeSnippet(fr.originalContent, c.line) : [],
      }))
    );

    // Build annotated files — insert inline comments into source code
    const annotatedFiles = [];
    for (const fr of fileReviews) {
      if (fr.comments.length === 0) continue;
      const commentsWithFilename = fr.comments.map((c) => ({ ...c, _filename: fr.filename }));
      const annotatedContent = insertInlineComments(fr.originalContent, commentsWithFilename);
      annotatedFiles.push({ filename: fr.filename, content: annotatedContent });
    }
    console.log(`  ${annotatedFiles.length} files annotated with inline comments`);

    // Commit annotated files + REVIEW_SUMMARY.md
    let summaryFileUrl = null;
    try {
      const summaryMd = generateSummaryMarkdown(summary, fileReviews, fullRepo, author);
      console.log(`  Committing with ${userToken ? "intern's OAuth token" : "server GITHUB_TOKEN"}...`);
      summaryFileUrl = await commitReviewFiles(owner, repo, annotatedFiles, summaryMd, userToken);
      console.log(`  Committed ${annotatedFiles.length} annotated files + REVIEW_SUMMARY.md`);
    } catch (err) {
      // If intern's token lacks push access, retry with server token
      if (err.status === 404 || err.status === 403) {
        console.warn(`  Intern token failed (${err.status}), retrying with server GITHUB_TOKEN...`);
        try {
          const summaryMd = generateSummaryMarkdown(summary, fileReviews, fullRepo, author);
          summaryFileUrl = await commitReviewFiles(owner, repo, annotatedFiles, summaryMd, null);
          console.log(`  Committed ${annotatedFiles.length} annotated files + REVIEW_SUMMARY.md (via server token)`);
        } catch (retryErr) {
          console.error("  Failed to commit review files (retry):", retryErr.message);
        }
      } else {
        console.error("  Failed to commit review files:", err.message);
      }
    }

    const reviewId = await saveReview({
      repo: fullRepo,
      prNumber: null,
      author,
      overallScore: summary.overallScore,
      categoryScores: summary.categoryScores || null,
      summary: summary.summary,
      keyFindings: summary.keyFindings,
      comments: allComments,
      submissionId,
      summaryFileUrl,
    });
    console.log("  Review saved to Firestore");

    await updateSubmission(submissionId, {
      status: "reviewed",
      reviewId: reviewId || null,
    });

    // Notify intern that review is complete
    try {
      const subForNotif = await getSubmission(submissionId);
      const taskForNotif = subForNotif ? await getTask(subForNotif.taskId) : null;
      if (subForNotif && taskForNotif) {
        await createNotification({
          userId: internId,
          type: "review_complete",
          title: "Review Complete",
          message: `Review complete for "${taskForNotif.title}"! Score: ${summary.overallScore}/10`,
          linkUrl: `/employee/tasks/${subForNotif.taskId}`,
          metadata: { submissionId, taskId: subForNotif.taskId, taskTitle: taskForNotif.title, score: summary.overallScore },
        });
      }
    } catch (notifErr) {
      console.error("Failed to create review_complete notification:", notifErr.message);
    }

    console.log(`  Submission ${submissionId} review complete`);
  } catch (err) {
    console.error(`  Submission ${submissionId} review failed:`, err);
    await updateSubmission(submissionId, { status: "failed" });
  }
}

function generateSummaryMarkdown(summary, fileReviews, fullRepo, author) {
  const totalComments = fileReviews.reduce((sum, fr) => sum + fr.comments.length, 0);
  const allComments = fileReviews.flatMap((fr) => fr.comments);
  const criticals = allComments.filter((c) => c.severity === "critical").length;
  const warnings = allComments.filter((c) => c.severity === "warning").length;
  const suggestions = allComments.filter((c) => c.severity === "suggestion").length;
  const praises = allComments.filter((c) => c.severity === "praise").length;

  let md = `# RYFT Code Review Summary\n\n`;
  md += `| Field | Detail |\n|-------|--------|\n`;
  md += `| **Repository** | \`${fullRepo}\` |\n`;
  md += `| **Author** | @${author} |\n`;
  md += `| **Review Date** | ${new Date().toISOString().split("T")[0]} |\n`;
  md += `| **Overall Score** | **${summary.overallScore}/10** |\n`;
  md += `| **Files Reviewed** | ${fileReviews.length} |\n`;
  md += `| **Total Comments** | ${totalComments} |\n\n`;

  md += `## Overall Assessment\n\n${summary.summary}\n\n`;

  if (summary.keyFindings && summary.keyFindings.length > 0) {
    md += `## Key Findings\n\n`;
    for (const finding of summary.keyFindings) {
      md += `- ${finding}\n`;
    }
    md += `\n`;
  }

  md += `## Comment Breakdown\n\n`;
  md += `| Severity | Count |\n|----------|-------|\n`;
  if (criticals > 0) md += `| \u{1F6A8} Critical | ${criticals} |\n`;
  if (warnings > 0) md += `| \u{26A0}\u{FE0F} Warning | ${warnings} |\n`;
  if (suggestions > 0) md += `| \u{1F4A1} Suggestion | ${suggestions} |\n`;
  if (praises > 0) md += `| \u{2B50} Praise | ${praises} |\n`;
  md += `\n`;

  md += `## Detailed Comments by File\n\n`;
  for (const fr of fileReviews) {
    if (fr.comments.length === 0) continue;
    md += `### \`${fr.filename}\`\n\n`;
    md += `| Line | Severity | Comment |\n|------|----------|---------|\n`;
    for (const c of fr.comments) {
      const emoji = SEVERITY_EMOJI[c.severity] || "";
      const escapedComment = c.comment.replace(/\|/g, "\\|").replace(/\n/g, " ");
      md += `| ${c.line} | ${emoji} ${c.severity} | ${escapedComment} |\n`;
    }
    md += `\n`;
  }

  md += `---\n*Generated by RYFT Reviewer — Powered by Gemini AI*\n`;
  return md;
}

function formatSummary(summary, fileReviews) {
  const totalComments = fileReviews.reduce((sum, fr) => sum + fr.comments.length, 0);
  const criticals = fileReviews.flatMap((fr) => fr.comments).filter((c) => c.severity === "critical").length;
  const warnings = fileReviews.flatMap((fr) => fr.comments).filter((c) => c.severity === "warning").length;

  let body = `## \u{1F916} RYFT Code Review\n\n`;
  body += `**Score: ${summary.overallScore}/10**\n\n`;
  body += `${summary.summary}\n\n`;

  if (summary.keyFindings && summary.keyFindings.length > 0) {
    body += `### Key Findings\n`;
    for (const finding of summary.keyFindings) {
      body += `- ${finding}\n`;
    }
    body += `\n`;
  }

  body += `### Stats\n`;
  body += `- **Files reviewed:** ${fileReviews.length}\n`;
  body += `- **Total comments:** ${totalComments}\n`;
  if (criticals > 0) body += `- **\u{1F6A8} Critical:** ${criticals}\n`;
  if (warnings > 0) body += `- **\u{26A0}\u{FE0F} Warnings:** ${warnings}\n`;

  body += `\n---\n*Powered by RYFT Reviewer*`;
  return body;
}

// ─── Serve Client (production) ───────────────────────────────────────────────

const clientDistPath = path.join(__dirname, "..", "..", "client", "dist");
app.use(express.static(clientDistPath));

// SPA fallback: serve index.html for any non-API route
app.get("/{*path}", (req, res) => {
  res.sendFile(path.join(clientDistPath, "index.html"));
});

// ─── Start Server ────────────────────────────────────────────────────────────

const PORT = process.env.PORT || 3000;
app.listen(PORT, async () => {
  console.log(`RYFT Reviewer running on port ${PORT}`);
  console.log(`Webhook endpoint: POST /github/webhook`);
  console.log(`Client URL: ${CLIENT_URL}`);

  // Recover submissions stuck in "reviewing" from a previous crash
  try {
    const recovered = await recoverStaleReviews();
    if (recovered > 0) {
      console.log(`Recovered ${recovered} stale submission(s) stuck in "reviewing" → set to "failed"`);
    }
  } catch (err) {
    console.error("Failed to recover stale reviews:", err.message);
  }
});
