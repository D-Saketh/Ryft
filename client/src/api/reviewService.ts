import api from './client';
import { BackendReview } from '../types';

export const reviewService = {
  async getSubmissionReview(submissionId: string): Promise<{ submission: any; review: BackendReview | null; previousAttempts: any[] }> {
    const res = await api.get(`/api/submissions/${submissionId}`);
    return {
      submission: res.data.submission,
      review: res.data.review || null,
      previousAttempts: res.data.previousAttempts || [],
    };
  },
};
