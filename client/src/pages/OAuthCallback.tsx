import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '@/store/authStore';
import { Loader2 } from 'lucide-react';

const OAuthCallback = () => {
  const login = useAuthStore((s) => s.login);
  const navigate = useNavigate();

  useEffect(() => {
    const hash = window.location.hash;
    const token = hash.replace('#token=', '');

    if (!token) {
      navigate('/login?error=auth_failed', { replace: true });
      return;
    }

    login(token)
      .then(() => {
        const user = useAuthStore.getState().currentUser;
        if (!user) {
          navigate('/login?error=auth_failed', { replace: true });
          return;
        }
        if (!user.role || !user.teamId) {
          navigate('/team-setup', { replace: true });
        } else if (user.role === 'admin') {
          navigate('/admin/dashboard', { replace: true });
        } else {
          navigate('/employee/dashboard', { replace: true });
        }
      })
      .catch(() => {
        navigate('/login?error=auth_failed', { replace: true });
      });
  }, []);

  return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="text-center space-y-3">
        <Loader2 className="h-8 w-8 animate-spin mx-auto text-foreground" />
        <p className="text-[15px] text-muted-foreground">Signing you in...</p>
      </div>
    </div>
  );
};

export default OAuthCallback;
