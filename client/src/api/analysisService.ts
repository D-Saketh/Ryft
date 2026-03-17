import api from './client';

export const analysisService = {
  async pollSubmission(submissionId: string, maxAttempts = 60, intervalMs = 3000): Promise<any> {
    for (let i = 0; i < maxAttempts; i++) {
      const res = await api.get(`/api/submissions/${submissionId}`);
      const { submission, review } = res.data;

      if (submission.status !== 'pending' && submission.status !== 'reviewing') {
        return { submission, review };
      }

      await new Promise((resolve) => setTimeout(resolve, intervalMs));
    }

    throw new Error('Review timed out');
  },
};
