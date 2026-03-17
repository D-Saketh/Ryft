const { Octokit } = require("@octokit/rest");

let octokit;

function getOctokit(token) {
  if (token) {
    return new Octokit({ auth: token });
  }
  if (!octokit) {
    if (!process.env.GITHUB_TOKEN) {
      throw new Error("GITHUB_TOKEN environment variable is not set");
    }
    octokit = new Octokit({ auth: process.env.GITHUB_TOKEN });
  }
  return octokit;
}

/**
 * Fetch the list of files changed in a PR, including patches.
 */
async function fetchPRFiles(owner, repo, prNumber) {
  const ok = getOctokit();
  return ok.paginate(ok.pulls.listFiles, {
    owner,
    repo,
    pull_number: prNumber,
    per_page: 100,
  });
}

/**
 * Post a review with inline comments and a summary body.
 */
async function postReview(owner, repo, prNumber, commitSha, comments, summaryBody) {
  const ok = getOctokit();
  await ok.pulls.createReview({
    owner,
    repo,
    pull_number: prNumber,
    commit_id: commitSha,
    body: summaryBody,
    event: "COMMENT",
    comments: comments.map((c) => ({
      path: c.path,
      line: c.line,
      body: c.body,
    })),
  });
}

/**
 * Get the latest commit SHA on a PR.
 */
async function getPRHead(owner, repo, prNumber) {
  const ok = getOctokit();
  const { data } = await ok.pulls.get({
    owner,
    repo,
    pull_number: prNumber,
  });
  return data.head.sha;
}

/**
 * Fetch all files from a repo's default branch directly (no PR/branch creation).
 * Returns an array of { filename, content } for each text file.
 */
async function fetchRepoFiles(owner, repo, userToken) {
  const ok = getOctokit(userToken);

  // Get the default branch and its tree
  const { data: repoData } = await ok.repos.get({ owner, repo });
  const defaultBranch = repoData.default_branch;

  const { data: ref } = await ok.git.getRef({ owner, repo, ref: `heads/${defaultBranch}` });
  const commitSha = ref.object.sha;

  const { data: tree } = await ok.git.getTree({
    owner,
    repo,
    tree_sha: commitSha,
    recursive: "true",
  });

  // Filter to only blob (file) entries, skip directories
  const fileEntries = tree.tree.filter((item) => item.type === "blob");

  // Fetch content concurrently (max 10 at a time, skip large/binary files)
  const CONCURRENCY = 10;
  const files = [];
  const fetchableEntries = fileEntries.filter((e) => e.size <= 100000);

  for (let i = 0; i < fetchableEntries.length; i += CONCURRENCY) {
    const batch = fetchableEntries.slice(i, i + CONCURRENCY);
    const results = await Promise.allSettled(
      batch.map(async (entry) => {
        const { data: blob } = await ok.git.getBlob({ owner, repo, file_sha: entry.sha });
        const content = Buffer.from(blob.content, "base64").toString("utf-8");
        return { filename: entry.path, content };
      })
    );

    for (const result of results) {
      if (result.status === "fulfilled") {
        files.push(result.value);
      }
      // Rejected = binary or unreadable file, skip silently
    }
  }

  return { files, author: repoData.owner.login, defaultBranch };
}

/**
 * Parse a GitHub repo URL into owner and repo name.
 */
function parseRepoUrl(url) {
  // Validate it's a proper GitHub URL to prevent SSRF
  let parsed;
  try {
    parsed = new URL(url);
  } catch {
    throw new Error(`Invalid GitHub repo URL: ${url}`);
  }
  if (parsed.hostname !== "github.com" && parsed.hostname !== "www.github.com") {
    throw new Error(`URL must be a github.com URL: ${url}`);
  }
  const match = url.match(/github\.com\/([^/]+)\/([^/.]+)/);
  if (!match) throw new Error(`Invalid GitHub repo URL: ${url}`);
  return { owner: match[1], repo: match[2] };
}

/**
 * Map file extension to comment syntax.
 */
function getCommentSyntax(filename) {
  const ext = filename.split(".").pop().toLowerCase();
  const lineComment = {
    js: "//", ts: "//", jsx: "//", tsx: "//", java: "//", c: "//", cpp: "//",
    cs: "//", go: "//", rs: "//", swift: "//", kt: "//", scala: "//", dart: "//",
    php: "//", m: "//", h: "//",
  };
  const hashComment = ["py", "rb", "sh", "bash", "zsh", "yaml", "yml", "toml", "r", "pl", "pm"];
  const htmlComment = ["html", "htm", "xml", "svg", "vue"];
  const cssComment = ["css", "scss", "sass", "less"];

  if (lineComment[ext]) return { start: `${lineComment[ext]} `, end: "" };
  if (hashComment.includes(ext)) return { start: "# ", end: "" };
  if (htmlComment.includes(ext)) return { start: "<!-- ", end: " -->" };
  if (cssComment.includes(ext)) return { start: "/* ", end: " */" };
  // Default to hash comment
  return { start: "# ", end: "" };
}

/**
 * Insert inline review comments into file content.
 * Comments are inserted ABOVE the target line.
 */
function insertInlineComments(content, comments) {
  const SEVERITY_EMOJI = { critical: "\u{1F6A8}", warning: "\u{26A0}\u{FE0F}", suggestion: "\u{1F4A1}", praise: "\u{2B50}" };
  const lines = content.split("\n");
  const filename = comments.length > 0 ? comments[0]._filename || "" : "";
  const { start, end } = getCommentSyntax(filename);

  // Sort comments by line number descending so insertions don't shift later line numbers
  const sorted = [...comments].sort((a, b) => b.line - a.line);

  for (const c of sorted) {
    const lineIdx = c.line - 1;
    if (lineIdx < 0 || lineIdx >= lines.length) continue;
    const emoji = SEVERITY_EMOJI[c.severity] || "";
    const tag = `[RYFT REVIEW - ${(c.severity || "suggestion").toUpperCase()}]`;
    const commentLine = `${start}${emoji} ${tag} ${c.comment}${end}`;
    lines.splice(lineIdx, 0, commentLine);
  }

  return lines.join("\n");
}

/**
 * Commit annotated source files + REVIEW_SUMMARY.md to a dedicated review branch.
 * Creates or force-updates a `ryft-review` branch so the intern's default branch stays clean.
 * Returns the GitHub URL to the summary file on the review branch.
 */
async function commitReviewFiles(owner, repo, annotatedFiles, summaryMarkdown, userToken) {
  const ok = getOctokit(userToken);

  const { data: repoData } = await ok.repos.get({ owner, repo });
  const defaultBranch = repoData.default_branch;
  const reviewBranch = "ryft-review";

  const { data: ref } = await ok.git.getRef({ owner, repo, ref: `heads/${defaultBranch}` });
  const parentSha = ref.object.sha;
  const { data: parentCommit } = await ok.git.getCommit({ owner, repo, commit_sha: parentSha });

  // Create blobs for all files to commit
  const treeEntries = [];

  // Annotated source files
  for (const file of annotatedFiles) {
    const { data: blob } = await ok.git.createBlob({
      owner,
      repo,
      content: Buffer.from(file.content).toString("base64"),
      encoding: "base64",
    });
    treeEntries.push({ path: file.filename, mode: "100644", type: "blob", sha: blob.sha });
  }

  // Summary markdown
  const { data: summaryBlob } = await ok.git.createBlob({
    owner,
    repo,
    content: Buffer.from(summaryMarkdown).toString("base64"),
    encoding: "base64",
  });
  treeEntries.push({ path: "REVIEW_SUMMARY.md", mode: "100644", type: "blob", sha: summaryBlob.sha });

  // Create tree and commit
  const { data: tree } = await ok.git.createTree({
    owner,
    repo,
    base_tree: parentCommit.tree.sha,
    tree: treeEntries,
  });

  // --- 1. Commit annotated files to the review branch ---
  const { data: reviewCommit } = await ok.git.createCommit({
    owner,
    repo,
    message: "Add RYFT code review — inline comments + summary",
    tree: tree.sha,
    parents: [parentSha],
  });

  try {
    await ok.git.createRef({
      owner,
      repo,
      ref: `refs/heads/${reviewBranch}`,
      sha: reviewCommit.sha,
    });
  } catch (err) {
    if (err.status === 422) {
      await ok.git.updateRef({
        owner,
        repo,
        ref: `heads/${reviewBranch}`,
        sha: reviewCommit.sha,
        force: true,
      });
    } else {
      throw err;
    }
  }

  return `https://github.com/${owner}/${repo}/blob/${reviewBranch}/REVIEW_SUMMARY.md`;
}

/**
 * Fetch the languages used in a repo via the GitHub Languages API.
 * Returns an object like { JavaScript: 50000, Python: 12000, ... }
 */
async function fetchRepoLanguages(owner, repo, userToken) {
  const ok = getOctokit(userToken);
  const { data } = await ok.repos.listLanguages({ owner, repo });
  return data;
}

module.exports = { fetchPRFiles, postReview, getPRHead, fetchRepoFiles, parseRepoUrl, commitReviewFiles, insertInlineComments, fetchRepoLanguages };
