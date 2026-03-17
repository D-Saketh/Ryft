export type TaskStatus = 'pending-analysis' | 'under-review' | 'completed' | 'rejected';

export interface Screenshot {
  id: string;
  name: string;
  url: string;
  type: string;
}

export interface Task {
  id: string;
  employeeId?: string;
  title: string;
  description: string;
  githubRepoLink?: string;
  techStacks: string[];
  screenshots?: Screenshot[];
  status?: TaskStatus;
  submittedAt?: string;
  updatedAt?: string;
  analysisId?: string | null;
  reviewId?: string | null;
  teamId?: string;
  // Backend fields
  createdBy?: string;
  deadline?: string | null;
  createdAt?: any;
  attachments?: { name: string; type: string; url: string }[];
  // Enriched stats (mentor only)
  submissionCount?: number;
  pendingVerdictCount?: number;
  acceptedCount?: number;
  // Enriched fields (intern only)
  latestStatus?: string | null;
  latestSubmittedAt?: string | null;
}

export interface CalendarEvent {
  id: string;
  title: string;
  date: Date;
  type: 'deadline' | 'submission' | 'review';
  taskId: string;
  color: string;
}

export type SubmissionStatus = 'pending' | 'reviewing' | 'reviewed' | 'accepted' | 'changes_requested' | 'failed';

export interface Submission {
  id: string;
  taskId: string;
  internId: string;
  repoUrl: string;
  attempt: number;
  status: SubmissionStatus;
  reviewId: string | null;
  mentorVerdict: 'accepted' | 'changes_requested' | null;
  mentorNote: string | null;
  submittedAt: string | null;
  reviewedAt: string | null;
  notes?: string;
  media?: { name: string; type: string; url: string }[];
  // Enriched fields (from backend)
  internName?: string;
  internLogin?: string;
  internAvatarUrl?: string;
  reviewScore?: number | null;
  mentorScoreOverride?: number | null;
}
