import { useEffect, useState } from 'react';
import { FiCalendar, FiStar, FiMail, FiBriefcase, FiUsers } from 'react-icons/fi';
import { Card, CardContent } from '@/components/ui/card';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { PageHeader } from '@/components/common/PageHeader';
import { StatCard } from '@/components/metrics/StatCard';
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from '@/components/ui/chart';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid } from 'recharts';
import { useAuth } from '@/hooks/useAuth';
import { employeeService } from '@/api/employeeService';
import { formatDate } from '@/utils/formatDate';
import { useDemoStore } from '@/store/demoStore';
import { dummySubmissions, dummyAnalyticsOverview } from '@/data/dummyData';
import { safeFixed } from '@/lib/utils';

const scoreTimelineConfig = {
  score: { label: 'Score', color: 'var(--chart-1)' },
} satisfies ChartConfig;

const scoreColor = (score: number) => {
  if (score >= 8) return 'text-emerald-600 dark:text-emerald-400';
  if (score >= 5) return 'text-amber-600 dark:text-amber-400';
  return 'text-red-600 dark:text-red-400';
};

let cachedMyAnalytics: any = null;
let cachedTeamName: string | null = null;

export const EmployeeProfile = () => {
  const { currentUser } = useAuth();
  const { isDemoMode } = useDemoStore();
  const [analytics, setAnalytics] = useState<any>(cachedMyAnalytics);
  const [loading, setLoading] = useState(!cachedMyAnalytics);
  const [teamName, setTeamName] = useState<string | null>(cachedTeamName);

  useEffect(() => {
    if (!cachedMyAnalytics) {
      const load = async () => {
        try {
          const result = await employeeService.getMyAnalytics();
          cachedMyAnalytics = result;
          setAnalytics(result);
        } catch {
          // ignore
        } finally {
          setLoading(false);
        }
      };
      load();
    }
    if (!cachedTeamName && currentUser?.teamId) {
      employeeService.getTeam(currentUser.teamId).then(({ team }) => {
        cachedTeamName = team.name;
        setTeamName(team.name);
      }).catch(() => {});
    }
  }, [currentUser?.teamId]);

  if (!currentUser) {
    return (
      <div className="space-y-6">
        <PageHeader title="My Profile" />
        <Card>
          <CardContent className="px-7 py-4 animate-pulse">
            <div className="flex items-center gap-5">
              <div className="h-[72px] w-[72px] rounded-full bg-muted-foreground/15 shrink-0" />
              <div className="space-y-2 flex-1">
                <div className="h-6 w-40 bg-muted-foreground/15 rounded" />
                <div className="h-4 w-28 bg-muted-foreground/10 rounded" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  const realOverview = analytics?.overview || {};
  const realSubmissions = analytics?.submissions || [];

  const effectiveSubmissions = isDemoMode ? [...realSubmissions, ...dummySubmissions] : realSubmissions;
  const overview = isDemoMode
    ? {
        totalSubmissions: (realOverview.totalSubmissions ?? 0) + dummyAnalyticsOverview.totalSubmissions,
        avgScore: realOverview.avgScore
          ? +((realOverview.avgScore + dummyAnalyticsOverview.avgScore) / 2).toFixed(1)
          : dummyAnalyticsOverview.avgScore,
        acceptanceRate: realOverview.acceptanceRate ?? 0,
      }
    : realOverview;
  const avgScore = overview.avgScore || 0;

  const timelineData = [...effectiveSubmissions]
    .filter((s: any) => s.score != null && s.submittedAt && (s.mentorVerdict === 'accepted' || s.mentorVerdict === 'changes_requested'))
    .reverse()
    .map((s: any) => ({
      date: formatDate(s.submittedAt),
      score: s.score,
      task: s.taskTitle,
    }));

  return (
    <div className="space-y-6">
      <PageHeader title="My Profile" />

      {/* Profile Header */}
      <Card>
        <CardContent className="px-7 py-5">
          <div className="flex items-center justify-between gap-5">
            <div className="flex items-center gap-5 min-w-0">
              <Avatar className="h-[72px] w-[72px] shrink-0">
                <AvatarImage src={currentUser.avatarUrl || currentUser.avatar} />
                <AvatarFallback className="text-lg font-medium bg-muted">
                  {currentUser.name?.charAt(0) || '?'}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0">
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
            {avgScore > 0 && (
              <div className="shrink-0 text-right">
                <div className="flex items-center gap-2 justify-end">
                  <FiStar className="h-5 w-5 text-amber-500" />
                  <span className={`text-[28px] font-bold tabular-nums ${scoreColor(avgScore)}`}>
                    {safeFixed(avgScore)}/10
                  </span>
                </div>
                <p className="text-[13px] text-muted-foreground mt-0.5">avg score</p>
              </div>
            )}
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
                <p className="text-[14px] font-medium">Intern</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <FiUsers className="h-4 w-4 text-muted-foreground shrink-0" />
              <div>
                <p className="text-[13px] text-muted-foreground">Team</p>
                <p className="text-[14px] font-medium">{teamName || (currentUser.teamId ? 'Loading...' : 'Not assigned')}</p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Stat Cards */}
      <Card className="p-4">
        <CardContent className="p-0 grid grid-cols-3 gap-3">
          <StatCard label="Total Submissions" value={overview.totalSubmissions ?? 0} color="blue" loading={loading} />
          <StatCard label="Avg Score" value={avgScore > 0 ? avgScore.toFixed(1) : '--'} color="yellow" loading={loading} />
          <StatCard label="Acceptance Rate" value={overview.acceptanceRate != null ? `${overview.acceptanceRate}%` : '--'} color="green" loading={loading} />
        </CardContent>
      </Card>

      {/* Score Progress Timeline */}
      {loading ? (
        <Card>
          <div className="px-5 py-3 border-b">
            <div className="h-4 w-32 bg-muted-foreground/15 rounded animate-pulse" />
            <div className="h-3 w-48 bg-muted-foreground/10 rounded mt-1.5 animate-pulse" />
          </div>
          <div className="p-5">
            <div className="h-[250px] bg-muted-foreground/5 rounded animate-pulse" />
          </div>
        </Card>
      ) : timelineData.length >= 2 ? (
        <Card>
          <div className="px-5 py-3 border-b">
            <h3 className="text-[15px] font-semibold">Score Progress</h3>
            <p className="text-[12px] text-muted-foreground mt-0.5">Your submission scores over time</p>
          </div>
          <div className="p-5">
            <ChartContainer config={scoreTimelineConfig} className="h-[250px] w-full">
              <AreaChart data={timelineData} margin={{ top: 5, right: 10, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="employeeScoreGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="var(--color-score)" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="var(--color-score)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid vertical={false} />
                <XAxis dataKey="date" tickLine={false} axisLine={false} tickMargin={8} fontSize={12} />
                <YAxis domain={[0, 10]} tickLine={false} axisLine={false} tickMargin={8} fontSize={12} />
                <ChartTooltip
                  content={
                    <ChartTooltipContent
                      hideIndicator
                      formatter={(value, _name, item) => (
                        <div className="space-y-0.5">
                          <p className="font-medium tabular-nums">Score: {value}</p>
                          <p className="text-muted-foreground">{item.payload.task}</p>
                        </div>
                      )}
                    />
                  }
                />
                <Area
                  type="monotone"
                  dataKey="score"
                  stroke="var(--color-score)"
                  fill="url(#employeeScoreGradient)"
                  strokeWidth={2}
                  dot={{ r: 3, fill: 'var(--color-score)' }}
                  activeDot={{ r: 5 }}
                />
              </AreaChart>
            </ChartContainer>
          </div>
        </Card>
      ) : null}

    </div>
  );
};

export default EmployeeProfile;
