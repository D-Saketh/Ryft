const { verifyToken } = require("./auth");
const { getUser, getTeam } = require("./db");

// Simple in-memory user cache (TTL: 5 minutes)
const userCache = new Map();
const CACHE_TTL = 5 * 60 * 1000;

function getCachedUser(uid) {
  const entry = userCache.get(uid);
  if (!entry) return null;
  if (Date.now() - entry.ts > CACHE_TTL) {
    userCache.delete(uid);
    return null;
  }
  return entry.user;
}

function setCachedUser(uid, user) {
  userCache.set(uid, { user, ts: Date.now() });
}

/**
 * Middleware: require a valid JWT. Attaches req.user (from cache or Firestore).
 */
async function requireAuth(req, res, next) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith("Bearer ")) {
    return res.status(401).json({ error: "Missing or invalid token" });
  }

  try {
    const decoded = verifyToken(header.split(" ")[1]);

    // Check cache first to reduce Firestore reads
    let user = getCachedUser(decoded.uid);
    if (!user) {
      user = await getUser(decoded.uid);
      if (!user) return res.status(401).json({ error: "User not found" });
      setCachedUser(decoded.uid, user);
    }

    req.user = user;

    // X-Team-Id header: allow mentors to switch active team context
    const requestedTeamId = req.headers["x-team-id"];
    if (requestedTeamId && user.role === "mentor") {
      const team = await getTeam(requestedTeamId);
      if (!team || team.mentorId !== user.id) {
        return res.status(403).json({ error: "You do not own this team" });
      }
      req.user = { ...user, teamId: requestedTeamId };
    }

    next();
  } catch (err) {
    return res.status(401).json({ error: "Invalid token" });
  }
}

/**
 * Middleware factory: require a specific role.
 */
function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ error: "Insufficient permissions" });
    }
    next();
  };
}

function clearCachedUser(uid) {
  userCache.delete(uid);
}

module.exports = { requireAuth, requireRole, clearCachedUser };
