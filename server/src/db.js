const admin = require("firebase-admin");
const path = require("path");
const crypto = require("crypto");

/**
 * Get the effective score for a submission.
 * If a mentor override exists, use it. Otherwise fall back to AI review score.
 */
function getEffectiveScore(review, submission) {
  if (submission?.mentorScoreOverride != null) {
    const override = Number(submission.mentorScoreOverride);
    if (!isNaN(override) && override >= 0 && override <= 10) {
      return Math.round(override * 10) / 10;
    }
  }
  return getValidScore(review);
}

/**
 * Extract a valid 1-10 score from a review.
 * Recalculates from categoryScores if the stored overallScore is out of range.
 */
function getValidScore(review) {
  if (!review) return null;
  const raw = Number(review.overallScore);

  // Recalculate from categoryScores if available (always prefer this)
  const cs = review.categoryScores;
  if (cs && typeof cs === "object") {
    const weights = { understanding: 30, quality: 25, correctness: 25, best_practices: 20 };
    let weightedSum = 0, totalWeight = 0;
    for (const [cat, weight] of Object.entries(weights)) {
      const s = Number(cs[cat]?.score);
      if (!isNaN(s) && s >= 1 && s <= 10) {
        weightedSum += s * weight;
        totalWeight += weight;
      }
    }
    if (totalWeight > 0) {
      return Math.round((weightedSum / totalWeight) * 10) / 10;
    }
  }

  // Fallback: use raw score if valid 1-10
  if (!isNaN(raw) && raw >= 1 && raw <= 10) return Math.round(raw * 10) / 10;

  // Last resort: clamp if it's a positive number
  if (!isNaN(raw) && raw > 10) return 10;
  if (!isNaN(raw) && raw > 0 && raw < 1) return 1;
  return null;
}

let initialized = false;

function initFirebase() {
  if (initialized) return;

  // Option 1: Base64-encoded service account JSON from env var (for cloud deployment)
  if (process.env.FIREBASE_SERVICE_ACCOUNT) {
    try {
      const serviceAccount = JSON.parse(
        Buffer.from(process.env.FIREBASE_SERVICE_ACCOUNT, "base64").toString("utf-8")
      );
      admin.initializeApp({ credential: admin.credential.cert(serviceAccount) });
      initialized = true;
      return;
    } catch (err) {
      console.error("Failed to parse FIREBASE_SERVICE_ACCOUNT env var:", err.message);
    }
  }

  // Option 2: Local serviceAccountKey.json file
  try {
    const serviceAccount = require(path.join(__dirname, "..", "serviceAccountKey.json"));
    admin.initializeApp({ credential: admin.credential.cert(serviceAccount) });
  } catch {
    console.warn("Firebase serviceAccountKey.json not found — Firestore disabled");
    admin.initializeApp({ projectId: "demo-project" });
  }
  initialized = true;
}

function getDb() {
  initFirebase();
  return admin.firestore();
}

// ─── Users ───────────────────────────────────────────────────────────────────

async function findOrCreateUser({ githubId, login, name, avatarUrl, githubAccessToken }) {
  const db = getDb();
  const snapshot = await db.collection("users").where("githubId", "==", githubId).limit(1).get();

  if (!snapshot.empty) {
    const doc = snapshot.docs[0];
    // Update the access token on every login so it stays fresh
    if (githubAccessToken) {
      await db.collection("users").doc(doc.id).update({ githubAccessToken, login, name: name || login, avatarUrl });
    }
    return { id: doc.id, ...doc.data(), githubAccessToken: githubAccessToken || doc.data().githubAccessToken };
  }

  const docRef = await db.collection("users").add({
    githubId,
    login,
    name: name || login,
    avatarUrl,
    githubAccessToken: githubAccessToken || null,
    role: null,
    teamId: null,
    createdAt: admin.firestore.FieldValue.serverTimestamp(),
  });

  return { id: docRef.id, githubId, login, name: name || login, avatarUrl, role: null, teamId: null };
}

async function getUser(uid) {
  const db = getDb();
  const doc = await db.collection("users").doc(uid).get();
  if (!doc.exists) return null;
  return { id: doc.id, ...doc.data() };
}

async function updateUser(uid, data) {
  const db = getDb();
  await db.collection("users").doc(uid).update(data);
}

// ─── Teams ───────────────────────────────────────────────────────────────────

async function createTeam(name, mentorId) {
  const db = getDb();
  const inviteCode = crypto.randomBytes(3).toString("hex"); // 6-char hex
  const docRef = await db.collection("teams").add({
    name,
    mentorId,
    inviteCode,
    createdAt: admin.firestore.FieldValue.serverTimestamp(),
  });
  return { id: docRef.id, name, mentorId, inviteCode };
}

async function getTeam(teamId) {
  const db = getDb();
  const doc = await db.collection("teams").doc(teamId).get();
  if (!doc.exists) return null;
  return { id: doc.id, ...doc.data() };
}

async function findTeamByInviteCode(inviteCode) {
  const db = getDb();
  const snapshot = await db.collection("teams").where("inviteCode", "==", inviteCode).limit(1).get();
  if (snapshot.empty) return null;
  const doc = snapshot.docs[0];
  return { id: doc.id, ...doc.data() };
}

async function getTeamMembers(teamId) {
  const db = getDb();
  const snapshot = await db.collection("users").where("teamId", "==", teamId).get();
  return snapshot.docs.map((doc) => {
    const data = doc.data();
    delete data.githubAccessToken;
    return { id: doc.id, ...data };
  });
}

async function getTeamsByMentor(mentorId) {
  const db = getDb();
  const snapshot = await db.collection("teams").where("mentorId", "==", mentorId).get();
  return snapshot.docs
    .map((doc) => ({ id: doc.id, ...doc.data() }))
    .sort((a, b) => {
      const aTime = a.createdAt?._seconds || 0;
      const bTime = b.createdAt?._seconds || 0;
      return aTime - bTime;
    });
}

async function updateTeam(teamId, data) {
  const db = getDb();
  await db.collection("teams").doc(teamId).update(data);
}

async function deleteTeam(teamId) {
  const db = getDb();
  await db.collection("teams").doc(teamId).delete();
}

// ─── Tasks ───────────────────────────────────────────────────────────────────

async function createTask({ teamId, createdBy, title, description, deadline, techStacks, attachments }) {
  const db = getDb();
  const docRef = await db.collection("tasks").add({
    teamId,
    createdBy,
    title,
    description,
    deadline: deadline || null,
    techStacks: techStacks || [],
    attachments: attachments || [],
    createdAt: admin.firestore.FieldValue.serverTimestamp(),
  });
  return { id: docRef.id, teamId, createdBy, title, description, deadline, techStacks: techStacks || [], attachments: attachments || [] };
}

async function getTask(taskId) {
  const db = getDb();
  const doc = await db.collection("tasks").doc(taskId).get();
  if (!doc.exists) return null;
  return { id: doc.id, ...doc.data() };
}

async function getTasksByTeam(teamId) {
  const db = getDb();
  const snapshot = await db.collection("tasks").where("teamId", "==", teamId).get();
  return snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() })).sort((a, b) => {
    const aTime = a.createdAt?._seconds || 0;
    const bTime = b.createdAt?._seconds || 0;
    return bTime - aTime;
  });
}

// ─── Storage ─────────────────────────────────────────────────────────────────

function getBucket() {
  initFirebase();
  return admin.storage().bucket(`${admin.app().options.credential ? "code-reviewer-75c83.firebasestorage.app" : "demo-project.appspot.com"}`);
}

async function uploadSubmissionMedia(files) {
  const bucket = getBucket();
  const uploaded = [];
  for (const file of files) {
    const ext = path.extname(file.originalname) || "";
    const destPath = `submissions/${crypto.randomUUID()}${ext}`;
    const blob = bucket.file(destPath);
    await blob.save(file.buffer, {
      metadata: { contentType: file.mimetype },
      public: true,
    });
    try {
      await blob.makePublic();
    } catch (e) {
      console.warn("makePublic failed (may already be public via bucket policy):", e.message);
    }
    const publicUrl = `https://storage.googleapis.com/${bucket.name}/${destPath}`;
    uploaded.push({
      name: file.originalname,
      type: file.mimetype,
      url: publicUrl,
    });
  }
  return uploaded;
}

// ─── Submissions ─────────────────────────────────────────────────────────────

async function createSubmission({ taskId, internId, repoUrl, attempt, techStacks, notes, media }) {
  const db = getDb();
  const docRef = await db.collection("submissions").add({
    taskId,
    internId,
    repoUrl,
    attempt: attempt || 1,
    status: "pending",
    reviewId: null,
    mentorVerdict: null,
    mentorNote: null,
    techStacks: techStacks || [],
    notes: notes || "",
    media: media || [],
    submittedAt: admin.firestore.FieldValue.serverTimestamp(),
    reviewedAt: null,
  });
  return { id: docRef.id, taskId, internId, repoUrl, attempt: attempt || 1, status: "pending", techStacks: techStacks || [], notes: notes || "", media: media || [] };
}

async function getSubmission(submissionId) {
  const db = getDb();
  const doc = await db.collection("submissions").doc(submissionId).get();
  if (!doc.exists) return null;
  return { id: doc.id, ...doc.data() };
}

async function getSubmissionsByTask(taskId) {
  const db = getDb();
  const snapshot = await db.collection("submissions").where("taskId", "==", taskId).get();
  return snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() })).sort((a, b) => {
    const aTime = a.submittedAt?._seconds || 0;
    const bTime = b.submittedAt?._seconds || 0;
    return bTime - aTime;
  });
}

async function getSubmissionsByInternAndTask(internId, taskId) {
  const db = getDb();
  const snapshot = await db
    .collection("submissions")
    .where("internId", "==", internId)
    .where("taskId", "==", taskId)
    .get();
  return snapshot.docs
    .map((doc) => ({ id: doc.id, ...doc.data() }))
    .sort((a, b) => {
      const aTime = a.submittedAt?._seconds || 0;
      const bTime = b.submittedAt?._seconds || 0;
      return bTime - aTime; // newest first
    });
}

async function getSubmissionsByIntern(internId) {
  const db = getDb();
  const snapshot = await db.collection("submissions").where("internId", "==", internId).get();
  return snapshot.docs
    .map((doc) => ({ id: doc.id, ...doc.data() }))
    .sort((a, b) => {
      const aTime = a.submittedAt?._seconds || 0;
      const bTime = b.submittedAt?._seconds || 0;
      return bTime - aTime;
    });
}

async function getSubmissionsByTeam(teamId, limit = 20) {
  const db = getDb();
  // Get all tasks for this team first
  const taskSnap = await db.collection("tasks").where("teamId", "==", teamId).get();
  const taskIds = taskSnap.docs.map((d) => d.id);
  if (taskIds.length === 0) return [];

  const taskMap = {};
  taskSnap.docs.forEach((d) => { taskMap[d.id] = { title: d.data().title, description: d.data().description || "", techStacks: d.data().techStacks || [] }; });

  // Firestore 'in' supports max 30 values per query
  const chunks = [];
  for (let i = 0; i < taskIds.length; i += 30) chunks.push(taskIds.slice(i, i + 30));

  let allSubs = [];
  for (const chunk of chunks) {
    const snap = await db.collection("submissions").where("taskId", "in", chunk).get();
    allSubs.push(...snap.docs.map((d) => ({ id: d.id, ...d.data() })));
  }

  // Sort newest first and limit
  allSubs.sort((a, b) => (b.submittedAt?._seconds || 0) - (a.submittedAt?._seconds || 0));
  if (limit) allSubs = allSubs.slice(0, limit);

  // Enrich with task title and intern info
  const internIds = [...new Set(allSubs.map((s) => s.internId))];
  const internMap = {};
  for (const iid of internIds) {
    const u = await getUser(iid);
    if (u) internMap[iid] = u;
  }

  return allSubs.map((s) => ({
    ...s,
    submittedAt: s.submittedAt?._seconds ? new Date(s.submittedAt._seconds * 1000).toISOString() : null,
    reviewedAt: s.reviewedAt?._seconds ? new Date(s.reviewedAt._seconds * 1000).toISOString() : null,
    taskTitle: taskMap[s.taskId]?.title || "Unknown Task",
    taskDescription: taskMap[s.taskId]?.description || "",
    taskTechStacks: taskMap[s.taskId]?.techStacks || [],
    internName: internMap[s.internId]?.name || internMap[s.internId]?.login || "Unknown",
    internLogin: internMap[s.internId]?.login || "",
    internAvatarUrl: internMap[s.internId]?.avatarUrl || "",
  }));
}

async function updateSubmission(submissionId, data) {
  const db = getDb();
  await db.collection("submissions").doc(submissionId).update(data);
}

/**
 * Find all submissions stuck in "reviewing" status and reset them to "failed".
 * Called on server startup to recover from crashes mid-review.
 */
async function recoverStaleReviews() {
  const db = getDb();
  const snapshot = await db.collection("submissions").where("status", "==", "reviewing").get();
  if (snapshot.empty) return 0;

  const batch = db.batch();
  snapshot.docs.forEach((doc) => {
    batch.update(doc.ref, { status: "failed" });
  });
  await batch.commit();

  return snapshot.size;
}

// ─── Reviews ─────────────────────────────────────────────────────────────────

async function saveReview({ repo, prNumber, author, overallScore, categoryScores, summary, keyFindings, comments, submissionId, summaryFileUrl }) {
  const db = getDb();
  const docRef = await db.collection("reviews").add({
    repo,
    prNumber,
    author,
    overallScore,
    categoryScores: categoryScores || null,
    summary,
    keyFindings: keyFindings || [],
    comments,
    submissionId: submissionId || null,
    summaryFileUrl: summaryFileUrl || null,
    createdAt: admin.firestore.FieldValue.serverTimestamp(),
  });
  return docRef.id;
}

async function getReview(reviewId) {
  const db = getDb();
  const doc = await db.collection("reviews").doc(reviewId).get();
  if (!doc.exists) return null;
  return { id: doc.id, ...doc.data() };
}

async function getReviews(repo, prNumber) {
  const db = getDb();
  const snapshot = await db
    .collection("reviews")
    .where("repo", "==", repo)
    .where("prNumber", "==", prNumber)
    .orderBy("createdAt", "desc")
    .get();
  return snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
}

// ─── Analytics ────────────────────────────────────────────────────────────────

async function getTeamAnalytics(teamId) {
  const [members, tasks] = await Promise.all([
    getTeamMembers(teamId),
    getTasksByTeam(teamId),
  ]);

  const interns = members.filter((m) => m.role === "intern");

  // Fetch all submissions for all tasks in parallel
  const submissionsByTask = await Promise.all(
    tasks.map(async (task) => ({
      taskId: task.id,
      taskTitle: task.title,
      taskDescription: task.description || '',
      techStacks: task.techStacks || [],
      deadline: task.deadline || null,
      submissions: await getSubmissionsByTask(task.id),
    }))
  );

  const allSubmissions = submissionsByTask.flatMap((t) => t.submissions);

  // Fetch all reviews in parallel
  const reviewsById = {};
  const reviewIds = [...new Set(allSubmissions.filter((s) => s.reviewId).map((s) => s.reviewId))];
  const reviews = await Promise.all(reviewIds.map((id) => getReview(id)));
  reviews.forEach((r) => { if (r) reviewsById[r.id] = r; });

  // Pick only the latest submission per intern+task for metrics
  const latestByKey = {};
  for (const sub of allSubmissions) {
    const key = `${sub.internId}__${sub.taskId}`;
    const ts = sub.submittedAt?._seconds || 0;
    if (!latestByKey[key] || ts > (latestByKey[key].submittedAt?._seconds || 0)) {
      latestByKey[key] = sub;
    }
  }
  const latestSubmissions = Object.values(latestByKey);

  // --- Team Overview ---
  const statusCounts = { pending: 0, reviewing: 0, reviewed: 0, accepted: 0, changes_requested: 0, failed: 0 };
  const scores = [];
  let acceptedCount = 0;

  for (const sub of latestSubmissions) {
    statusCounts[sub.status] = (statusCounts[sub.status] || 0) + 1;
    if (sub.status === "accepted") acceptedCount++;
    if (sub.reviewId && reviewsById[sub.reviewId]) {
      const score = getEffectiveScore(reviewsById[sub.reviewId], sub);
      if (score != null) scores.push(score);
    }
  }

  const teamOverview = {
    totalTasks: tasks.length,
    totalSubmissions: latestSubmissions.length,
    avgScore: scores.length > 0 ? Math.round((scores.reduce((a, b) => a + b, 0) / scores.length) * 10) / 10 : null,
    acceptanceRate: latestSubmissions.length > 0 ? Math.round((acceptedCount / latestSubmissions.length) * 100) : 0,
    statusBreakdown: statusCounts,
  };

  // --- Intern Performance (uses latest submission per task) ---
  const internPerformance = interns.map((intern) => {
    const internLatest = latestSubmissions.filter((s) => s.internId === intern.id);
    const internScores = [];
    let accepted = 0;
    let criticals = 0;
    let warnings = 0;
    let lastSubmission = null;

    for (const sub of internLatest) {
      if (sub.status === "accepted") accepted++;
      const ts = sub.submittedAt?._seconds || 0;
      if (!lastSubmission || ts > lastSubmission) lastSubmission = ts;

      if (sub.reviewId && reviewsById[sub.reviewId]) {
        const review = reviewsById[sub.reviewId];
        const score = getEffectiveScore(review, sub);
        if (score != null) internScores.push(score);
        if (review.comments) {
          for (const c of review.comments) {
            if (c.severity === "critical") criticals++;
            if (c.severity === "warning") warnings++;
          }
        }
      }
    }

    return {
      id: intern.id,
      name: intern.name || intern.login,
      login: intern.login,
      avatarUrl: intern.avatarUrl,
      submissions: internLatest.length,
      avgScore: internScores.length > 0 ? Math.round((internScores.reduce((a, b) => a + b, 0) / internScores.length) * 10) / 10 : null,
      acceptanceRate: internLatest.length > 0 ? Math.round((accepted / internLatest.length) * 100) : 0,
      criticals,
      warnings,
      lastSubmission: lastSubmission ? new Date(lastSubmission * 1000).toISOString() : null,
    };
  });

  // --- Code Quality Insights (uses latest submissions only) ---
  const severityCounts = { critical: 0, warning: 0, suggestion: 0, praise: 0 };
  const scoreTimeline = [];

  for (const sub of latestSubmissions) {
    if (sub.reviewId && reviewsById[sub.reviewId]) {
      const review = reviewsById[sub.reviewId];
      if (review.comments) {
        for (const c of review.comments) {
          severityCounts[c.severity] = (severityCounts[c.severity] || 0) + 1;
        }
      }

      const intern = interns.find((i) => i.id === sub.internId);
      const taskInfo = submissionsByTask.find((t) => t.taskId === sub.taskId);
      scoreTimeline.push({
        submissionId: sub.id,
        internName: intern?.name || intern?.login || "Unknown",
        taskTitle: taskInfo?.taskTitle || "Unknown Task",
        score: getEffectiveScore(review, sub),
        date: sub.submittedAt?._seconds ? new Date(sub.submittedAt._seconds * 1000).toISOString() : null,
      });
    }
  }

  scoreTimeline.sort((a, b) => (a.date || "").localeCompare(b.date || ""));

  const codeQualityInsights = { severityCounts, scoreTimeline };

  // --- Task Completion (uses latest submission per intern) ---
  const taskCompletion = submissionsByTask.map(({ taskId, taskTitle, taskDescription, techStacks, deadline, submissions }) => {
    // Pick latest submission per intern for this task
    const latestPerIntern = {};
    for (const sub of submissions) {
      const ts = sub.submittedAt?._seconds || 0;
      if (!latestPerIntern[sub.internId] || ts > (latestPerIntern[sub.internId].submittedAt?._seconds || 0)) {
        latestPerIntern[sub.internId] = sub;
      }
    }
    const taskLatest = Object.values(latestPerIntern);
    const accepted = taskLatest.filter((s) => s.status === "accepted").length;
    const changesRequested = taskLatest.filter((s) => s.status === "changes_requested").length;
    const reviewing = taskLatest.filter((s) => s.status === "reviewing" || s.status === "pending").length;
    const pendingVerdict = taskLatest.filter((s) => s.status === "reviewed" && !s.mentorVerdict).length;
    const taskScores = taskLatest
      .filter((s) => s.reviewId && reviewsById[s.reviewId])
      .map((s) => getEffectiveScore(reviewsById[s.reviewId], s))
      .filter((s) => s != null);
    const highScore = taskScores.length > 0 ? Math.max(...taskScores) : null;
    const lowScore = taskScores.length > 0 ? Math.min(...taskScores) : null;

    return {
      taskId,
      title: taskTitle,
      description: taskDescription,
      techStacks,
      deadline,
      submitted: taskLatest.length,
      totalInterns: interns.length,
      accepted,
      changesRequested,
      reviewing,
      pendingVerdict,
      avgScore: taskScores.length > 0 ? Math.round((taskScores.reduce((a, b) => a + b, 0) / taskScores.length) * 10) / 10 : null,
      highScore,
      lowScore,
    };
  });

  return { teamOverview, internPerformance, codeQualityInsights, taskCompletion };
}

// ─── Intern Analytics ─────────────────────────────────────────────────────────

async function getInternAnalytics(internId, teamId) {
  const [intern, tasks, internSubmissions] = await Promise.all([
    getUser(internId),
    getTasksByTeam(teamId),
    getSubmissionsByIntern(internId),
  ]);

  if (!intern) return null;

  // Build task lookups for submissions list
  const taskTitleMap = {};
  const taskDescMap = {};
  const taskTechStackMap = {};
  for (const task of tasks) {
    taskTitleMap[task.id] = task.title;
    taskDescMap[task.id] = task.description || '';
    taskTechStackMap[task.id] = task.techStacks || [];
  }

  // Fetch all reviews in parallel
  const reviewIds = [...new Set(internSubmissions.filter((s) => s.reviewId).map((s) => s.reviewId))];
  const reviews = await Promise.all(reviewIds.map((id) => getReview(id)));
  const reviewsById = {};
  reviews.forEach((r) => { if (r) reviewsById[r.id] = r; });

  // Pick latest submission per task for overview metrics
  const latestByTask = {};
  for (const sub of internSubmissions) {
    const ts = sub.submittedAt?._seconds || 0;
    if (!latestByTask[sub.taskId] || ts > (latestByTask[sub.taskId].submittedAt?._seconds || 0)) {
      latestByTask[sub.taskId] = sub;
    }
  }
  const latestSubs = Object.values(latestByTask);

  // Build overview (based on latest submission per task)
  let totalScore = 0;
  let scoreCount = 0;
  let acceptedCount = 0;
  let criticals = 0;
  let warnings = 0;
  let suggestions = 0;
  let praises = 0;

  for (const sub of latestSubs) {
    if (sub.status === "accepted") acceptedCount++;
    if (sub.reviewId && reviewsById[sub.reviewId]) {
      const review = reviewsById[sub.reviewId];
      const score = getEffectiveScore(review, sub);
      if (score != null) { totalScore += score; scoreCount++; }
      if (review.comments) {
        for (const c of review.comments) {
          if (c.severity === "critical") criticals++;
          else if (c.severity === "warning") warnings++;
          else if (c.severity === "suggestion") suggestions++;
          else if (c.severity === "praise") praises++;
        }
      }
    }
  }

  // Build per-tech-stack scores from latest submissions
  const taskMap = {};
  for (const task of tasks) taskMap[task.id] = task;

  const techScores = {};
  for (const sub of latestSubs) {
    if (!sub.reviewId || !reviewsById[sub.reviewId]) continue;
    const review = reviewsById[sub.reviewId];
    const score = getEffectiveScore(review, sub);
    if (score == null) continue;

    const task = taskMap[sub.taskId];
    const techStacks = task?.techStacks || sub.techStacks || [];
    for (const tech of techStacks) {
      if (!techScores[tech]) techScores[tech] = { total: 0, count: 0 };
      techScores[tech].total += score;
      techScores[tech].count += 1;
    }
  }

  const techStackScores = {};
  for (const [tech, data] of Object.entries(techScores)) {
    techStackScores[tech] = {
      average: Math.round((data.total / data.count) * 10) / 10,
      count: data.count,
    };
  }

  const overview = {
    totalSubmissions: latestSubs.length,
    avgScore: scoreCount > 0 ? Math.round((totalScore / scoreCount) * 10) / 10 : null,
    acceptanceRate: latestSubs.length > 0 ? Math.round((acceptedCount / latestSubs.length) * 100) : 0,
    criticals,
    warnings,
    suggestions,
    praises,
    techStackScores,
  };

  // Build submissions list
  const submissionsList = internSubmissions.map((sub) => {
    const review = sub.reviewId ? reviewsById[sub.reviewId] : null;
    const severityCounts = { critical: 0, warning: 0, suggestion: 0, praise: 0 };
    if (review?.comments) {
      for (const c of review.comments) {
        severityCounts[c.severity] = (severityCounts[c.severity] || 0) + 1;
      }
    }
    return {
      id: sub.id,
      taskId: sub.taskId,
      taskTitle: taskTitleMap[sub.taskId] || "Unknown Task",
      taskDescription: taskDescMap[sub.taskId] || "",
      techStacks: taskTechStackMap[sub.taskId] || [],
      repoUrl: sub.repoUrl,
      status: sub.status,
      mentorVerdict: sub.mentorVerdict,
      mentorNote: sub.mentorNote,
      score: review ? getEffectiveScore(review, sub) : null,
      categoryScores: review?.categoryScores || null,
      summary: review?.summary || null,
      severityCounts,
      submittedAt: sub.submittedAt?._seconds ? new Date(sub.submittedAt._seconds * 1000).toISOString() : null,
    };
  }).sort((a, b) => (b.submittedAt || "").localeCompare(a.submittedAt || ""));

  // Build task coverage (uses latest submission per task)
  const taskCoverage = tasks.map((task) => {
    const sub = latestByTask[task.id] || null;
    const review = sub?.reviewId ? reviewsById[sub.reviewId] : null;
    return {
      taskId: task.id,
      title: task.title,
      techStacks: task.techStacks || [],
      submitted: !!sub,
      score: review ? getEffectiveScore(review, sub) : null,
      status: sub?.status || null,
    };
  });

  return {
    intern: { id: intern.id, name: intern.name || intern.login, login: intern.login, avatarUrl: intern.avatarUrl },
    overview,
    submissions: submissionsList,
    taskCoverage,
  };
}

// ─── Tech Stack Scores ──────────────────────────────────────────────────────

async function getTechStackScores(teamId) {
  const [members, tasks] = await Promise.all([
    getTeamMembers(teamId),
    getTasksByTeam(teamId),
  ]);

  const interns = members.filter((m) => m.role === "intern");

  // Fetch all submissions for all tasks
  const submissionsByTask = await Promise.all(
    tasks.map(async (task) => ({
      taskId: task.id,
      techStacks: task.techStacks || [],
      submissions: await getSubmissionsByTask(task.id),
    }))
  );

  const allSubmissions = submissionsByTask.flatMap((t) => t.submissions);

  // Fetch all reviews
  const reviewIds = [...new Set(allSubmissions.filter((s) => s.reviewId).map((s) => s.reviewId))];
  const reviews = await Promise.all(reviewIds.map((id) => getReview(id)));
  const reviewsById = {};
  reviews.forEach((r) => { if (r) reviewsById[r.id] = r; });

  // Build tech stack lookup: taskId -> techStacks[]
  const taskTechStacks = {};
  submissionsByTask.forEach((t) => { taskTechStacks[t.taskId] = t.techStacks; });

  // Pick latest submission per intern+task
  const latestByKey = {};
  for (const sub of allSubmissions) {
    const key = `${sub.internId}__${sub.taskId}`;
    const ts = sub.submittedAt?._seconds || 0;
    if (!latestByKey[key] || ts > (latestByKey[key].submittedAt?._seconds || 0)) {
      latestByKey[key] = sub;
    }
  }
  const latestSubmissions = Object.values(latestByKey);

  // Build per-intern, per-tech scores
  const internScores = {};

  for (const sub of latestSubmissions) {
    if (!sub.reviewId || !reviewsById[sub.reviewId]) continue;
    const review = reviewsById[sub.reviewId];
    const score = getEffectiveScore(review, sub);
    if (score == null) continue;

    const techStacks = taskTechStacks[sub.taskId] || sub.techStacks || [];
    if (techStacks.length === 0) continue;

    if (!internScores[sub.internId]) {
      internScores[sub.internId] = { scores: {}, totalScore: 0, scoreCount: 0, accepted: 0, rejected: 0 };
    }
    const entry = internScores[sub.internId];

    for (const tech of techStacks) {
      if (!entry.scores[tech]) entry.scores[tech] = { total: 0, count: 0, average: 0 };
      entry.scores[tech].total += score;
      entry.scores[tech].count += 1;
      entry.scores[tech].average = entry.scores[tech].total / entry.scores[tech].count;
    }

    entry.totalScore += score;
    entry.scoreCount += 1;
    if (sub.status === "accepted") entry.accepted += 1;
    if (sub.status === "changes_requested") entry.rejected += 1;
  }

  // Format as EmployeeScore[]
  const internMap = {};
  interns.forEach((i) => { internMap[i.id] = i; });

  return Object.entries(internScores).map(([internId, data]) => {
    const intern = internMap[internId];
    return {
      employeeId: internId,
      name: intern?.name || intern?.login || null,
      avatar: intern?.avatarUrl || null,
      scores: data.scores,
      overallAverage: data.scoreCount > 0 ? Math.round((data.totalScore / data.scoreCount) * 10) / 10 : 0,
      totalTasksCompleted: data.accepted,
      totalTasksRejected: data.rejected,
    };
  });
}

async function getTechStackSummary(teamId) {
  const scores = await getTechStackScores(teamId);
  const members = await getTeamMembers(teamId);
  const interns = members.filter((m) => m.role === "intern");
  const internMap = {};
  interns.forEach((i) => { internMap[i.id] = i; });

  const techAgg = {};

  for (const emp of scores) {
    for (const [tech, data] of Object.entries(emp.scores)) {
      if (!techAgg[tech]) techAgg[tech] = { total: 0, count: 0, performers: [] };
      techAgg[tech].total += data.average;
      techAgg[tech].count += 1;
      const intern = internMap[emp.employeeId];
      techAgg[tech].performers.push({
        id: emp.employeeId,
        name: intern?.name || intern?.login || "Unknown",
        avatarUrl: intern?.avatarUrl || "",
        score: data.average,
        tasks: data.count,
      });
    }
  }

  return Object.entries(techAgg).map(([name, data]) => ({
    name,
    avgScore: data.count > 0 ? Math.round((data.total / data.count) * 10) / 10 : 0,
    submissions: data.count,
    topPerformers: data.performers.sort((a, b) => b.score - a.score).slice(0, 5),
  })).sort((a, b) => b.submissions - a.submissions);
}

async function getTechStackMembers(teamId, techStack) {
  const scores = await getTechStackScores(teamId);
  const members = await getTeamMembers(teamId);
  const internMap = {};
  members.forEach((m) => { internMap[m.id] = m; });

  return scores
    .filter((emp) => emp.scores[techStack] && emp.scores[techStack].count > 0)
    .map((emp) => {
      const intern = internMap[emp.employeeId];
      const data = emp.scores[techStack];
      return {
        id: emp.employeeId,
        name: intern?.name || intern?.login || "Unknown",
        login: intern?.login || "",
        avatarUrl: intern?.avatarUrl || "",
        score: data.average,
        tasks: data.count,
        overallAverage: emp.overallAverage,
      };
    })
    .sort((a, b) => b.score - a.score);
}

// ─── Notifications ────────────────────────────────────────────────────────────

async function createNotification({ userId, type, title, message, linkUrl, metadata }) {
  const db = getDb();
  const docRef = await db.collection("notifications").add({
    userId,
    type,
    title,
    message,
    read: false,
    linkUrl: linkUrl || null,
    metadata: metadata || {},
    createdAt: admin.firestore.FieldValue.serverTimestamp(),
  });
  return docRef.id;
}

async function getNotifications(userId, limit = 20) {
  const db = getDb();
  let snapshot;
  try {
    snapshot = await db
      .collection("notifications")
      .where("userId", "==", userId)
      .orderBy("createdAt", "desc")
      .limit(limit)
      .get();
  } catch (err) {
    // Fallback if composite index not yet built — fetch without ordering
    if (err.code === 9) {
      snapshot = await db
        .collection("notifications")
        .where("userId", "==", userId)
        .limit(limit)
        .get();
    } else {
      throw err;
    }
  }
  const results = snapshot.docs.map((doc) => {
    const data = doc.data();
    return {
      id: doc.id,
      ...data,
      createdAt: data.createdAt?._seconds
        ? new Date(data.createdAt._seconds * 1000).toISOString()
        : null,
    };
  });
  // Sort client-side in case we used the fallback
  results.sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || ""));
  return results;
}

async function getUnreadCount(userId) {
  const db = getDb();
  const snapshot = await db
    .collection("notifications")
    .where("userId", "==", userId)
    .where("read", "==", false)
    .get();
  return snapshot.size;
}

async function markNotificationRead(notificationId) {
  const db = getDb();
  await db.collection("notifications").doc(notificationId).update({ read: true });
}

async function markAllNotificationsRead(userId) {
  const db = getDb();
  const snapshot = await db
    .collection("notifications")
    .where("userId", "==", userId)
    .where("read", "==", false)
    .get();
  if (snapshot.empty) return;
  const batch = db.batch();
  snapshot.docs.forEach((doc) => batch.update(doc.ref, { read: true }));
  await batch.commit();
}

async function deleteAllNotifications(userId) {
  const db = getDb();
  const snapshot = await db
    .collection("notifications")
    .where("userId", "==", userId)
    .get();
  if (snapshot.empty) return;
  const batch = db.batch();
  snapshot.docs.forEach((doc) => batch.delete(doc.ref));
  await batch.commit();
}

module.exports = {
  findOrCreateUser,
  getUser,
  updateUser,
  createTeam,
  getTeam,
  findTeamByInviteCode,
  getTeamsByMentor,
  updateTeam,
  deleteTeam,
  getTeamMembers,
  createTask,
  getTask,
  getTasksByTeam,
  createSubmission,
  getSubmission,
  getSubmissionsByTask,
  getSubmissionsByIntern,
  getSubmissionsByInternAndTask,
  getSubmissionsByTeam,
  updateSubmission,
  recoverStaleReviews,
  saveReview,
  getReview,
  getReviews,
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
};
