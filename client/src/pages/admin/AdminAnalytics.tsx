import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card } from '@/components/ui/card';
import { PageHeader } from '@/components/common/PageHeader';
import { StatCard } from '@/components/metrics/StatCard';
import { ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart';
import type { ChartConfig } from '@/components/ui/chart';
import { employeeService } from '@/api/employeeService';
import { Area, AreaChart, Bar, BarChart, XAxis, YAxis, CartesianGrid } from 'recharts';
import { TECH_STACK_LABELS } from '@/utils/constants';
import { FiTrendingUp, FiInbox, FiAlertCircle, FiCheckCircle, FiClock, FiAlertTriangle, FiArrowUp, FiArrowDown, FiChevronRight } from 'react-icons/fi';
import { useDemoStore } from '@/store/demoStore';
import { dummyAdminAnalytics } from '@/data/dummyData';

let cachedAnalytics: any = null;

const scoreTextColor = (score: number | null) => {
  if (score == null) return 'text-muted-foreground';
  if (score >= 8) return 'text-emerald-600 dark:text-emerald-400';
  if (score >= 5) return 'text-amber-600 dark:text-amber-400';
  return 'text-red-600 dark:text-red-400';
};

const timelineChartConfig = {
  score: { label: 'Score', color: 'var(--chart-1)' },
} satisfies ChartConfig;

const severityChartConfig = {
  count: { label: 'Count' },
  critical: { label: 'Critical', color: 'var(--chart-5)' },
  warning: { label: 'Warning', color: 'var(--chart-3)' },
  suggestion: { label: 'Suggestion', color: 'var(--chart-1)' },
  praise: { label: 'Praise', color: 'var(--chart-2)' },
} satisfies ChartConfig;

const AdminAnalytics = () => {
  const navigate = useNavigate();
  const { isDemoMode } = useDemoStore();
  const [loading, setLoading] = useState(cachedAnalytics == null);
  const [analytics, setAnalytics] = useState<any>(cachedAnalytics);

  useEffect(() => {
    if (cachedAnalytics) return;
    const load = async () => {
      try {
        const data = await employeeService.getTeamAnalytics();
        cachedAnalytics = data;
        setAnalytics(data);
      } catch {
        // handle error
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const effectiveAnalytics = isDemoMode && !analytics ? dummyAdminAnalytics : analytics;

  const teamOverview = isDemoMode
    ? {
        ...(effectiveAnalytics?.teamOverview || {}),
        totalSubmissions: (effectiveAnalytics?.teamOverview?.totalSubmissions || 0) + (analytics ? dummyAdminAnalytics.teamOverview.totalSubmissions : 0),
        avgScore: analytics
          ? +((effectiveAnalytics.teamOverview.avgScore + dummyAdminAnalytics.teamOverview.avgScore) / 2).toFixed(1)
          : effectiveAnalytics?.teamOverview?.avgScore || 0,
      }
    : effectiveAnalytics?.teamOverview || {};

  const internPerformance = useMemo(() => {
    const real = effectiveAnalytics?.internPerformance || [];
    const merged = isDemoMode ? [...real, ...(analytics ? dummyAdminAnalytics.internPerformance : [])] : real;
    return merged
      .map((p: any) => ({ ...p }))
      .sort((a: any, b: any) => (b.avgScore || 0) - (a.avgScore || 0));
  }, [effectiveAnalytics, isDemoMode, analytics]);

  const codeQualityInsights = isDemoMode
    ? {
        severityCounts: {
          critical: (effectiveAnalytics?.codeQualityInsights?.severityCounts?.critical || 0) + (analytics ? dummyAdminAnalytics.codeQualityInsights.severityCounts.critical : 0),
          warning: (effectiveAnalytics?.codeQualityInsights?.severityCounts?.warning || 0) + (analytics ? dummyAdminAnalytics.codeQualityInsights.severityCounts.warning : 0),
          suggestion: (effectiveAnalytics?.codeQualityInsights?.severityCounts?.suggestion || 0) + (analytics ? dummyAdminAnalytics.codeQualityInsights.severityCounts.suggestion : 0),
          praise: (effectiveAnalytics?.codeQualityInsights?.severityCounts?.praise || 0) + (analytics ? dummyAdminAnalytics.codeQualityInsights.severityCounts.praise : 0),
        },
        scoreTimeline: [
          ...(effectiveAnalytics?.codeQualityInsights?.scoreTimeline || []),
          ...(analytics ? dummyAdminAnalytics.codeQualityInsights.scoreTimeline : []),
        ],
      }
    : effectiveAnalytics?.codeQualityInsights || {};

  const taskCompletion = isDemoMode
    ? [...(effectiveAnalytics?.taskCompletion || []), ...(analytics ? dummyAdminAnalytics.taskCompletion : [])]
    : effectiveAnalytics?.taskCompletion || [];

  // Score timeline data
  const timelineData = useMemo(() => {
    const timeline = codeQualityInsights.scoreTimeline || [];
    return timeline
      .filter((d: any) => d.score != null && d.date)
      .map((d: any) => ({
        date: new Date(d.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        score: d.score,
        internName: d.internName,
        taskTitle: d.taskTitle,
      }));
  }, [codeQualityInsights]);

  // Severity bar chart data
  const severityData = useMemo(() => {
    const counts = codeQualityInsights.severityCounts || {};
    return [
      { severity: 'Critical', count: counts.critical || 0, fill: 'var(--color-critical)' },
      { severity: 'Warning', count: counts.warning || 0, fill: 'var(--color-warning)' },
      { severity: 'Suggestion', count: counts.suggestion || 0, fill: 'var(--color-suggestion)' },
      { severity: 'Praise', count: counts.praise || 0, fill: 'var(--color-praise)' },
    ];
  }, [codeQualityInsights]);

  if (loading) {
    return (
      <div className="space-y-6">
        <PageHeader title="Analytics Dashboard" description="Team performance insights and metrics" />
        <Card className="p-4">
          <div className="grid grid-cols-3 gap-4">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="rounded-xl px-4 py-4 bg-muted animate-pulse">
                <div className="h-7 w-16 bg-muted-foreground/15 rounded mb-1" />
                <div className="h-4 w-24 bg-muted-foreground/10 rounded" />
              </div>
            ))}
          </div>
        </Card>
        <Card>
          <div className="px-5 py-3 border-b">
            <div className="h-4 w-32 bg-muted-foreground/15 rounded animate-pulse" />
          </div>
          <div className="p-5">
            <div className="h-[200px] bg-muted-foreground/5 rounded animate-pulse" />
          </div>
        </Card>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {Array.from({ length: 2 }).map((_, i) => (
            <Card key={i}>
              <div className="px-5 py-3 border-b">
                <div className="h-4 w-28 bg-muted-foreground/15 rounded animate-pulse" />
              </div>
              <div className="divide-y">
                {Array.from({ length: 3 }).map((_, j) => (
                  <div key={j} className="flex items-center gap-3 px-5 py-3 animate-pulse">
                    <div className="flex-1 space-y-1.5">
                      <div className="h-3.5 w-2/5 bg-muted-foreground/15 rounded" />
                      <div className="h-2 w-full bg-muted-foreground/10 rounded-full" />
                    </div>
                    <div className="h-4 w-10 bg-muted-foreground/10 rounded" />
                  </div>
                ))}
              </div>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  if (!analytics && !isDemoMode) {
    return (
      <div className="space-y-6">
        <PageHeader title="Analytics Dashboard" description="Team performance insights and metrics" />
        <div className="text-center py-20">
          <p className="text-[14px] font-medium text-muted-foreground mb-1">No analytics data available</p>
          <p className="text-[13px] text-muted-foreground">Data will appear once submissions are reviewed.</p>
        </div>
      </div>
    );
  }

  const totalSubmissions = teamOverview.totalSubmissions || 0;
  const avgScore = teamOverview.avgScore || 0;
  const pendingVerdicts = teamOverview.statusBreakdown?.reviewed || 0;

  return (
      <div className="space-y-6">
        <PageHeader title="Analytics Dashboard" description="Team performance insights and metrics" />

        {/* Stat Cards */}
        <Card className="p-4">
          <div className="grid grid-cols-3 gap-4">
            <StatCard label="Total Submissions" value={totalSubmissions} color="green" icon={FiInbox} />
            <StatCard label="Avg Score" value={avgScore ? avgScore.toFixed(1) : '—'} color="yellow" icon={FiTrendingUp} />
            <StatCard label="Pending Verdicts" value={pendingVerdicts} color="red" icon={FiAlertCircle} />
          </div>
        </Card>

        {/* Score Timeline */}
        {timelineData.length > 0 && (
          <Card>
            <div className="px-5 py-3 border-b">
              <h3 className="text-[14px] font-semibold">Score Timeline</h3>
              <p className="text-[12px] text-muted-foreground mt-0.5">Submission scores over time</p>
            </div>
            <div className="p-5">
              <ChartContainer config={timelineChartConfig} className="h-[250px] w-full">
                <AreaChart data={timelineData} margin={{ top: 5, right: 10, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="scoreGradient" x1="0" y1="0" x2="0" y2="1">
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
                            <p className="text-muted-foreground">{item.payload.internName}</p>
                            <p className="text-muted-foreground">{item.payload.taskTitle}</p>
                          </div>
                        )}
                      />
                    }
                  />
                  <Area
                    type="monotone"
                    dataKey="score"
                    stroke="var(--color-score)"
                    fill="url(#scoreGradient)"
                    strokeWidth={2}
                    dot={{ r: 3, fill: 'var(--color-score)' }}
                    activeDot={{ r: 5 }}
                  />
                </AreaChart>
              </ChartContainer>
            </div>
          </Card>
        )}

        {/* Two-column: Task Completion + Code Quality */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Task Completion */}
          {taskCompletion.length > 0 && (
            <Card className="overflow-hidden">
              <div className="px-5 py-3 border-b flex items-center justify-between">
                <div>
                  <h3 className="text-[14px] font-semibold">Task Completion</h3>
                  <p className="text-[12px] text-muted-foreground mt-0.5">{taskCompletion.length} task{taskCompletion.length !== 1 ? 's' : ''} assigned</p>
                </div>
              </div>
              <div className="divide-y">
                {taskCompletion.map((task: any) => {
                  const techStacks: string[] = task.techStacks || [];
                  const accepted = task.accepted || 0;
                  const changes = task.changesRequested || 0;
                  const pending = task.pendingVerdict || 0;

                  return (
                    <div
                      key={task.taskId}
                      className="grid grid-cols-[1fr_auto_auto_auto_auto] items-center gap-x-5 px-4 py-3 cursor-pointer hover:bg-muted/30 transition-colors group"
                      onClick={() => navigate(`/admin/tasks/${task.taskId}`)}
                    >
                      {/* Task name + tech stacks */}
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <p className="text-[13px] font-semibold truncate">{task.title}</p>
                          <FiChevronRight className="h-3 w-3 text-muted-foreground/40 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity" />
                        </div>
                        {techStacks.length > 0 && (
                          <div className="flex gap-1 flex-wrap mt-1">
                            {techStacks.slice(0, 3).map((t: string) => (
                              <span key={t} className="px-1.5 py-px text-[10px] font-medium rounded bg-muted text-muted-foreground">
                                {TECH_STACK_LABELS[t] || t}
                              </span>
                            ))}
                            {techStacks.length > 3 && (
                              <span className="text-[10px] text-muted-foreground">+{techStacks.length - 3}</span>
                            )}
                          </div>
                        )}
                      </div>
                      <div className="text-center w-16">
                        <p className="text-[15px] font-bold tabular-nums">{task.submitted || 0}</p>
                        <p className="text-[9px] text-muted-foreground">Submitted</p>
                      </div>
                      <div className="text-center w-16">
                        <p className="text-[15px] font-bold tabular-nums text-emerald-600 dark:text-emerald-400">{accepted}</p>
                        <p className="text-[9px] text-muted-foreground">Accepted</p>
                      </div>
                      <div className="text-center w-16">
                        <p className="text-[15px] font-bold tabular-nums text-amber-600 dark:text-amber-400">{changes}</p>
                        <p className="text-[9px] text-muted-foreground">Changes</p>
                      </div>
                      <div className="text-center w-16">
                        <p className="text-[15px] font-bold tabular-nums text-blue-600 dark:text-blue-400">{pending}</p>
                        <p className="text-[9px] text-muted-foreground">Pending</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </Card>
          )}

          {/* Code Quality Breakdown */}
          {severityData.some(d => d.count > 0) && (
            <Card>
              <div className="px-5 py-3 border-b">
                <h3 className="text-[14px] font-semibold">Code Quality Breakdown</h3>
              </div>
              <div className="p-5">
                <ChartContainer config={severityChartConfig} className="h-[200px] w-full">
                  <BarChart data={severityData} layout="vertical" margin={{ top: 0, right: 10, left: 0, bottom: 0 }}>
                    <CartesianGrid horizontal={false} />
                    <XAxis type="number" tickLine={false} axisLine={false} fontSize={12} />
                    <YAxis dataKey="severity" type="category" tickLine={false} axisLine={false} width={80} fontSize={12} />
                    <ChartTooltip content={<ChartTooltipContent hideLabel />} />
                    <Bar dataKey="count" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ChartContainer>
              </div>
            </Card>
          )}
        </div>

      </div>
  );
};

export default AdminAnalytics;
