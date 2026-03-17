import { useAuth } from '@/hooks/useAuth';

function getKey(userId: string, role: string) {
  return `tour_completed_${userId}_${role}`;
}

export function useTour() {
  const { currentUser } = useAuth();
  const userId = currentUser?.id ?? '';
  const role = currentUser?.role ?? '';

  const isTourCompleted = () => {
    if (!userId) return true;
    return localStorage.getItem(getKey(userId, role)) === '1';
  };

  const markTourCompleted = () => {
    if (userId) localStorage.setItem(getKey(userId, role), '1');
  };

  const resetTour = () => {
    if (userId) localStorage.removeItem(getKey(userId, role));
  };

  const shouldAutoStart = () => !isTourCompleted();

  return { isTourCompleted, markTourCompleted, resetTour, shouldAutoStart };
}
