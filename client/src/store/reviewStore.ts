import { create } from 'zustand';
import { BackendReview } from '../types';
import { reviewService } from '../api/reviewService';

interface ReviewState {
  reviews: Record<string, BackendReview>;
  isLoading: boolean;
  fetchSubmissionReview: (submissionId: string) => Promise<{ submission: any; review: BackendReview | null; previousAttempts: any[] }>;
}

export const useReviewStore = create<ReviewState>((set) => ({
  reviews: {},
  isLoading: false,
  fetchSubmissionReview: async (submissionId) => {
    set({ isLoading: true });
    try {
      const result = await reviewService.getSubmissionReview(submissionId);
      if (result.review) {
        set((state) => ({
          reviews: { ...state.reviews, [submissionId]: result.review! },
          isLoading: false,
        }));
      } else {
        set({ isLoading: false });
      }
      return result;
    } catch {
      set({ isLoading: false });
      throw new Error('Failed to fetch review');
    }
  },
}));
