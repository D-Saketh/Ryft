import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useAuth } from '@/hooks/useAuth';
import api from '@/api/client';
import { Loader2 } from 'lucide-react';
import { FiUsers, FiUserPlus } from 'react-icons/fi';

const TeamSetup = () => {
  const { checkAuth } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState<'choose' | 'create' | 'join'>('choose');
  const [teamName, setTeamName] = useState('');
  const [inviteCode, setInviteCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleCreate = async () => {
    if (!teamName.trim()) return;
    setLoading(true);
    setError('');
    try {
      await api.post('/api/teams', { name: teamName });
      await checkAuth();
      navigate('/admin/dashboard');
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to create team');
    } finally {
      setLoading(false);
    }
  };

  const handleJoin = async () => {
    if (!inviteCode.trim()) return;
    setLoading(true);
    setError('');
    try {
      await api.post('/api/teams/join', { inviteCode });
      await checkAuth();
      navigate('/employee/dashboard');
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to join team');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-muted/50 p-4">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center space-y-2">
          <div className="bg-primary px-4 py-1.5 w-fit mx-auto">
            <span className="text-[28px] tracking-wide text-primary-foreground" style={{ fontFamily: "'Outfit', sans-serif", fontWeight: 700 }}>Ryft</span>
          </div>
          <h1 className="text-xl font-bold">Set up your team</h1>
          <p className="text-[14px] text-muted-foreground">Create a new team or join an existing one</p>
        </div>

        {error && (
          <div className="p-3 rounded-lg bg-destructive/10 border border-destructive/20 text-destructive text-[14px]">
            {error}
          </div>
        )}

        {mode === 'choose' && (
          <div className="grid grid-cols-2 gap-4">
            <Card className="cursor-pointer hover:border-primary transition-colors" onClick={() => setMode('create')}>
              <CardContent className="p-6 text-center space-y-3">
                <FiUsers className="h-8 w-8 mx-auto text-primary" />
                <div>
                  <p className="font-semibold">Create Team</p>
                  <p className="text-[13px] text-muted-foreground">Become a mentor</p>
                </div>
              </CardContent>
            </Card>
            <Card className="cursor-pointer hover:border-primary transition-colors" onClick={() => setMode('join')}>
              <CardContent className="p-6 text-center space-y-3">
                <FiUserPlus className="h-8 w-8 mx-auto text-primary" />
                <div>
                  <p className="font-semibold">Join Team</p>
                  <p className="text-[13px] text-muted-foreground">Join as an intern</p>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {mode === 'create' && (
          <Card>
            <CardHeader>
              <CardTitle className="text-[17px]">Create a new team</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label className="text-[14px] font-medium mb-1.5 block">Team Name</label>
                <Input
                  placeholder="e.g., Backend Warriors"
                  value={teamName}
                  onChange={(e) => setTeamName(e.target.value)}
                  className="h-10"
                />
              </div>
              <div className="flex gap-2">
                <Button variant="outline" onClick={() => setMode('choose')} className="flex-1">Back</Button>
                <Button onClick={handleCreate} disabled={loading || !teamName.trim()} className="flex-1">
                  {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Create Team'}
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {mode === 'join' && (
          <Card>
            <CardHeader>
              <CardTitle className="text-[17px]">Join an existing team</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label className="text-[14px] font-medium mb-1.5 block">Invite Code</label>
                <Input
                  placeholder="e.g., a1b2c3"
                  value={inviteCode}
                  onChange={(e) => setInviteCode(e.target.value)}
                  className="h-10"
                />
              </div>
              <div className="flex gap-2">
                <Button variant="outline" onClick={() => setMode('choose')} className="flex-1">Back</Button>
                <Button onClick={handleJoin} disabled={loading || !inviteCode.trim()} className="flex-1">
                  {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Join Team'}
                </Button>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
};

export default TeamSetup;
