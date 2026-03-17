import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FiCalendar, FiMail, FiBriefcase, FiUsers, FiGitPullRequest } from 'react-icons/fi';
import { Card, CardContent } from '@/components/ui/card';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { PageHeader } from '@/components/common/PageHeader';
import { StatCard } from '@/components/metrics/StatCard';
import { useAuth } from '@/hooks/useAuth';
import { employeeService } from '@/api/employeeService';
import { formatDate, timeAgo } from '@/utils/formatDate';
import { useDemoStore } from '@/store/demoStore';
import { dummyAdminAnalytics, dummyAdminRecentActivity } from '@/data/dummyData';
import { safeFixed } from '@/lib/utils';

const scoreColor = (score: number) => {
  if (score >= 8) return 'text-emerald-600 dark:text-emerald-400';
  if (score >= 5) return 'text-amber-600 dark:text-amber-400';
  return 'text-red-600 dark:text-red-400';
};

const statusConfig: Record<string, { label: string; className: string }> = {
  pending: { label: 'Pending', className: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400' },
  reviewing: { label: 'Reviewing', className: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400' },
  reviewed: { label: 'Reviewed', className: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-400' },
  accepted: { label: 'Accepted', className: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400' },
  changes_requested: { label: 'Changes Requested', className: 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400' },
  failed: { label: 'Failed', className: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400' },
};

let cachedTeamAnalytics: any = null;
let cachedRecentActivity: any[] | null = null;
let cachedAdminTeamName: string | null = null;

export const AdminProfile = () => {
  const { currentUser } = useAuth();
  const navigate = useNavigate();
  const { isDemoMode } = useDemoStore();
  const [analytics, setAnalytics] = useState<any>(cachedTeamAnalytics);
  const [recentActivity, setRecentActivity] = useState<any[]>(cachedRecentActivity || []);
  const [loading, setLoading] = useState(!cachedTeamAnalytics);
  const [activityLoading, setActivityLoading] = useState(!cachedRecentActivity);
  const [teamName, setTeamName] = useState<string | null>(cachedAdminTeamName);

  useEffect(() => {
    if (!cachedTeamAnalytics) {
      const load = async () => {
        try {
          const result = await employeeService.getTeamAnalytics();
          cachedTeamAnalytics = result;
          setAnalytics(result);
        } catch {
          // ignore
        } finally {
          setLoading(false);
        }
      };
      load();
    }
    if (!cachedRecentActivity) {
      const loadActivity = async () => {
        try {
          const subs = await employeeService.getTeamSubmissions(8);
          cachedRecentActivity = subs;
          setRecentActivity(subs);
        } catch {
          // ignore
        } finally {
          setActivityLoading(false);
        }
      };
      loadActivity();
    }
    if (!cachedAdminTeamName && currentUser?.teamId) {
      employeeService.getTeam(currentUser.teamId).then(({ team }) => {
        cachedAdminTeamName = team.name;
        setTeamName(team.name);
      }).catch(() => {});
    }
  }, [currentUser?.teamId]);

  if (!currentUser) {
    return (
      <div className="space-y-6">
        <PageHeader title="My Profile" />
        <Card>
          <CardContent className="px-7 py-5 animate-pulse">
            <div className="flex items-center gap-5">
              <div className="h-[72px] w-[72px] rounded-full bg-muted-foreground/15 shrink-0" />
              <div className="space-y-2 flex-1">
                <div className="h-6 w-40 bg-muted-foreground/15 rounded" />
                <div className="h-4 w-28 bg-muted-foreground/10 rounded" />
                <div className="h-3 w-56 bg-muted-foreground/10 rounded" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  const effectiveAnalytics = analytics || (isDemoMode ? dummyAdminAnalytics : null);
  const overview = effectiveAnalytics?.teamOverview || {};
  const realMembers = effectiveAnalytics?.internPerformance || [];
  const members = isDemoMode ? [...realMembers, ...dummyAdminAnalytics.internPerformance.filter((dp: any) => !realMembers.some((m: any) => m.id === dp.id))] : realMembers;
  const sortedMembers = [...members].sort((a: any, b: any) => (b.avgScore || 0) - (a.avgScore || 0));
  const effectiveActivity = isDemoMode ? [...recentActivity, ...dummyAdminRecentActivity] : recentActivity;

  return (
    <div className="space-y-6">
      <PageHeader title="My Profile" />

      {/* Profile Header — expanded with personal details */}
      <Card>
        <CardContent className="px-7 py-5">
          <div className="flex items-center gap-5">
            <Avatar className="h-[72px] w-[72px] shrink-0">
              <AvatarImage src={currentUser.avatarUrl || currentUser.avatar} />
              <AvatarFallback className="text-lg font-medium bg-muted">
                {currentUser.name?.charAt(0) || '?'}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0 flex-1">
              <h2 className="text-[24px] font-semibold tracking-tight">{currentUser.name}</h2>
              {currentUser.designation && (
                <p className="text-[16px] text-muted-foreground mt-0.5">{currentUser.designation}</p>
              )}
              <div className="flex items-center gap-3 mt-2 flex-wrap">
                {currentUser.joinedAt && (
                  <div className="flex items-center gap-1.5 text-[14px] text-muted-foreground">
                    <FiCalendar className="h-3.5 w-3.5" />
                    Joined {formatDate(currentUser.joinedAt)}
                  </div>
                )}
                {currentUser.login && (
                  <Badge variant="secondary" className="text-xs">@{currentUser.login}</Badge>
                )}
              </div>
            </div>
          </div>

          {/* Detail rows below avatar */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-5 pt-5 border-t">
            {currentUser.email && (
              <div className="flex items-center gap-3">
                <FiMail className="h-4 w-4 text-muted-foreground shrink-0" />
                <div className="min-w-0">
                  <p className="text-[13px] text-muted-foreground">Email</p>
                  <p className="text-[14px] font-medium truncate">{currentUser.email}</p>
                </div>
              </div>
            )}
            <div className="flex items-center gap-3">
              <FiBriefcase className="h-4 w-4 text-muted-foreground shrink-0" />
              <div>
                <p className="text-[13px] text-muted-foreground">Role</p>
                <p className="text-[14px] font-medium">Mentor</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <FiUsers className="h-4 w-4 text-muted-foreground shrink-0" />
              <div>
                <p className="text-[13px] text-muted-foreground">Team</p>
                <p className="text-[14px] font-medium">{teamName || (currentUser.teamId ? 'Loading...' : 'No team')} · {members.length} member{members.length !== 1 ? 's' : ''}</p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Stat Cards */}
      <Card className="p-4">
        <CardContent className="p-0 grid grid-cols-2 md:grid-cols-4 gap-3">
          <StatCard label="Total Tasks" value={overview.totalTasks ?? 0} color="blue" loading={loading} />
          <StatCard label="Total Submissions" value={overview.totalSubmissions ?? 0} color="green" loading={loading} />
          <StatCard label="Team Avg Score" value={overview.avgScore != null ? overview.avgScore.toFixed(1) : '--'} color="yellow" loading={loading} />
          <StatCard label="Pending Verdicts" value={overview.pendingVerdicts ?? 0} color="purple" loading={loading} />
        </CardContent>
      </Card>

      {/* Two-column: Team Members + Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Team Members */}
        <Card>
          <CardContent className="p-0">
            <div className="px-5 py-3 border-b">
              <h3 className="text-[15px] font-semibold">Team Members</h3>
            </div>
            {loading ? (
              <div className="divide-y">
                {Array.from({ length: 3 }).map((_, i) => (
                  <div key={i} className="px-5 py-3 animate-pulse flex items-center gap-4">
                    <div className="h-9 w-9 rounded-full bg-muted-foreground/15 shrink-0" />
                    <div className="flex-1 space-y-1.5">
                      <div className="h-4 w-32 bg-muted-foreground/15 rounded" />
                      <div className="h-3 w-20 bg-muted-foreground/10 rounded" />
                    </div>
                  </div>
                ))}
              </div>
            ) : sortedMembers.length === 0 ? (
              <p className="text-[14px] text-muted-foreground px-5 py-6">No team members found.</p>
            ) : (
              <div className="divide-y">
                {sortedMembers.map((m: any) => (
                  <div
                    key={m.internId || m.login}
                    className="px-5 py-3 flex items-center gap-4 hover:bg-muted/50 cursor-pointer transition-colors"
                    onClick={() => navigate(`/admin/employees/${m.internId}`)}
                  >
                    <Avatar className="h-9 w-9 shrink-0">
                      <AvatarImage src={m.avatarUrl || m.avatar} />
                      <AvatarFallback className="text-sm font-medium bg-muted">
                        {(m.name || m.login || '?').charAt(0)}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <p className="text-[14px] font-medium truncate">{m.name || m.login}</p>
                      {m.login && <p className="text-[13px] text-muted-foreground">@{m.login}</p>}
                    </div>
                    <div className="flex items-center gap-5 text-[13px] text-muted-foreground shrink-0">
                      <div className="text-right">
                        <p className="tabular-nums font-medium text-foreground">{m.avgScore != null ? m.avgScore.toFixed(1) : '--'}</p>
                        <p>score</p>
                      </div>
                      <div className="text-right">
                        <p className="tabular-nums font-medium text-foreground">{m.submissions ?? 0}</p>
                        <p>submissions</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Recent Activity */}
        <Card>
          <CardContent className="p-0">
            <div className="px-5 py-3 border-b">
              <h3 className="text-[15px] font-semibold">Recent Activity</h3>
            </div>
            {activityLoading ? (
              <div className="divide-y">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="px-5 py-3 animate-pulse flex items-center gap-3">
                    <div className="h-8 w-8 rounded-full bg-muted-foreground/15 shrink-0" />
                    <div className="flex-1 space-y-1.5">
                      <div className="h-4 w-44 bg-muted-foreground/15 rounded" />
                      <div className="h-3 w-24 bg-muted-foreground/10 rounded" />
                    </div>
                  </div>
                ))}
              </div>
            ) : effectiveActivity.length === 0 ? (
              <p className="text-[14px] text-muted-foreground px-5 py-6">No recent activity.</p>
            ) : (
              <div className="divide-y">
                {effectiveActivity.map((sub: any, idx: number) => {
                  const status = statusConfig[sub.status] || statusConfig.pending;
                  return (
                    <div key={sub.id || idx} className="px-5 py-3 flex items-start gap-3">
                      <div className="h-8 w-8 rounded-full bg-muted flex items-center justify-center shrink-0 mt-0.5">
                        <FiGitPullRequest className="h-3.5 w-3.5 text-muted-foreground" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-[14px] font-medium truncate">{sub.internName || sub.internLogin || 'Unknown'}</p>
                        <p className="text-[13px] text-muted-foreground truncate">{sub.taskTitle || sub.repoUrl || 'Submission'}</p>
                        <div className="flex items-center gap-2 mt-1">
                          <Badge variant="secondary" className={`text-[11px] border-0 ${status.className}`}>
                            {status.label}
                          </Badge>
                          {sub.score != null && (
                            <span className={`text-[13px] font-semibold tabular-nums ${scoreColor(sub.score)}`}>
                              {safeFixed(sub.score)}
                            </span>
                          )}
                        </div>
                      </div>
                      <span className="text-[12px] text-muted-foreground shrink-0 mt-0.5">
                        {sub.submittedAt ? timeAgo(sub.submittedAt) : ''}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default AdminProfile;
