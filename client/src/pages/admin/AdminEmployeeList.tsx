import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { PageHeader } from '@/components/common/PageHeader';
import { SearchInput } from '@/components/common/SearchInput';
import { employeeService } from '@/api/employeeService';
import { useAuth } from '@/hooks/useAuth';
import { useDebounce } from '@/hooks/useDebounce';
import { User } from '@/types';
import { useDemoStore } from '@/store/demoStore';
import { dummyTeamMembers, dummyAdminAnalytics } from '@/data/dummyData';
import { safeFixed } from '@/lib/utils';
const scoreColor = (score: number) => {
  if (score >= 8) return 'text-emerald-600 dark:text-emerald-400';
  if (score >= 5) return 'text-amber-600 dark:text-amber-400';
  return 'text-red-600 dark:text-red-400';
};

interface InternPerformance {
  internId: string;
  internName: string;
  avgScore: number;
  totalSubmissions: number;
}

let cachedMembers: User[] | null = null;
let cachedPerformance: InternPerformance[] | null = null;

const AdminEmployeeList = () => {
  const { currentUser } = useAuth();
  const navigate = useNavigate();
  const { isDemoMode } = useDemoStore();
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search);
  const [members, setMembers] = useState<User[]>(cachedMembers || []);
  const [performance, setPerformance] = useState<InternPerformance[]>(cachedPerformance || []);
  const [loading, setLoading] = useState(cachedMembers == null);

  useEffect(() => {
    if (cachedMembers) return;
    const loadData = async () => {
      if (!currentUser?.teamId) {
        setLoading(false);
        return;
      }
      try {
        const [teamResult, analytics] = await Promise.all([
          employeeService.getTeam(currentUser.teamId),
          employeeService.getTeamAnalytics().catch(() => null),
        ]);
        cachedMembers = teamResult.members;
        setMembers(teamResult.members);
        if (analytics?.internPerformance) {
          const perf = analytics.internPerformance.map((p: any) => ({
            ...p,
            internId: p.id,
            internName: p.name || p.login || 'Unknown',
            totalSubmissions: p.submissions,
          }));
          cachedPerformance = perf;
          setPerformance(perf);
        }
      } catch {
        // handle error
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, [currentUser?.teamId]);

  const effectiveMembers = isDemoMode ? [...members, ...dummyTeamMembers.filter(dm => !members.some(m => m.id === dm.id))] : members;
  const dummyPerf = dummyAdminAnalytics.internPerformance.map((p: any) => ({
    ...p, internId: p.id, internName: p.name || p.login, totalSubmissions: p.submissions,
  }));
  const effectivePerformance = isDemoMode ? [...performance, ...dummyPerf.filter(dp => !performance.some(p => p.internId === dp.internId))] : performance;

  const filteredEmployees = effectiveMembers.filter((emp) => {
    if (!debouncedSearch) return true;
    const s = debouncedSearch.toLowerCase();
    return emp.name.toLowerCase().includes(s) ||
      (emp.designation || '').toLowerCase().includes(s) ||
      (emp.login || '').toLowerCase().includes(s);
  });

  if (loading) {
    return (
      <div className="space-y-5">
        <PageHeader title="Team Members" description="Loading..." />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <Card key={i} className="flex flex-col">
              <CardContent className="px-4 pt-3 pb-3 animate-pulse">
                <div className="flex items-center gap-3 mb-3">
                  <div className="h-10 w-10 rounded-full bg-muted-foreground/15 shrink-0" />
                  <div className="space-y-1.5 flex-1">
                    <div className="h-3.5 w-2/3 bg-muted-foreground/15 rounded" />
                    <div className="h-3 w-1/3 bg-muted-foreground/10 rounded" />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-x-3 gap-y-2 mb-3">
                  {Array.from({ length: 4 }).map((_, j) => (
                    <div key={j} className="space-y-1">
                      <div className="h-3 w-16 bg-muted-foreground/10 rounded" />
                      <div className="h-4 w-10 bg-muted-foreground/15 rounded" />
                    </div>
                  ))}
                </div>
                <div className="h-8 w-full bg-muted-foreground/10 rounded-md mt-2" />
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Team Members"
        description={`${effectiveMembers.length} team members`}
        action={
          <SearchInput value={search} onChange={setSearch} placeholder="Search members..." />
        }
      />

      {filteredEmployees.length === 0 && (
        <div className="text-center py-12">
          <p className="text-muted-foreground">
            {effectiveMembers.length === 0 ? 'No team members yet. Members can join via invite code.' : 'No matches found.'}
          </p>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredEmployees.map((emp) => {
          const perf = effectivePerformance.find((p) => p.internId === emp.id);

          return (
            <Card key={emp.id} className="flex flex-col">
              <CardContent className="px-4 pt-3 pb-3 flex-1 flex flex-col">
                <div className="flex items-center gap-3 mb-3">
                  <Avatar className="h-10 w-10 shrink-0">
                    <AvatarImage src={emp.avatarUrl || emp.avatar} />
                    <AvatarFallback className="text-sm font-medium bg-muted">{emp.name.charAt(0)}</AvatarFallback>
                  </Avatar>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold truncate leading-tight">{emp.name}</p>
                    <p className="text-xs text-muted-foreground">{emp.designation || emp.login || '—'}</p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-x-3 gap-y-1 mb-3">
                  <div>
                    <p className="text-xs text-muted-foreground">Submissions</p>
                    <p className="text-sm font-bold tabular-nums">{perf?.totalSubmissions || 0}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Avg Score</p>
                    {perf && perf.avgScore > 0 ? (
                      <p className={`text-sm font-bold tabular-nums ${scoreColor(perf.avgScore)}`}>
                        {safeFixed(perf.avgScore)}
                      </p>
                    ) : (
                      <p className="text-sm font-bold text-muted-foreground/40">--</p>
                    )}
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Role</p>
                    <Badge variant="secondary" className="text-xs px-1.5 py-0 font-normal capitalize">{emp.role}</Badge>
                  </div>
                </div>

                <div className="mt-auto pt-2">
                  <Button
                    variant="outline"
                    className="w-full text-xs font-medium h-8 rounded-md"
                    onClick={() => navigate(`/admin/employees/${emp.id}`)}
                  >
                    View details
                  </Button>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
};

export default AdminEmployeeList;
