import type { BackendReview, EmployeeScore, User } from '@/types';

// --- Analytics Overview ---
export const dummyAnalyticsOverview = {
  totalSubmissions: 8,
  avgScore: 6.8,
  criticals: 5,
  warnings: 12,
  suggestions: 18,
  praises: 9,
};

// --- Submissions (for EmployeeFeedback, EmployeeProfile, EmployeeDashboard) ---
export const dummySubmissions = [
  {
    submissionId: 'demo-sub-1',
    taskId: 'demo-task-1',
    taskTitle: 'Build REST API with Express',
    taskDescription: 'Create a RESTful API using Express.js with proper routing, middleware, input validation, and error handling patterns.',
    score: 8.5,
    status: 'reviewed',
    mentorVerdict: 'accepted' as const,
    mentorNote: 'Excellent work! Clean route structure and proper error handling.',
    submittedAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
    severityCounts: { critical: 0, warning: 1, suggestion: 3, praise: 4 },
  },
  {
    submissionId: 'demo-sub-2',
    taskId: 'demo-task-2',
    taskTitle: 'React Dashboard with Charts',
    taskDescription: 'Build an interactive dashboard with data visualization using React and a charting library like Recharts or Chart.js.',
    score: 6.2,
    status: 'reviewed',
    mentorVerdict: 'changes_requested' as const,
    mentorNote: 'Good start but needs better state management and error boundaries.',
    submittedAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
    severityCounts: { critical: 2, warning: 3, suggestion: 4, praise: 1 },
  },
  {
    submissionId: 'demo-sub-3',
    taskId: 'demo-task-3',
    taskTitle: 'Authentication with JWT',
    taskDescription: 'Implement user authentication with JSON Web Tokens including login, registration, token refresh, and protected routes.',
    score: 7.8,
    status: 'reviewed',
    mentorVerdict: 'accepted' as const,
    mentorNote: null,
    submittedAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
    severityCounts: { critical: 1, warning: 2, suggestion: 3, praise: 2 },
  },
  {
    submissionId: 'demo-sub-4',
    taskId: 'demo-task-4',
    taskTitle: 'Database Schema Design',
    taskDescription: 'Design a normalized database schema for an e-commerce platform with proper indexing, relationships, and migration scripts.',
    score: 4.5,
    status: 'reviewed',
    mentorVerdict: 'changes_requested' as const,
    mentorNote: 'Schema needs normalization. Too many redundant fields. Review the indexing strategy.',
    submittedAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(),
    severityCounts: { critical: 3, warning: 4, suggestion: 2, praise: 0 },
  },
  {
    submissionId: 'demo-sub-5',
    taskId: 'demo-task-5',
    taskTitle: 'Unit Testing with Jest',
    taskDescription: 'Write comprehensive unit tests using Jest with mocking, snapshot testing, and achieve at least 80% code coverage.',
    score: 9.1,
    status: 'reviewed',
    mentorVerdict: 'accepted' as const,
    mentorNote: 'Great test coverage and well-structured test suites.',
    submittedAt: new Date(Date.now() - 9 * 24 * 60 * 60 * 1000).toISOString(),
    severityCounts: { critical: 0, warning: 0, suggestion: 2, praise: 5 },
  },
  {
    submissionId: 'demo-sub-6',
    taskId: 'demo-task-6',
    taskTitle: 'CI/CD Pipeline Setup',
    taskDescription: 'Set up a CI/CD pipeline with GitHub Actions including build, test, lint, and deployment stages.',
    score: 5.9,
    status: 'reviewed',
    mentorVerdict: 'changes_requested' as const,
    mentorNote: 'Pipeline works but missing caching, artifact uploads, and proper stage separation.',
    submittedAt: new Date(Date.now() - 11 * 24 * 60 * 60 * 1000).toISOString(),
    severityCounts: { critical: 1, warning: 3, suggestion: 5, praise: 1 },
  },
  {
    submissionId: 'demo-sub-7',
    taskId: 'demo-task-2',
    taskTitle: 'React Dashboard with Charts',
    taskDescription: 'Build an interactive dashboard with data visualization using React and a charting library like Recharts or Chart.js.',
    score: null,
    status: 'reviewing',
    mentorVerdict: null,
    mentorNote: null,
    submittedAt: new Date(Date.now() - 0.5 * 24 * 60 * 60 * 1000).toISOString(),
    severityCounts: {},
  },
  {
    submissionId: 'demo-sub-8',
    taskId: 'demo-task-7',
    taskTitle: 'WebSocket Chat App',
    taskDescription: 'Build a real-time chat application using WebSockets with rooms, typing indicators, and message persistence.',
    score: 7.3,
    status: 'reviewed',
    mentorVerdict: 'accepted' as const,
    mentorNote: null,
    submittedAt: new Date(Date.now() - 13 * 24 * 60 * 60 * 1000).toISOString(),
    severityCounts: { critical: 0, warning: 2, suggestion: 4, praise: 2 },
  },
];

// --- Task Coverage (for EmployeeProfile) ---
export const dummyTaskCoverage = [
  { taskId: 'demo-task-1', title: 'Build REST API with Express', status: 'accepted', score: 8.5 },
  { taskId: 'demo-task-2', title: 'React Dashboard with Charts', status: 'changes_requested', score: 6.2 },
  { taskId: 'demo-task-3', title: 'Authentication with JWT', status: 'accepted', score: 7.8 },
  { taskId: 'demo-task-4', title: 'Database Schema Design', status: 'changes_requested', score: 4.5 },
  { taskId: 'demo-task-5', title: 'Unit Testing with Jest', status: 'accepted', score: 9.1 },
  { taskId: 'demo-task-6', title: 'CI/CD Pipeline Setup', status: 'reviewing', score: null },
];

// --- Previous Attempts (for AdminSubmissionDetail) ---
export const dummyPreviousAttempts = [
  {
    submission: {
      id: 'demo-prev-1',
      attempt: 1,
      status: 'reviewed',
      mentorVerdict: 'changes_requested',
      submittedAt: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString(),
    },
    review: { overallScore: 4.2 },
  },
  {
    submission: {
      id: 'demo-prev-2',
      attempt: 2,
      status: 'reviewed',
      mentorVerdict: 'changes_requested',
      submittedAt: new Date(Date.now() - 6 * 24 * 60 * 60 * 1000).toISOString(),
    },
    review: { overallScore: 5.8 },
  },
  {
    submission: {
      id: 'demo-prev-3',
      attempt: 3,
      status: 'reviewed',
      mentorVerdict: 'accepted',
      submittedAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
    },
    review: { overallScore: 7.6 },
  },
];

// --- Full Review (for AdminSubmissionDetail) ---
export const dummyReview: BackendReview = {
  id: 'demo-review-1',
  repo: 'demo-user/express-api',
  prNumber: 42,
  author: 'demo-user',
  overallScore: 7.2,
  summary:
    'The codebase demonstrates a solid understanding of Express.js patterns with well-organized route handlers and middleware. Error handling is generally good but lacks centralized error middleware. The authentication flow is correct but could benefit from refresh token rotation. Database queries are functional but missing indexes on frequently queried fields.',
  keyFindings: [
    'Route structure follows RESTful conventions correctly',
    'Missing input validation on POST /users endpoint',
    'SQL injection vulnerability in search query builder',
    'Excellent use of async/await with proper try-catch blocks',
    'Environment variables properly used for configuration',
  ],
  categoryScores: {
    understanding: { score: 8, remarks: 'Clear grasp of Express middleware chain and routing concepts' },
    quality: { score: 7, remarks: 'Clean code with consistent naming, but some functions exceed 50 lines' },
    correctness: { score: 6, remarks: 'Core logic works but edge cases around empty inputs are unhandled' },
    best_practices: { score: 7, remarks: 'Good use of environment variables and modular structure' },
  },
  comments: [
    {
      filename: 'src/routes/users.js',
      line: 24,
      severity: 'critical',
      category: 'Security',
      comment:
        'This query concatenates user input directly into the SQL string, creating a SQL injection vulnerability. Use parameterized queries instead: `db.query("SELECT * FROM users WHERE name = ?", [req.query.name])`.',
      codeSnippet: [
        { lineNumber: 22, text: 'router.get("/search", async (req, res) => {', isTarget: false },
        { lineNumber: 23, text: '  const { name } = req.query;', isTarget: false },
        { lineNumber: 24, text: '  const results = await db.query(`SELECT * FROM users WHERE name = \'${name}\'`);', isTarget: true },
        { lineNumber: 25, text: '  res.json(results);', isTarget: false },
        { lineNumber: 26, text: '});', isTarget: false },
      ],
    },
    {
      filename: 'src/routes/users.js',
      line: 45,
      severity: 'warning',
      category: 'Validation',
      comment:
        'The POST endpoint accepts request body without any validation. Consider using a validation library like Joi or express-validator to ensure required fields are present and properly typed.',
      codeSnippet: [
        { lineNumber: 43, text: 'router.post("/", async (req, res) => {', isTarget: false },
        { lineNumber: 44, text: '  try {', isTarget: false },
        { lineNumber: 45, text: '    const user = await User.create(req.body);', isTarget: true },
        { lineNumber: 46, text: '    res.status(201).json(user);', isTarget: false },
        { lineNumber: 47, text: '  } catch (err) {', isTarget: false },
      ],
    },
    {
      filename: 'src/middleware/auth.js',
      line: 12,
      severity: 'suggestion',
      category: 'Best Practices',
      comment:
        'Consider extracting the token from a Bearer prefix check into a utility function. Also, the error message could be more specific to help with debugging.',
      codeSnippet: [
        { lineNumber: 10, text: 'const authMiddleware = (req, res, next) => {', isTarget: false },
        { lineNumber: 11, text: '  const token = req.headers.authorization;', isTarget: false },
        { lineNumber: 12, text: '  if (!token) return res.status(401).json({ error: "No token" });', isTarget: true },
        { lineNumber: 13, text: '  try {', isTarget: false },
        { lineNumber: 14, text: '    const decoded = jwt.verify(token, process.env.JWT_SECRET);', isTarget: false },
      ],
    },
    {
      filename: 'src/middleware/auth.js',
      line: 14,
      severity: 'warning',
      category: 'Security',
      comment:
        'The JWT secret should be validated at startup to fail fast if it\'s missing, rather than causing a runtime error here. Add a check in your config initialization.',
      codeSnippet: [
        { lineNumber: 13, text: '  try {', isTarget: false },
        { lineNumber: 14, text: '    const decoded = jwt.verify(token, process.env.JWT_SECRET);', isTarget: true },
        { lineNumber: 15, text: '    req.user = decoded;', isTarget: false },
        { lineNumber: 16, text: '    next();', isTarget: false },
      ],
    },
    {
      filename: 'src/db/connection.js',
      line: 8,
      severity: 'suggestion',
      category: 'Performance',
      comment:
        'Consider adding connection pooling configuration. The default pool size may not be optimal for your workload. Set min/max pool size based on expected concurrent connections.',
      codeSnippet: [
        { lineNumber: 6, text: 'const pool = mysql.createPool({', isTarget: false },
        { lineNumber: 7, text: '  host: process.env.DB_HOST,', isTarget: false },
        { lineNumber: 8, text: '  database: process.env.DB_NAME,', isTarget: true },
        { lineNumber: 9, text: '  user: process.env.DB_USER,', isTarget: false },
        { lineNumber: 10, text: '  password: process.env.DB_PASSWORD,', isTarget: false },
      ],
    },
    {
      filename: 'src/routes/users.js',
      line: 58,
      severity: 'praise',
      category: 'Error Handling',
      comment:
        'Excellent error handling pattern here — catching specific error types and returning appropriate HTTP status codes. The error messages are user-friendly without leaking internal details.',
      codeSnippet: [
        { lineNumber: 56, text: '  } catch (err) {', isTarget: false },
        { lineNumber: 57, text: '    if (err.code === "ER_DUP_ENTRY") {', isTarget: false },
        { lineNumber: 58, text: '      return res.status(409).json({ error: "User already exists" });', isTarget: true },
        { lineNumber: 59, text: '    }', isTarget: false },
        { lineNumber: 60, text: '    res.status(500).json({ error: "Internal server error" });', isTarget: false },
      ],
    },
  ],
  submissionId: 'demo-sub-1',
  summaryFileUrl: null,
  createdAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
};

// --- Admin Dashboard: team submissions ---
export const dummyAdminSubmissions = [
  {
    id: 'demo-adm-sub-1',
    taskId: 'demo-task-1',
    taskTitle: 'Build REST API with Express',
    internName: 'Alice Chen',
    internLogin: 'alicechen',
    internAvatarUrl: '',
    attempt: 2,
    status: 'reviewed',
    mentorVerdict: null,
    reviewScore: 7.4,
    repoUrl: 'https://github.com/alicechen/express-api',
    submittedAt: new Date(Date.now() - 0.5 * 24 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: 'demo-adm-sub-2',
    taskId: 'demo-task-2',
    taskTitle: 'React Dashboard with Charts',
    internName: 'Bob Kumar',
    internLogin: 'bobkumar',
    internAvatarUrl: '',
    attempt: 1,
    status: 'reviewed',
    mentorVerdict: null,
    reviewScore: 5.8,
    repoUrl: 'https://github.com/bobkumar/react-dashboard',
    submittedAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: 'demo-adm-sub-3',
    taskId: 'demo-task-3',
    taskTitle: 'Authentication with JWT',
    internName: 'Carol Diaz',
    internLogin: 'caroldiaz',
    internAvatarUrl: '',
    attempt: 1,
    status: 'reviewed',
    mentorVerdict: 'accepted',
    reviewScore: 8.9,
    repoUrl: 'https://github.com/caroldiaz/jwt-auth',
    submittedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: 'demo-adm-sub-4',
    taskId: 'demo-task-4',
    taskTitle: 'Database Schema Design',
    internName: 'Dave Park',
    internLogin: 'davepark',
    internAvatarUrl: '',
    attempt: 3,
    status: 'reviewing',
    mentorVerdict: null,
    reviewScore: null,
    repoUrl: 'https://github.com/davepark/db-schema',
    submittedAt: new Date(Date.now() - 0.2 * 24 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: 'demo-adm-sub-5',
    taskId: 'demo-task-5',
    taskTitle: 'Unit Testing with Jest',
    internName: 'Eve Zhang',
    internLogin: 'evezhang',
    internAvatarUrl: '',
    attempt: 1,
    status: 'reviewed',
    mentorVerdict: 'changes_requested',
    reviewScore: 4.2,
    repoUrl: 'https://github.com/evezhang/jest-tests',
    submittedAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: 'demo-adm-sub-6',
    taskId: 'demo-task-1',
    taskTitle: 'Build REST API with Express',
    internName: 'Frank Lee',
    internLogin: 'franklee',
    internAvatarUrl: '',
    attempt: 1,
    status: 'reviewed',
    mentorVerdict: 'accepted',
    reviewScore: 9.1,
    repoUrl: 'https://github.com/franklee/express-api',
    submittedAt: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000).toISOString(),
  },
];

// --- Admin Analytics: full team analytics object ---
export const dummyAdminAnalytics = {
  teamOverview: {
    totalSubmissions: 18,
    avgScore: 6.7,
    statusBreakdown: {
      pending: 1,
      reviewing: 2,
      reviewed: 3,
      accepted: 8,
      changes_requested: 4,
    },
  },
  internPerformance: [
    { id: 'demo-intern-1', name: 'Alice Chen', login: 'alicechen', avatarUrl: '', submissions: 4, avgScore: 7.6, criticals: 2 },
    { id: 'demo-intern-2', name: 'Bob Kumar', login: 'bobkumar', avatarUrl: '', submissions: 3, avgScore: 5.4, criticals: 5 },
    { id: 'demo-intern-3', name: 'Carol Diaz', login: 'caroldiaz', avatarUrl: '', submissions: 5, avgScore: 8.2, criticals: 0 },
    { id: 'demo-intern-4', name: 'Dave Park', login: 'davepark', avatarUrl: '', submissions: 3, avgScore: 4.8, criticals: 7 },
    { id: 'demo-intern-5', name: 'Eve Zhang', login: 'evezhang', avatarUrl: '', submissions: 2, avgScore: 6.5, criticals: 1 },
    { id: 'demo-intern-6', name: 'Frank Lee', login: 'franklee', avatarUrl: '', submissions: 1, avgScore: 9.1, criticals: 0 },
  ],
  codeQualityInsights: {
    severityCounts: { critical: 15, warning: 28, suggestion: 42, praise: 19 },
    scoreTimeline: [
      { date: new Date(Date.now() - 13 * 24 * 60 * 60 * 1000).toISOString(), score: 5.2, internName: 'Bob Kumar', taskTitle: 'REST API' },
      { date: new Date(Date.now() - 11 * 24 * 60 * 60 * 1000).toISOString(), score: 7.8, internName: 'Alice Chen', taskTitle: 'JWT Auth' },
      { date: new Date(Date.now() - 9 * 24 * 60 * 60 * 1000).toISOString(), score: 4.5, internName: 'Dave Park', taskTitle: 'DB Schema' },
      { date: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(), score: 8.9, internName: 'Carol Diaz', taskTitle: 'JWT Auth' },
      { date: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(), score: 6.1, internName: 'Eve Zhang', taskTitle: 'React Dashboard' },
      { date: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(), score: 9.1, internName: 'Frank Lee', taskTitle: 'REST API' },
      { date: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(), score: 7.4, internName: 'Alice Chen', taskTitle: 'REST API' },
    ],
  },
  taskCompletion: [
    { taskId: 'demo-task-1', title: 'Build REST API with Express', submitted: 4, totalInterns: 6, avgScore: 7.5 },
    { taskId: 'demo-task-2', title: 'React Dashboard with Charts', submitted: 2, totalInterns: 6, avgScore: 5.8 },
    { taskId: 'demo-task-3', title: 'Authentication with JWT', submitted: 3, totalInterns: 6, avgScore: 8.2 },
    { taskId: 'demo-task-4', title: 'Database Schema Design', submitted: 1, totalInterns: 6, avgScore: 4.5 },
    { taskId: 'demo-task-5', title: 'Unit Testing with Jest', submitted: 5, totalInterns: 6, avgScore: 6.9 },
  ],
};

// --- Admin Team Members (for AdminEmployeeList, AdminTeamView) ---
export const dummyTeamMembers: User[] = [
  { id: 'demo-intern-1', name: 'Alice Chen', role: 'employee', avatar: '', teamId: 'demo-team', login: 'alicechen', avatarUrl: '', designation: 'Frontend Intern', joinedAt: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString() },
  { id: 'demo-intern-2', name: 'Bob Kumar', role: 'employee', avatar: '', teamId: 'demo-team', login: 'bobkumar', avatarUrl: '', designation: 'Backend Intern', joinedAt: new Date(Date.now() - 25 * 24 * 60 * 60 * 1000).toISOString() },
  { id: 'demo-intern-3', name: 'Carol Diaz', role: 'employee', avatar: '', teamId: 'demo-team', login: 'caroldiaz', avatarUrl: '', designation: 'Full Stack Intern', joinedAt: new Date(Date.now() - 20 * 24 * 60 * 60 * 1000).toISOString() },
  { id: 'demo-intern-4', name: 'Dave Park', role: 'employee', avatar: '', teamId: 'demo-team', login: 'davepark', avatarUrl: '', designation: 'Backend Intern', joinedAt: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000).toISOString() },
  { id: 'demo-intern-5', name: 'Eve Zhang', role: 'employee', avatar: '', teamId: 'demo-team', login: 'evezhang', avatarUrl: '', designation: 'DevOps Intern', joinedAt: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString() },
  { id: 'demo-intern-6', name: 'Frank Lee', role: 'employee', avatar: '', teamId: 'demo-team', login: 'franklee', avatarUrl: '', designation: 'Frontend Intern', joinedAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString() },
];

// --- Admin Employee Detail (for AdminEmployeeDetail) ---
export const dummyInternAnalytics = {
  intern: { name: 'Alice Chen', login: 'alicechen', avatarUrl: '', designation: 'Frontend Intern', joinedAt: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString() },
  overview: {
    totalSubmissions: 4,
    acceptedCount: 3,
    reviewedCount: 4,
    avgScore: 7.6,
    categoryAverages: { understanding: 8.0, quality: 7.5, correctness: 7.0, best_practices: 7.8 },
  },
  submissions: [
    { id: 'demo-emp-sub-1', taskId: 'demo-task-1', taskTitle: 'Build REST API with Express', attempt: 2, status: 'reviewed', mentorVerdict: 'accepted', reviewScore: 8.5, repoUrl: 'https://github.com/alicechen/express-api', submittedAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(), mentorNote: 'Great improvement from first attempt!' },
    { id: 'demo-emp-sub-2', taskId: 'demo-task-3', taskTitle: 'Authentication with JWT', attempt: 1, status: 'reviewed', mentorVerdict: 'accepted', reviewScore: 7.8, repoUrl: 'https://github.com/alicechen/jwt-auth', submittedAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(), mentorNote: null },
    { id: 'demo-emp-sub-3', taskId: 'demo-task-2', taskTitle: 'React Dashboard with Charts', attempt: 1, status: 'reviewed', mentorVerdict: 'changes_requested', reviewScore: 6.2, repoUrl: 'https://github.com/alicechen/react-dash', submittedAt: new Date(Date.now() - 8 * 24 * 60 * 60 * 1000).toISOString(), mentorNote: 'Needs error boundaries and better loading states' },
    { id: 'demo-emp-sub-4', taskId: 'demo-task-1', taskTitle: 'Build REST API with Express', attempt: 1, status: 'reviewed', mentorVerdict: 'changes_requested', reviewScore: 5.4, repoUrl: 'https://github.com/alicechen/express-api', submittedAt: new Date(Date.now() - 12 * 24 * 60 * 60 * 1000).toISOString(), mentorNote: 'Missing input validation and error handling' },
  ],
};

// --- Admin Skill Matrix (for AdminSkillMatrix) ---
export const dummySkillScores: EmployeeScore[] = [
  { employeeId: 'demo-intern-1', name: 'Alice Chen', avatar: '', overallAverage: 7.6, totalTasksCompleted: 4, totalTasksRejected: 1, scores: { react: { total: 15.2, count: 2, average: 7.6 }, nodejs: { total: 8.5, count: 1, average: 8.5 }, typescript: { total: 6.2, count: 1, average: 6.2 } } },
  { employeeId: 'demo-intern-2', name: 'Bob Kumar', avatar: '', overallAverage: 5.4, totalTasksCompleted: 3, totalTasksRejected: 2, scores: { nodejs: { total: 10.8, count: 2, average: 5.4 }, python: { total: 5.8, count: 1, average: 5.8 } } },
  { employeeId: 'demo-intern-3', name: 'Carol Diaz', avatar: '', overallAverage: 8.2, totalTasksCompleted: 5, totalTasksRejected: 0, scores: { react: { total: 17.0, count: 2, average: 8.5 }, nodejs: { total: 8.0, count: 1, average: 8.0 }, typescript: { total: 16.2, count: 2, average: 8.1 } } },
  { employeeId: 'demo-intern-4', name: 'Dave Park', avatar: '', overallAverage: 4.8, totalTasksCompleted: 3, totalTasksRejected: 2, scores: { python: { total: 9.0, count: 2, average: 4.5 }, nodejs: { total: 5.4, count: 1, average: 5.4 } } },
  { employeeId: 'demo-intern-5', name: 'Eve Zhang', avatar: '', overallAverage: 6.5, totalTasksCompleted: 2, totalTasksRejected: 0, scores: { react: { total: 6.5, count: 1, average: 6.5 }, typescript: { total: 6.5, count: 1, average: 6.5 } } },
  { employeeId: 'demo-intern-6', name: 'Frank Lee', avatar: '', overallAverage: 9.1, totalTasksCompleted: 1, totalTasksRejected: 0, scores: { nodejs: { total: 9.1, count: 1, average: 9.1 } } },
];

// --- Admin Tech Stack (for AdminTechStack) ---
export const dummyTechStacks = [
  { techStack: 'react', memberCount: 3, avgScore: 7.5, expertCount: 1 },
  { techStack: 'nodejs', memberCount: 4, avgScore: 6.7, expertCount: 2 },
  { techStack: 'typescript', memberCount: 3, avgScore: 6.9, expertCount: 1 },
  { techStack: 'python', memberCount: 2, avgScore: 5.2, expertCount: 0 },
];

export const dummyTechStackMembers: Record<string, any[]> = {
  react: [
    { employeeId: 'demo-intern-3', name: 'Carol Diaz', login: 'caroldiaz', avatarUrl: '', designation: 'Full Stack Intern', average: 8.5, totalTasks: 2 },
    { employeeId: 'demo-intern-1', name: 'Alice Chen', login: 'alicechen', avatarUrl: '', designation: 'Frontend Intern', average: 7.6, totalTasks: 2 },
    { employeeId: 'demo-intern-5', name: 'Eve Zhang', login: 'evezhang', avatarUrl: '', designation: 'DevOps Intern', average: 6.5, totalTasks: 1 },
  ],
  nodejs: [
    { employeeId: 'demo-intern-6', name: 'Frank Lee', login: 'franklee', avatarUrl: '', designation: 'Frontend Intern', average: 9.1, totalTasks: 1 },
    { employeeId: 'demo-intern-1', name: 'Alice Chen', login: 'alicechen', avatarUrl: '', designation: 'Frontend Intern', average: 8.5, totalTasks: 1 },
    { employeeId: 'demo-intern-3', name: 'Carol Diaz', login: 'caroldiaz', avatarUrl: '', designation: 'Full Stack Intern', average: 8.0, totalTasks: 1 },
    { employeeId: 'demo-intern-4', name: 'Dave Park', login: 'davepark', avatarUrl: '', designation: 'Backend Intern', average: 5.4, totalTasks: 1 },
  ],
  typescript: [
    { employeeId: 'demo-intern-3', name: 'Carol Diaz', login: 'caroldiaz', avatarUrl: '', designation: 'Full Stack Intern', average: 8.1, totalTasks: 2 },
    { employeeId: 'demo-intern-5', name: 'Eve Zhang', login: 'evezhang', avatarUrl: '', designation: 'DevOps Intern', average: 6.5, totalTasks: 1 },
    { employeeId: 'demo-intern-1', name: 'Alice Chen', login: 'alicechen', avatarUrl: '', designation: 'Frontend Intern', average: 6.2, totalTasks: 1 },
  ],
  python: [
    { employeeId: 'demo-intern-2', name: 'Bob Kumar', login: 'bobkumar', avatarUrl: '', designation: 'Backend Intern', average: 5.8, totalTasks: 1 },
    { employeeId: 'demo-intern-4', name: 'Dave Park', login: 'davepark', avatarUrl: '', designation: 'Backend Intern', average: 4.5, totalTasks: 2 },
  ],
};

// --- Admin Profile: recent activity (reuses dummyAdminSubmissions) ---
export const dummyAdminRecentActivity = dummyAdminSubmissions.map(s => ({
  ...s,
  score: s.reviewScore,
}));
