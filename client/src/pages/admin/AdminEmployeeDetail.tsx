import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { FiArrowLeft, FiCalendar, FiStar, FiClock, FiCheckCircle, FiXCircle } from 'react-icons/fi';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from '@/components/ui/chart';
import { employeeService } from '@/api/employeeService';
import { StatCard } from '@/components/metrics/StatCard';
import { TECH_STACK_LABELS } from '@/utils/constants';
import { formatDate } from '@/utils/formatDate';
import { RadarChart, PolarGrid, PolarAngleAxis, Radar } from 'recharts';
import { useDemoStore } from '@/store/demoStore';
import { dummyInternAnalytics } from '@/data/dummyData';
import { safeFixed } from '@/lib/utils';

const scoreColor = (score: number) => {
  if (score >= 8) return 'text-emerald-600 dark:text-emerald-400';
  if (score >= 5) return 'text-amber-600 dark:text-amber-400';
  return 'text-red-600 dark:text-red-400';
};

const scoreBg = (score: number) => {
  if (score >= 8) return 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400';
  if (score >= 5) return 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400';
  return 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400';
};

const statusConfig: Record<string, { icon: typeof FiClock; label: string; className: string }> = {
  pending: { icon: FiClock, label: 'Pending', className: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400' },
  reviewing: { icon: FiClock, label: 'Reviewing', className: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400' },
  reviewed: { icon: FiCheckCircle, label: 'Reviewed', className: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-400' },
  accepted: { icon: FiCheckCircle, label: 'Accepted', className: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400' },
  changes_requested: { icon: FiXCircle, label: 'Changes Requested', className: 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400' },
  failed: { icon: FiXCircle, label: 'Failed', className: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400' },
};

const detailCache = new Map<string, any>();

const AdminEmployeeDetail = () => {
  const { empId } = useParams();
  const navigate = useNavigate();
  const { isDemoMode } = useDemoStore();
  const cached = empId ? detailCache.get(empId) : undefined;
  const [loading, setLoading] = useState(!cached);
  const [analytics, setAnalytics] = useState<any>(cached || null);

  useEffect(() => {
    if (!empId || detailCache.has(empId)) return;
    const loadData = async () => {
      try {
        const result = await employeeService.getInternAnalytics(empId);
        detailCache.set(empId, result);
        setAnalytics(result);
      } catch {
        // handle error
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, [empId]);

  if (loading) {
    return (
      <div className="space-y-6">
        <Button variant="ghost" size="sm" className="gap-1.5 text-[15px] text-muted-foreground -ml-2" onClick={() => navigate(-1)}>
          <FiArrowLeft className="h-4 w-4" /> Back
        </Button>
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
        <Card className="p-4">
          <CardContent className="p-0 grid grid-cols-2 md:grid-cols-4 gap-3">
            <StatCard label="Total Submissions" value={0} color="blue" loading />
            <StatCard label="Accepted" value={0} color="green" loading />
            <StatCard label="Avg Score" value="--" color="yellow" loading />
            <StatCard label="Reviewed" value={0} color="purple" loading />
          </CardContent>
        </Card>
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Card key={i}>
              <CardContent className="p-4 animate-pulse">
                <div className="space-y-2">
                  <div className="h-4 w-2/5 bg-muted-foreground/15 rounded" />
                  <div className="h-3 w-1/4 bg-muted-foreground/10 rounded" />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  const effectiveAnalytics = analytics || (isDemoMode ? dummyInternAnalytics : null);

  if (!effectiveAnalytics) {
    return <p className="text-muted-foreground p-8">Employee not found or no analytics available.</p>;
  }

  const intern = effectiveAnalytics.intern || {};
  const overview = effectiveAnalytics.overview || {};
  const submissions = effectiveAnalytics.submissions || [];
  // Build radar data from per-tech-stack scores
  const techStackScores = overview.techStackScores || {};
  const radarData = Object.entries(techStackScores)
    .filter(([, data]) => (data as any).average > 0)
    .map(([tech, data]) => ({
      tech: TECH_STACK_LABELS[tech] || tech,
      score: (data as any).average,
      count: (data as any).count,
    }));

  const chartConfig = {
    score: { label: 'Score', color: 'hsl(221 83% 53%)' },
  } satisfies ChartConfig;

  const avgScore = overview.avgScore || 0;
  const totalSubmissions = overview.totalSubmissions || 0;
  const acceptedCount = overview.acceptedCount || 0;
  const reviewedCount = overview.reviewedCount || totalSubmissions;

  return (
    <div className="space-y-6">
      <Button variant="ghost" size="sm" className="gap-1.5 text-[15px] text-muted-foreground -ml-2" onClick={() => navigate(-1)}>
        <FiArrowLeft className="h-4 w-4" /> Back
      </Button>

      {/* Profile Header */}
      <Card>
        <CardContent className="px-7 py-2">
          <div className="flex items-center justify-between gap-5">
            <div className="flex items-center gap-5 min-w-0">
              <Avatar className="h-[72px] w-[72px] shrink-0">
                <AvatarImage src={intern.avatarUrl || intern.avatar} />
                <AvatarFallback className="text-lg font-medium bg-muted">
                  {(intern.name || intern.login || '?').charAt(0)}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0">
                <h1 className="text-[24px] font-semibold tracking-tight">{intern.name || intern.login || 'Unknown'}</h1>
                <p className="text-[16px] text-muted-foreground mt-0.5">{intern.designation || intern.login || ''}</p>
                <div className="flex items-center gap-3 mt-2 flex-wrap">
                  {intern.joinedAt && (
                    <div className="flex items-center gap-1.5 text-[14px] text-muted-foreground">
                      <FiCalendar className="h-3.5 w-3.5" />
                      Joined {formatDate(intern.joinedAt)}
                    </div>
                  )}
                  {intern.login && (
                    <Badge variant="secondary" className="text-xs">@{intern.login}</Badge>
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
        </CardContent>
      </Card>

      {/* Quick Stats */}
      <Card className="p-4">
        <CardContent className="p-0 grid grid-cols-2 md:grid-cols-4 gap-3">
          <StatCard label="Total Submissions" value={totalSubmissions} color="blue" />
          <StatCard label="Accepted" value={acceptedCount} color="green" />
          <StatCard label="Avg Score" value={avgScore > 0 ? avgScore.toFixed(1) : 'N/A'} color="yellow" />
          <StatCard label="Reviewed" value={reviewedCount} color="purple" />
        </CardContent>
      </Card>

      {/* Two-column: Task History (left) + Skills (right) */}
      <div className="grid grid-cols-1 lg:grid-cols-10 gap-5">
        {/* Left: Task History Table */}
        <div className="lg:col-span-7">
          <h3 className="text-[16px] font-semibold mb-3">Task History ({submissions.length})</h3>
          {submissions.length === 0 ? (
            <p className="text-sm text-muted-foreground">No submissions yet.</p>
          ) : (
            <Card className="overflow-hidden">
              <CardContent className="p-0">
                {/* Table header */}
                <div className="grid grid-cols-[1fr_auto_auto_auto] gap-4 items-center px-5 py-2.5 bg-muted/40 border-b text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  <span>Title</span>
                  <span className="w-[140px]">Tech Stacks</span>
                  <span className="w-[120px]">Status</span>
                  <span className="w-[100px] text-right">Submitted</span>
                </div>
                {/* Table rows */}
                <div className="divide-y">
                  {submissions.map((sub: any) => {
                    const displayStatus = sub.mentorVerdict || sub.status;
                    const sc = statusConfig[displayStatus] || statusConfig.pending;
                    const techStacks: string[] = sub.techStacks || [];

                    return (
                      <div
                        key={sub.id}
                        className="grid grid-cols-[1fr_auto_auto_auto] gap-4 items-center px-5 py-3.5 cursor-pointer hover:bg-muted/30 transition-colors"
                        onClick={() => navigate(`/admin/tasks/${sub.taskId}/submissions/${sub.id}`)}
                      >
                        <span className="text-[14px] font-medium truncate">{sub.taskTitle || sub.taskId}</span>
                        <div className="w-[140px] flex gap-1 flex-wrap">
                          {techStacks.slice(0, 2).map((t) => (
                            <span key={t} className="px-2 py-0.5 text-[11px] font-medium rounded-md bg-muted border text-muted-foreground">
                              {TECH_STACK_LABELS[t] || t}
                            </span>
                          ))}
                          {techStacks.length > 2 && (
                            <span className="px-1.5 py-0.5 text-[11px] text-muted-foreground">+{techStacks.length - 2}</span>
                          )}
                        </div>
                        <span className={`w-[120px] text-[13px] font-medium ${sc.className.includes('emerald') ? 'text-emerald-600 dark:text-emerald-400' : sc.className.includes('orange') ? 'text-amber-600 dark:text-amber-400' : sc.className.includes('blue') ? 'text-blue-600 dark:text-blue-400' : sc.className.includes('red') ? 'text-red-600 dark:text-red-400' : 'text-muted-foreground'}`}>
                          {sub.mentorVerdict === 'accepted' ? 'Completed' : sub.mentorVerdict === 'changes_requested' ? 'Changes Requested' : sc.label}
                        </span>
                        <span className="w-[100px] text-[13px] text-muted-foreground text-right">
                          {sub.submittedAt ? formatDate(sub.submittedAt) : '—'}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Right: Skill Radar */}
        {radarData.length > 0 && (
          <div className="lg:col-span-3 space-y-5">
            <Card>
              <CardHeader className="pb-0">
                <CardTitle className="text-[16px]">Skill Radar</CardTitle>
                <CardDescription className="text-[13px]">Proficiency across tech stacks</CardDescription>
              </CardHeader>
              <CardContent className="pt-2 pb-0">
                <ChartContainer config={chartConfig} className="mx-auto w-full h-[320px]">
                  <RadarChart data={radarData} outerRadius="65%">
                    <ChartTooltip cursor={false} content={<ChartTooltipContent />} />
                    <PolarAngleAxis dataKey="tech" tick={{ fontSize: 13, fill: 'hsl(var(--muted-foreground))' }} />
                    <PolarGrid className="fill-primary/5 stroke-border" />
                    <Radar
                      dataKey="score"
                      fill="var(--color-score)"
                      fillOpacity={0.15}
                      stroke="var(--color-score)"
                      strokeWidth={2}
                      dot={{ r: 4, fillOpacity: 1, fill: 'var(--color-score)' }}
                    />
                  </RadarChart>
                </ChartContainer>
              </CardContent>
              <CardFooter className="pt-0 pb-4 justify-center">
                <p className="text-[13px] text-muted-foreground">Based on {totalSubmissions} reviewed task{totalSubmissions !== 1 ? 's' : ''}</p>
              </CardFooter>
            </Card>

            {/* Score Breakdown */}
            <Card>
              <CardHeader className="pb-0">
                <CardTitle className="text-[16px]">Score Breakdown</CardTitle>
                <CardDescription className="text-[13px]">Per tech stack performance</CardDescription>
              </CardHeader>
              <CardContent className="pt-4">
                <div className="space-y-4">
                  {radarData
                    .sort((a, b) => b.score - a.score)
                    .map((item) => (
                      <div key={item.tech}>
                        <div className="flex items-center justify-between mb-1.5">
                          <span className="text-[15px] font-semibold">{item.tech}</span>
                          <div className="flex items-center gap-2">
                            <span className="text-[12px] text-muted-foreground">
                              {item.count} review{item.count !== 1 ? 's' : ''}
                            </span>
                            <span className={`text-[17px] font-bold tabular-nums ${scoreColor(item.score)}`}>
                              {safeFixed(item.score)}
                            </span>
                          </div>
                        </div>
                        <div className="h-2 w-full rounded-full bg-muted">
                          <div
                            className="h-full rounded-full bg-primary transition-all"
                            style={{ width: `${(item.score / 10) * 100}%` }}
                          />
                        </div>
                      </div>
                    ))}
                </div>
                {avgScore > 0 && (
                  <>
                    <Separator className="my-4" />
                    <div className="flex items-center justify-between">
                      <span className="text-[15px] font-semibold">Overall</span>
                      <span className={`text-[20px] font-bold tabular-nums ${scoreColor(avgScore)}`}>
                        {safeFixed(avgScore)}/10
                      </span>
                    </div>
                  </>
                )}
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminEmployeeDetail;
