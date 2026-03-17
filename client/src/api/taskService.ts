import api from './client';
import { Task, Submission } from '../types';

export const taskService = {
  async getAll(): Promise<Task[]> {
    const res = await api.get('/api/tasks');
    return (res.data.tasks || []).map(mapTask);
  },

  async getById(taskId: string): Promise<{ task: Task; submissions: Submission[] }> {
    const res = await api.get(`/api/tasks/${taskId}`);
    return {
      task: mapTask(res.data.task),
      submissions: (res.data.submissions || []).map(mapSubmission),
    };
  },

  async create(data: { title: string; description: string; deadline?: string; techStacks?: string[]; attachments?: { name: string; type: string; url: string }[] }): Promise<Task> {
    const res = await api.post('/api/tasks', {
      title: data.title,
      description: data.description,
      deadline: data.deadline,
      techStacks: data.techStacks,
      attachments: data.attachments,
    });
    return mapTask(res.data.task);
  },

  async submitRepo(taskId: string, repoUrl: string, notes?: string, media?: { name: string; type: string; url: string }[]): Promise<Submission> {
    const res = await api.post('/api/submissions', {
      taskId,
      repoUrl,
      notes,
      media,
    });
    return mapSubmission(res.data.submission);
  },

  async getSubmission(submissionId: string): Promise<{ submission: Submission; review: any; previousAttempts: any[] }> {
    const res = await api.get(`/api/submissions/${submissionId}`);
    return {
      submission: mapSubmission(res.data.submission),
      review: res.data.review,
      previousAttempts: res.data.previousAttempts || [],
    };
  },

  async setVerdict(submissionId: string, verdict: 'accepted' | 'changes_requested', note?: string, scoreOverride?: number): Promise<void> {
    await api.patch(`/api/submissions/${submissionId}/verdict`, { verdict, note, scoreOverride });
  },
};

function mapTask(t: any): Task {
  return {
    id: t.id,
    title: t.title,
    description: t.description || '',
    techStacks: t.techStacks || [],
    teamId: t.teamId,
    createdBy: t.createdBy,
    deadline: t.deadline || null,
    attachments: t.attachments || [],
    createdAt: t.createdAt,
    submittedAt: t.createdAt?._seconds
      ? new Date(t.createdAt._seconds * 1000).toISOString()
      : undefined,
    submissionCount: t.submissionCount,
    pendingVerdictCount: t.pendingVerdictCount,
    acceptedCount: t.acceptedCount,
    latestStatus: t.latestStatus || null,
    latestSubmittedAt: t.latestSubmittedAt?._seconds
      ? new Date(t.latestSubmittedAt._seconds * 1000).toISOString()
      : t.latestSubmittedAt || null,
  };
}

function mapSubmission(s: any): Submission {
  return {
    id: s.id,
    taskId: s.taskId,
    internId: s.internId,
    repoUrl: s.repoUrl,
    attempt: s.attempt || 1,
    status: s.status,
    reviewId: s.reviewId || null,
    mentorVerdict: s.mentorVerdict || null,
    mentorNote: s.mentorNote || null,
    submittedAt: s.submittedAt?._seconds
      ? new Date(s.submittedAt._seconds * 1000).toISOString()
      : s.submittedAt || null,
    reviewedAt: s.reviewedAt?._seconds
      ? new Date(s.reviewedAt._seconds * 1000).toISOString()
      : s.reviewedAt || null,
    notes: s.notes || '',
    media: s.media || [],
    internName: s.internName,
    internLogin: s.internLogin,
    internAvatarUrl: s.internAvatarUrl,
    reviewScore: s.reviewScore ?? null,
    mentorScoreOverride: s.mentorScoreOverride ?? null,
  };
}
