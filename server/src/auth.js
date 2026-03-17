const jwt = require("jsonwebtoken");

const JWT_SECRET = process.env.JWT_SECRET;
if (!JWT_SECRET) {
  console.error("FATAL: JWT_SECRET environment variable is not set");
  process.exit(1);
}
const GITHUB_CLIENT_ID = process.env.GITHUB_CLIENT_ID;
const GITHUB_CLIENT_SECRET = process.env.GITHUB_CLIENT_SECRET;
if (!GITHUB_CLIENT_ID || !GITHUB_CLIENT_SECRET) {
  console.error("FATAL: GITHUB_CLIENT_ID and GITHUB_CLIENT_SECRET environment variables must be set");
  process.exit(1);
}
const CLIENT_URL = process.env.CLIENT_URL || process.env.RENDER_EXTERNAL_URL || "http://localhost:5173";

/**
 * Build the GitHub OAuth authorization URL.
 */
function getGitHubAuthUrl() {
  const params = new URLSearchParams({
    client_id: GITHUB_CLIENT_ID,
    scope: "read:user user:email repo",
  });
  return `https://github.com/login/oauth/authorize?${params}`;
}

/**
 * Exchange an OAuth code for a GitHub access token.
 */
async function exchangeCodeForToken(code) {
  const res = await fetch("https://github.com/login/oauth/access_token", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({
      client_id: GITHUB_CLIENT_ID,
      client_secret: GITHUB_CLIENT_SECRET,
      code,
    }),
  });
  const data = await res.json();
  if (data.error) throw new Error(data.error_description || data.error);
  return data.access_token;
}

/**
 * Fetch the GitHub user profile using an access token.
 */
async function fetchGitHubUser(accessToken) {
  const res = await fetch("https://api.github.com/user", {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) throw new Error("Failed to fetch GitHub user");
  return res.json();
}

/**
 * Sign a JWT for the given user.
 */
function signToken(user) {
  return jwt.sign(
    { uid: user.id, githubId: user.githubId, login: user.login, role: user.role, teamId: user.teamId },
    JWT_SECRET,
    { expiresIn: "7d" }
  );
}

/**
 * Verify and decode a JWT.
 */
function verifyToken(token) {
  return jwt.verify(token, JWT_SECRET);
}

module.exports = {
  getGitHubAuthUrl,
  exchangeCodeForToken,
  fetchGitHubUser,
  signToken,
  verifyToken,
  CLIENT_URL,
};
