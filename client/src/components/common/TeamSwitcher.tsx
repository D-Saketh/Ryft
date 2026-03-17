import { useEffect } from 'react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useTeamStore } from '@/store/teamStore';

export const TeamSwitcher = () => {
  const { teams, activeTeamId, loading, fetchTeams, setActiveTeam } = useTeamStore();

  useEffect(() => {
    fetchTeams();
  }, [fetchTeams]);

  if (loading || teams.length <= 1) return null;

  return (
    <div className="pl-4 border-l flex items-center">
      <Select value={activeTeamId || ''} onValueChange={setActiveTeam}>
        <SelectTrigger className="h-8 w-[160px] text-[13px] border-muted">
          <SelectValue placeholder="Select team" />
        </SelectTrigger>
        <SelectContent>
          {teams.map((team) => (
            <SelectItem key={team.id} value={team.id} className="text-[13px]">
              {team.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
};
