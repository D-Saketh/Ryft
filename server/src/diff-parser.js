const parseDiff = require("parse-diff");

const NOISE_FILES = [
  "package-lock.json",
  "yarn.lock",
  "pnpm-lock.yaml",
  ".DS_Store",
  "REVIEW_SUMMARY.md",
];

const NOISE_EXTENSIONS = [
  ".min.js",
  ".min.css",
  ".map",
  ".png",
  ".jpg",
  ".jpeg",
  ".gif",
  ".svg",
  ".ico",
  ".woff",
  ".woff2",
  ".ttf",
  ".eot",
];

function isNoiseFile(filename) {
  if (NOISE_FILES.includes(filename.split("/").pop())) return true;
  return NOISE_EXTENSIONS.some((ext) => filename.endsWith(ext));
}

/**
 * Parse GitHub PR files into structured data with commentable lines.
 * @param {Array} files - GitHub API file objects (with filename, patch, status)
 * @returns {Array<{ filename: string, lines: Array<{ lineNumber: number, content: string, type: string }>, patch: string }>}
 */
function parsePRFiles(files) {
  const results = [];

  for (const file of files) {
    if (isNoiseFile(file.filename)) continue;
    if (file.status === "removed") continue;
    if (!file.patch) continue;

    // parse-diff expects a unified diff string with file headers
    const diffStr = `diff --git a/${file.filename} b/${file.filename}\n--- a/${file.filename}\n+++ b/${file.filename}\n${file.patch}`;
    const parsed = parseDiff(diffStr);

    if (!parsed.length) continue;

    const parsedFile = parsed[0];
    const lines = [];

    for (const chunk of parsedFile.chunks) {
      for (const change of chunk.changes) {
        // Only include added or normal (context) lines — these are commentable
        if (change.type === "add" || change.type === "normal") {
          lines.push({
            lineNumber: change.type === "add" ? change.ln : change.ln2,
            content: change.content,
            type: change.type,
          });
        }
      }
    }

    if (lines.length > 0) {
      results.push({
        filename: file.filename,
        lines,
        patch: file.patch,
      });
    }
  }

  return results;
}

/**
 * Get the set of valid line numbers that can receive inline comments.
 * GitHub only allows comments on lines present in the diff.
 */
function getValidLineNumbers(parsedFile) {
  return new Set(parsedFile.lines.map((l) => l.lineNumber));
}

module.exports = { parsePRFiles, getValidLineNumbers, isNoiseFile };
