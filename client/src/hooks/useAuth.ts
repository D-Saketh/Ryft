import { useAuthStore } from '../store/authStore';

export const useAuth = () => {
  const { currentUser, isAuthenticated, loading, login, logout, checkAuth } = useAuthStore();
  return {
    currentUser,
    isAuthenticated,
    loading,
    login,
    logout,
    checkAuth,
    isAdmin: currentUser?.role === 'admin',
  };
};
