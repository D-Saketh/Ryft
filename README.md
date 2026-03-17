# Ryft - AI-Powered Code Review & Intern Performance Platform

## Overview

Ryft is a full-stack platform that automates code review for intern task submissions using AI, while providing mentors with comprehensive analytics, skill tracking, and performance management tools. Interns submit their GitHub repositories for assigned tasks, the system runs an AI-powered code analysis, and mentors can review the AI findings, provide verdicts, and track team performance through detailed dashboards.

---

## Problem Statement

Managing and evaluating intern performance across multiple tasks and tech stacks is time-consuming and inconsistent. Mentors spend hours reviewing code manually, feedback is often delayed, and there is no structured way to track skill development over time. Teams need a unified platform that standardizes code review, provides instant AI feedback, and aggregates performance data into actionable insights.

---

## Solution

Ryft solves this by combining:
- **Automated AI Code Review** - Instant, detailed code analysis with inline comments
- **Structured Submission Workflow** - Clear task assignment, submission, and verdict pipeline
- **Performance Analytics** - Team and individual dashboards with tech stack proficiency tracking
- **Skill Matrix** - Visual grid mapping interns to tech stacks with proficiency scores

---

## Key Features

### 1. GitHub OAuth Authentication
- One-click sign-in with GitHub
- JWT-based session management (7-day expiration)
- Automatic user profile creation from GitHub data (avatar, name, username)
- Role-based access control (Mentor / Intern)

### 2. Team Management
- **Create Team** - Mentors create teams and receive a unique 6-character invite code
- **Join Team** - Interns join using the invite code, automatically assigned the "Intern" role
- Team-scoped data isolation ensures cross-team privacy

### 3. Task Management (Mentor)
- Create tasks with title, description, optional deadline
- Assign tech stack tags (React, Node.js, Python, Java, TypeScript, etc.) to each task
- View all tasks with status breakdown (Pending, Under Review, Completed, Rejected)
- Search and filter tasks by status or tech stack

### 4. Task Submission (Intern)
- Browse available tasks assigned to the team
- Submit a GitHub repository URL for any task
- Real-time polling shows AI review progress
- Multiple attempts supported — resubmit after receiving "Changes Requested" verdict
- Attempt counter tracks each resubmission

### 5. AI-Powered Code Review
This is the core feature. When an intern submits a repo, the system:

1. **Fetches all files** from the GitHub repository using Octokit API
2. **Filters noise** — skips package-lock.json, .min.js, images, fonts, .DS_Store, and other non-reviewable files
3. **Reviews each file concurrently** (max 5 at a time) using Google Gemini 2.5 Flash
4. **Generates inline comments** with:
   - Exact line numbers
   - Severity level (Critical / Warning / Suggestion / Praise)
   - Category tag (security, performance, readability, etc.)
   - Code snippet context (3 lines before and after)
5. **Produces an overall review** with:
   - **Overall Score** (1-10, weighted): Understanding (30%), Quality (25%), Correctness (25%), Best Practices (20%)
   - **Category Scores** with individual remarks
   - **Key Findings** — bulleted summary of important observations
   - **Summary** — paragraph-level review narrative
6. **Inserts comments directly into source files** using language-appropriate comment syntax
7. **Generates REVIEW_SUMMARY.md** with the full markdown report
8. **Commits both** (annotated files + summary) to the repository
9. **Saves everything to Firestore** for dashboard display

#### Comment Severity Levels
| Severity | Icon | Description |
|----------|------|-------------|
| Critical | 🚨 | Major issues that must be fixed |
| Warning | ⚠️ | Important issues affecting code quality |
| Suggestion | 💡 | Improvements and best practices |
| Praise | ⭐ | Good patterns worth highlighting |

#### Review Categories
| Category | What It Evaluates |
|----------|-------------------|
| Understanding | Problem comprehension, solution logic, completeness |
| Quality | Naming, modularity, design patterns, code style |
| Correctness | Error handling, output correctness, edge cases |
| Best Practices | Security, performance, no hardcoded values |

### 6. Mentor Verdict System
- Mentors open any intern's submission to see the full AI review
- **Dedicated Submission Detail Page** shows:
  - AI summary with overall and category scores
  - All inline code comments grouped by file
  - Code snippets with highlighted target lines
  - Severity breakdown counters
- Mentors set a verdict:
  - **Accept** — marks the submission as complete
  - **Request Changes** — allows the intern to resubmit with a new attempt
- Optional mentor note accompanies the verdict
- Verdicts are visible to interns on their dashboard

### 7. GitHub PR Webhook Integration
- Listens for GitHub pull request events (opened / synchronize)
- HMAC-SHA256 signature verification for security
- Runs the same AI review pipeline on PR diffs
- Posts inline review comments directly on the GitHub PR
- Validates that comments reference valid lines in the diff

### 8. Mentor Dashboard
- **Overview Cards** — Total Tasks, Under Review, Completed, Rejected counts
- **Recent Tasks** — Latest 4 tasks with quick access
- **Top Performers** — Ranked by average review score with proficiency badges (Expert / Proficient / Developing)
- Click any metric to drill into details

### 9. Intern Dashboard
- **Personal Stats** — Total Submissions, Average Score, Acceptance Rate
- **Recent Tasks** — Latest available tasks to submit
- **Recent Feedback** — Latest 5 submission results with scores, verdicts, and mentor notes
- Quick access to submit new task

### 10. Team Analytics (Mentor)
- **Team Overview** — Total tasks, total submissions, average score, acceptance rate, status breakdown
- **Intern Performance Table** — Per-intern metrics: submissions count, average score, acceptance rate, critical/warning counts
- **Code Quality Insights** — Aggregated severity counts across all reviews
- **Task Completion Metrics** — Per-task breakdown of submissions, acceptances, and average scores

### 11. Individual Intern Analytics
- Available to both mentors (for any intern) and interns (for themselves)
- **Overview** — Total submissions, average score, acceptance rate, severity counts
- **Submission History** — Each submission with score, verdict, mentor note
- **Task Coverage** — Which tasks the intern has submitted and their scores

### 12. Skill Matrix
- **Interactive Grid** — Interns (rows) × Tech Stacks (columns) showing proficiency scores
- **Color-Coded Cells**:
  - Green (8+) = Expert
  - Amber (5-7.9) = Proficient
  - Red (<5) = Developing
- **Multiple Views**: Table view, Card view, Leaderboard view
- **Filters**: Search by name, filter by tech stack, sort by score/name/tasks completed
- Scores computed from actual submission review scores per tech stack

### 13. Tech Stack Analytics
- **Performance Overview** — Bar chart of average scores across tech stacks
- **Expertise Distribution** — Cards showing submission count and average per tech
- **Per-Tech Deep Dive** — Select any tech stack to see all members with proficiency scores
- **Top Performers** — Ranked list of top 5 interns per technology

### 14. Dark Mode
- Full light/dark theme support across the entire UI
- Toggle available on every page via the header
- Persisted in localStorage

---

## Tech Stack

### Backend
| Technology | Purpose |
|-----------|---------|
| Node.js + Express 5.2.1 | API server and routing |
| Google Gemini 2.5 Flash | AI code review engine |
| Octokit REST v22 | GitHub API integration |
| Google Firestore | NoSQL database (Firebase Admin SDK) |
| JWT (jsonwebtoken) | Authentication tokens |
| parse-diff | Unified diff format parsing |
| express-rate-limit | API rate limiting |
| dotenv | Environment configuration |
| CORS | Cross-origin resource sharing |

### Frontend
| Technology | Purpose |
|-----------|---------|
| React 19 | UI framework |
| TypeScript 5.9 | Type-safe development |
| Vite 7.3 | Build tool and dev server |
| Tailwind CSS 4.2 | Utility-first styling |
| shadcn/ui (Radix UI) | Accessible UI component library |
| Zustand 5.0 | Lightweight state management |
| Axios | HTTP client with interceptors |
| React Router 7 | Client-side routing |
| Recharts | Data visualization and charts |
| Lucide + React Icons | Icon libraries |

---

## Architecture

```
┌─────────────────────────────────────────────────────┐
│                    Frontend (React)                  │
│  ┌──────────┐  ┌──────────┐  ┌───────────────────┐  │
│  │  Mentor   │  │  Intern  │  │   Auth / Setup    │  │
│  │ Dashboard │  │Dashboard │  │   Pages           │  │
│  └─────┬─────┘  └─────┬────┘  └────────┬──────────┘  │
│        │              │               │              │
│  ┌─────┴──────────────┴───────────────┴──────────┐   │
│  │         Zustand Stores + API Services         │   │
│  └───────────────────┬───────────────────────────┘   │
└──────────────────────┼───────────────────────────────┘
                       │ HTTP (Axios)
                       ▼
┌──────────────────────────────────────────────────────┐
│                 Backend (Express.js)                  │
│  ┌──────────┐  ┌──────────┐  ┌──────────────────┐   │
│  │  Auth     │  │  Tasks & │  │   Analytics      │   │
│  │  (OAuth)  │  │Submissions│ │   Engine         │   │
│  └─────┬─────┘  └────┬─────┘  └────────┬─────────┘   │
│        │             │                 │             │
│  ┌─────┴─────────────┴─────────────────┴──────────┐  │
│  │              AI Review Pipeline                │  │
│  │  GitHub API → Filter → Gemini AI → Comments    │  │
│  └────────────────────┬───────────────────────────┘  │
└───────────────────────┼──────────────────────────────┘
                        │
          ┌─────────────┼─────────────┐
          ▼             ▼             ▼
    ┌──────────┐  ┌──────────┐  ┌──────────┐
    │ Firestore│  │  GitHub  │  │  Gemini  │
    │    DB    │  │   API    │  │   AI     │
    └──────────┘  └──────────┘  └──────────┘
```

---

## User Flows

### Flow 1: First-Time Setup
```
GitHub OAuth → Create Team (Mentor) or Join Team (Intern) → Dashboard
```

### Flow 2: Task Submission & Review
```
Mentor Creates Task → Intern Submits Repo → AI Reviews Code →
Mentor Views Review → Sets Verdict (Accept / Request Changes) →
Intern Sees Feedback → Resubmits if Needed
```

### Flow 3: Performance Tracking
```
Submissions Accumulate → Scores Computed per Tech Stack →
Skill Matrix Updated → Analytics Dashboards Reflect Trends
```

---

## Submission Lifecycle

```
┌─────────┐    ┌───────────┐    ┌──────────┐    ┌──────────────┐
│ Pending  │───►│ Reviewing │───►│ Reviewed │───►│   Accepted   │
└─────────┘    └───────────┘    └────┬─────┘    └──────────────┘
                                     │
                                     ▼
                              ┌──────────────────┐    ┌─────────┐
                              │Changes Requested │───►│Resubmit │
                              └──────────────────┘    └─────────┘
```

1. **Pending** — Submission created, queued for review
2. **Reviewing** — AI is actively analyzing the repository
3. **Reviewed** — AI analysis complete, awaiting mentor verdict
4. **Accepted** — Mentor approved the submission
5. **Changes Requested** — Mentor asked for improvements, intern can resubmit
6. **Failed** — Review encountered an error (intern can retry)

---

## Security Features

| Feature | Implementation |
|---------|---------------|
| **SSRF Protection** | URL validation ensures only github.com domains accepted |
| **Webhook Verification** | HMAC-SHA256 signature validation with timing-safe comparison |
| **Rate Limiting** | Auth: 30 req/15min, Submissions: 20 req/15min |
| **JWT Authentication** | Signed tokens with 7-day expiry, auto-logout on 401 |
| **Team Isolation** | All queries scoped to user's team, cross-team access blocked |
| **Role-Based Access** | Mentor-only endpoints verified server-side |
| **Token Security** | GitHub access tokens stored in Firestore, never exposed to frontend |

---

## Database Schema (Firestore)

### Users Collection
| Field | Type | Description |
|-------|------|-------------|
| id | string | Firestore document ID |
| githubId | number | GitHub user ID |
| login | string | GitHub username |
| name | string | Display name |
| email | string | Email address |
| avatarUrl | string | GitHub avatar URL |
| role | string | "mentor" / "intern" / null |
| teamId | string | Associated team ID |
| githubAccessToken | string | For private repo access |
| createdAt | timestamp | Account creation date |

### Teams Collection
| Field | Type | Description |
|-------|------|-------------|
| id | string | Firestore document ID |
| name | string | Team name |
| mentorId | string | Creator's user ID |
| inviteCode | string | 6-character join code |
| createdAt | timestamp | Team creation date |

### Tasks Collection
| Field | Type | Description |
|-------|------|-------------|
| id | string | Firestore document ID |
| teamId | string | Associated team |
| createdBy | string | Mentor's user ID |
| title | string | Task title |
| description | string | Task requirements |
| deadline | string | Optional due date |
| techStacks | array | Technology tags |
| createdAt | timestamp | Creation date |

### Submissions Collection
| Field | Type | Description |
|-------|------|-------------|
| id | string | Firestore document ID |
| taskId | string | Associated task |
| internId | string | Submitter's user ID |
| repoUrl | string | GitHub repository URL |
| attempt | number | Submission attempt (1, 2, 3...) |
| status | string | pending / reviewing / reviewed / accepted / changes_requested / failed |
| reviewId | string | Associated review document |
| mentorVerdict | string | accepted / changes_requested / null |
| mentorNote | string | Mentor's feedback note |
| techStacks | array | Inherited from task |
| submittedAt | timestamp | Submission date |
| reviewedAt | timestamp | Review completion date |

### Reviews Collection
| Field | Type | Description |
|-------|------|-------------|
| id | string | Firestore document ID |
| repo | string | Repository identifier |
| prNumber | number | PR number (null for direct submissions) |
| author | string | Repository author |
| overallScore | number | Weighted score (1-10) |
| categoryScores | object | Understanding, Quality, Correctness, Best Practices scores with remarks |
| summary | string | Narrative review summary |
| keyFindings | array | Bulleted key observations |
| comments | array | Inline code comments with line, filename, severity, category, codeSnippet |
| submissionId | string | Associated submission |
| summaryFileUrl | string | GitHub URL to REVIEW_SUMMARY.md |
| createdAt | timestamp | Review date |

---

## API Endpoints Summary

### Authentication (3 endpoints)
| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | /auth/github | Initiate GitHub OAuth | No |
| GET | /auth/github/callback | OAuth callback handler | No |
| GET | /auth/me | Get current user | Yes |

### Teams (3 endpoints)
| Method | Path | Description | Auth |
|--------|------|-------------|------|
| POST | /api/teams | Create new team | Mentor |
| POST | /api/teams/join | Join team with invite code | Yes |
| GET | /api/teams/:teamId | Get team details & members | Yes |

### Tasks (3 endpoints)
| Method | Path | Description | Auth |
|--------|------|-------------|------|
| POST | /api/tasks | Create new task | Mentor |
| GET | /api/tasks | List team tasks | Yes |
| GET | /api/tasks/:taskId | Get task with submissions | Yes |

### Submissions (3 endpoints)
| Method | Path | Description | Auth |
|--------|------|-------------|------|
| POST | /api/submissions | Submit repo for review | Intern |
| GET | /api/submissions/:id | Get submission with review | Yes |
| PATCH | /api/submissions/:id/verdict | Set mentor verdict | Mentor |

### Analytics (6 endpoints)
| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | /api/analytics | Team-wide analytics | Mentor |
| GET | /api/analytics/me | Personal analytics | Yes |
| GET | /api/analytics/interns/:id | Specific intern analytics | Mentor |
| GET | /api/analytics/skill-matrix | Tech stack proficiency grid | Mentor |
| GET | /api/analytics/tech-stacks | Tech stack summary | Mentor |
| GET | /api/analytics/tech-stacks/:tech/members | Members for tech stack | Mentor |

### Webhooks (1 endpoint)
| Method | Path | Description | Auth |
|--------|------|-------------|------|
| POST | /github/webhook | GitHub PR webhook | Signature |

**Total: 19 API endpoints**

---

## Project Structure

```
code-review-bot/
├── server/                          # Backend
│   └── src/
│       ├── index.js                 # Express server, all route handlers
│       ├── auth.js                  # GitHub OAuth + JWT utilities
│       ├── db.js                    # Firestore operations + analytics queries
│       ├── gemini.js                # AI review engine (Gemini integration)
│       ├── github.js                # GitHub API (fetch files, post reviews)
│       ├── diff-parser.js           # Diff parsing + line number extraction
│       └── comment-syntax.js        # Language-specific comment formatting
│
├── CodeReviewer/                    # Frontend
│   └── src/
│       ├── api/                     # API service layer
│       │   ├── client.ts            # Axios instance with auth interceptors
│       │   ├── authService.ts       # Authentication API calls
│       │   ├── taskService.ts       # Task & submission CRUD
│       │   ├── reviewService.ts     # Review data fetching
│       │   ├── analysisService.ts   # Submission polling
│       │   └── employeeService.ts   # Team, analytics, skill matrix APIs
│       │
│       ├── store/                   # Zustand state management
│       │   ├── authStore.ts         # Auth state + login/logout
│       │   ├── taskStore.ts         # Tasks + submissions state
│       │   ├── reviewStore.ts       # Review data cache
│       │   └── employeeStore.ts     # Team members state
│       │
│       ├── pages/
│       │   ├── LoginPage.tsx        # GitHub OAuth login
│       │   ├── OAuthCallback.tsx    # Token handling redirect
│       │   ├── TeamSetup.tsx        # Create/join team
│       │   ├── admin/
│       │   │   ├── AdminDashboard.tsx
│       │   │   ├── AdminTaskList.tsx
│       │   │   ├── AdminTaskReview.tsx
│       │   │   ├── AdminSubmissionDetail.tsx
│       │   │   ├── AdminEmployeeList.tsx
│       │   │   ├── AdminEmployeeDetail.tsx
│       │   │   ├── AdminSkillMatrix.tsx
│       │   │   ├── AdminTechStack.tsx
│       │   │   ├── TechStackMembers.tsx
│       │   │   ├── AdminTeamView.tsx
│       │   │   ├── AdminAnalytics.tsx
│       │   │   └── AdminProfile.tsx
│       │   └── employee/
│       │       ├── EmployeeDashboard.tsx
│       │       ├── EmployeeSubmitTask.tsx
│       │       ├── EmployeeTaskHistory.tsx
│       │       ├── EmployeeTaskDetail.tsx
│       │       ├── EmployeeFeedback.tsx
│       │       └── EmployeeProfile.tsx
│       │
│       ├── components/
│       │   ├── common/              # Shared components (Header, Sidebar, etc.)
│       │   ├── ui/                  # shadcn/ui components
│       │   └── review/              # Review-specific components
│       │
│       ├── types/                   # TypeScript type definitions
│       ├── hooks/                   # Custom React hooks
│       ├── utils/                   # Utility functions
│       ├── routes/                  # Route configuration
│       └── layouts/                 # Admin & Employee layout shells
│
└── README.md
```

---

## Environment Variables

### Backend (`server/.env`)
| Variable | Description |
|----------|-------------|
| GITHUB_TOKEN | GitHub PAT with repo scope |
| GITHUB_CLIENT_ID | OAuth app client ID |
| GITHUB_CLIENT_SECRET | OAuth app client secret |
| GEMINI_API_KEY | Google Generative AI API key |
| JWT_SECRET | Secret for signing JWT tokens |
| CLIENT_URL | Frontend URL (default: http://localhost:5173) |
| PORT | Server port (default: 3000) |
| WEBHOOK_SECRET | GitHub webhook signature secret |

### Frontend
- No environment variables required — all API calls proxied through Vite dev server

---

## How to Run

### Prerequisites
- Node.js 18+
- GitHub OAuth App (for authentication)
- Google Gemini API key (for AI reviews)
- Firebase project with Firestore enabled
- `serviceAccountKey.json` in `server/` directory

### Backend
```bash
cd server
npm install
cp .env.example .env    # Fill in your credentials
npm run dev             # Starts on port 3000
```

### Frontend
```bash
cd CodeReviewer
npm install
npm run dev             # Starts on port 5173 (proxied to backend)
```

### Access
- Open http://localhost:5173
- Click "Sign in with GitHub"
- Create a team (mentor) or join with invite code (intern)

---

## What Makes Ryft Different

1. **End-to-End Automation** — From task assignment to AI review to mentor verdict, the entire workflow is automated
2. **Inline Code Comments** — AI doesn't just give a score, it provides line-by-line feedback with severity levels and code context
3. **Multi-Attempt Support** — Interns learn iteratively by resubmitting after feedback
4. **Skill Matrix** — Visual tech stack proficiency tracking that no manual review process can match
5. **Real Data, Not Surveys** — All metrics derived from actual code submissions and AI analysis
6. **Instant Feedback** — No waiting days for code review, AI analysis takes seconds
7. **Language Agnostic** — Reviews any programming language or framework
8. **GitHub Native** — Works with existing GitHub repos, no migration needed
