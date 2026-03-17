export interface AnalysisCategory {
  score: number;
  remarks: string;
}

export interface Suggestion {
  severity: 'high' | 'medium' | 'low';
  message: string;
}

export interface Analysis {
  id: string;
  taskId: string;
  repoLink: string;
  analyzedAt: string;
  overallScore: number;
  summary: string;
  categories: {
    codeQuality: AnalysisCategory;
    security: AnalysisCategory;
    performance: AnalysisCategory;
    bestPractices: AnalysisCategory;
    documentation: AnalysisCategory;
  };
  suggestions: Suggestion[];
  filesAnalyzed: number;
  linesOfCode: number;
  languages: Record<string, number>;
}

export interface Review {
  id: string;
  taskId: string;
  adminId: string;
  feedback: string;
  scores: Record<string, number>;
  decision: 'completed' | 'rejected';
  reviewedAt: string;
}

// Backend review from AI analysis
export interface BackendReview {
  id: string;
  repo: string;
  prNumber: number | null;
  author: string;
  overallScore: number;
  categoryScores: {
    understanding?: { score: number; remarks: string };
    quality?: { score: number; remarks: string };
    correctness?: { score: number; remarks: string };
    best_practices?: { score: number; remarks: string };
  } | null;
  summary: string;
  keyFindings: string[];
  comments: BackendReviewComment[];
  submissionId: string | null;
  summaryFileUrl: string | null;
  createdAt: any;
}

export interface BackendReviewComment {
  line: number;
  comment: string;
  severity: 'critical' | 'warning' | 'suggestion' | 'praise';
  category?: string;
  filename: string;
  codeSnippet?: { lineNumber: number; text: string; isTarget: boolean }[];
}
