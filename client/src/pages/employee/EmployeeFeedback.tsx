import { useEffect, useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent } from '@/components/ui/card';
import { PageHeader } from '@/components/common/PageHeader';
import { employeeService } from '@/api/employeeService';
import { formatDate } from '@/utils/formatDate';
import { TECH_STACK_LABELS } from '@/utils/constants';
import { useDemoStore } from '@/store/demoStore';
import { dummySubmissions, dummyAnalyticsOverview } from '@/data/dummyData';
import { safeFixed } from '@/lib/utils';
import { FiCheck, FiCheckCircle, FiTarget, FiZap, FiShield, FiAward } from 'react-icons/fi';
import {
  Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, ResponsiveContainer, Tooltip,
} from 'recharts';

interface TechStackScore {
  average: number;
  count: number;
}

interface AnalyticsOverview {
  totalSubmissions: number;
  avgScore: number;
  criticals: number;
  warnings: number;
  suggestions: number;
  praises: number;
  techStackScores?: Record<string, TechStackScore>;
}

interface AnalyticsSubmission {
  id: string;
  submissionId?: string;
  taskId: string;
  taskTitle: string;
  taskDescription?: string;
  techStacks?: string[];
  score: number | null;
  status: string;
  mentorVerdict: string | null;
  mentorNote: string | null;
  submittedAt: string;
  severityCounts?: Record<string, number>;
  categoryScores?: Record<string, { score: number; remarks: string }> | null;
  summary?: string | null;
}

const scoreColor = (score: number) => {
  if (score >= 8) return 'text-emerald-600 dark:text-emerald-400';
  if (score >= 5) return 'text-amber-600 dark:text-amber-400';
  return 'text-red-600 dark:text-red-400';
};

const statusDisplay = (sub: AnalyticsSubmission): { label: string; color: string; icon?: JSX.Element } => {
  const verdict = sub.mentorVerdict;
  if (verdict === 'accepted') return {
    label: 'Approved',
    color: 'text-emerald-600 dark:text-emerald-400',
    icon: <FiCheck className="h-4 w-4" />,
  };
  if (verdict === 'changes_requested') return {
    label: 'Changes Requested',
    color: 'text-amber-600 dark:text-amber-400',
  };
  switch (sub.status) {
    case 'reviewing': return { label: 'Under Review', color: 'text-blue-600 dark:text-blue-400' };
    case 'reviewed': return { label: 'Reviewed', color: 'text-blue-600 dark:text-blue-400' };
    case 'failed': return { label: 'Failed', color: 'text-red-600 dark:text-red-400' };
    default: return { label: 'Pending', color: 'text-slate-500' };
  }
};

let cachedFeedbackOverview: AnalyticsOverview | null = null;
let cachedFeedbackSubs: AnalyticsSubmission[] | null = null;

const EmployeeFeedback = () => {
  const navigate = useNavigate();
  const { isDemoMode } = useDemoStore();
  const [overview, setOverview] = useState<AnalyticsOverview | null>(cachedFeedbackOverview);
  const [submissions, setSubmissions] = useState<AnalyticsSubmission[]>(cachedFeedbackSubs || []);
  const [loading, setLoading] = useState(cachedFeedbackOverview == null);

  useEffect(() => {
    if (cachedFeedbackOverview != null) return;
    const loadAnalytics = async () => {
      try {
        const analytics = await employeeService.getMyAnalytics();
        const ov = analytics?.overview || null;
        const subs = (analytics?.submissions || []).sort(
          (a: AnalyticsSubmission, b: AnalyticsSubmission) =>
            new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime()
        );
        cachedFeedbackOverview = ov;
        cachedFeedbackSubs = subs;
        setOverview(ov);
        setSubmissions(subs);
      } catch {
        // Analytics not available
      } finally {
        setLoading(false);
      }
    };
    loadAnalytics();
  }, []);

  const effectiveOverview = useMemo(() => {
    if (isDemoMode && overview) {
      return {
        ...overview,
        totalSubmissions: overview.totalSubmissions + dummyAnalyticsOverview.totalSubmissions,
        avgScore: +((overview.avgScore + dummyAnalyticsOverview.avgScore) / 2).toFixed(1),
      };
    }
    return isDemoMode ? dummyAnalyticsOverview : overview;
  }, [isDemoMode, overview]);

  const effectiveSubs = isDemoMode ? [...submissions, ...dummySubmissions] : submissions;

  // Only show submissions that have been reviewed (with verdict)
  const feedbackSubs = effectiveSubs.filter(
    (s) => s.mentorVerdict === 'accepted' || s.mentorVerdict === 'changes_requested'
  );

  const ov = effectiveOverview;
  const techScores = ov?.techStackScores || {};
  const techEntries = Object.entries(techScores).sort((a, b) => b[1].average - a[1].average);

  // Radar chart data
  const radarData = techEntries.map(([tech, data]) => ({
    tech: TECH_STACK_LABELS[tech] || tech,
    score: data.average,
    reviews: data.count,
    fullMark: 10,
  }));

  // Category score averages across all reviewed submissions
  const categoryAvgs = useMemo(() => {
    const totals: Record<string, { sum: number; count: number }> = {};
    for (const sub of feedbackSubs) {
      if (!sub.categoryScores) continue;
      for (const [cat, data] of Object.entries(sub.categoryScores)) {
        if (!totals[cat]) totals[cat] = { sum: 0, count: 0 };
        totals[cat].sum += data.score;
        totals[cat].count += 1;
      }
    }
    return Object.entries(totals).map(([cat, { sum, count }]) => ({
      category: cat,
      average: Math.round((sum / count) * 10) / 10,
    }));
  }, [feedbackSubs]);

  // Acceptance rate
  const acceptedCount = feedbackSubs.filter((s) => s.mentorVerdict === 'accepted').length;
  const acceptanceRate = feedbackSubs.length > 0 ? Math.round((acceptedCount / feedbackSubs.length) * 100) : null;

  if (loading) {
    return (
      <div className="space-y-6">
        <PageHeader title="My Feedback" description="View your skill scores and all review feedback" />
        <div className="rounded-lg border p-6 animate-pulse">
          <div className="h-5 w-24 bg-muted-foreground/15 rounded mb-4" />
          <div className="h-64 bg-muted-foreground/10 rounded" />
        </div>
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="rounded-lg border p-5 animate-pulse">
              <div className="h-4 w-2/5 bg-muted-foreground/15 rounded mb-2" />
              <div className="h-3 w-3/5 bg-muted-foreground/10 rounded" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader title="My Feedback" description="View your skill scores and all review feedback" />

      {/* Skill Scores Card */}
      {techEntries.length > 0 && ov && (
        <Card>
          <CardContent className="px-6 py-5">
            {/* Header row */}
            <div className="flex items-baseline justify-between mb-4">
              <h3 className="text-[15px] font-semibold">Skill Scores</h3>
              {ov.avgScore != null && (
                <div className="text-right">
                  <span className={`text-2xl font-bold tabular-nums ${scoreColor(ov.avgScore)}`}>
                    {safeFixed(ov.avgScore)}
                  </span>
                  <span className="text-[13px] text-muted-foreground">/10 overall</span>
                </div>
              )}
            </div>

            <div className="flex flex-col md:flex-row items-center gap-6">
              {/* Radar chart */}
              {radarData.length >= 3 ? (
                <div className="w-full md:w-1/2 h-[320px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <RadarChart data={radarData} cx="50%" cy="50%" outerRadius="70%">
                      <PolarGrid stroke="#d1d5db" />
                      <PolarAngleAxis
                        dataKey="tech"
                        tick={{ fontSize: 14, fill: '#374151', fontWeight: 500 }}
                        tickLine={false}
                      />
                      <PolarRadiusAxis
                        angle={90}
                        domain={[0, 10]}
                        tick={{ fontSize: 11, fill: '#9ca3af' }}
                        axisLine={false}
                        tickCount={5}
                      />
                      <Tooltip
                        content={({ active, payload }) => {
                          if (!active || !payload?.length) return null;
                          const d = payload[0].payload;
                          return (
                            <div className="rounded-lg border bg-background px-3 py-2 shadow-md">
                              <p className="text-[13px] font-semibold">{d.tech}</p>
                              <p className="text-[12px] text-muted-foreground mt-0.5">
                                Score: <span className="font-bold text-foreground">{d.score}/10</span>
                              </p>
                              {d.reviews != null && (
                                <p className="text-[12px] text-muted-foreground">
                                  {d.reviews} review{d.reviews !== 1 ? 's' : ''}
                                </p>
                              )}
                            </div>
                          );
                        }}
                      />
                      <Radar
                        dataKey="score"
                        stroke="#1f2937"
                        fill="#d1d5db"
                        fillOpacity={0.5}
                        strokeWidth={1.5}
                        dot={{ r: 5, fill: '#1f2937', strokeWidth: 0 }}
                      />
                    </RadarChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="w-full md:w-1/2" />
              )}

              {/* Tech stack score list */}
              <div className="w-full md:w-1/2 space-y-0">
                {techEntries.map(([tech, data]) => (
                  <div key={tech} className="flex items-center justify-between py-2.5 border-b last:border-b-0">
                    <span className="text-[14px] font-medium">
                      {TECH_STACK_LABELS[tech] || tech}
                    </span>
                    <div className="flex items-center gap-4">
                      <span className="text-[13px] text-muted-foreground">
                        {data.count} review{data.count !== 1 ? 's' : ''}
                      </span>
                      <span className={`text-[15px] font-bold tabular-nums w-8 text-right ${scoreColor(data.average)}`}>
                        {safeFixed(data.average)}
                      </span>
                    </div>
                  </div>
                ))}

                {/* Overall average row */}
                {ov.avgScore != null && (
                  <div className="flex items-center justify-between pt-3 mt-1">
                    <span className="text-[14px] font-semibold">Overall Average</span>
                    <span className={`text-[15px] font-bold tabular-nums ${scoreColor(ov.avgScore)}`}>
                      {safeFixed(ov.avgScore)}/10
                    </span>
                  </div>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Stats Row: Category Averages + Acceptance Rate */}
      {(categoryAvgs.length > 0 || acceptanceRate != null) && (
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
          {/* Acceptance Rate */}
          {acceptanceRate != null && (
            <Card>
              <CardContent className="px-4 py-3.5 flex items-center gap-3">
                <div className="h-9 w-9 rounded-lg bg-emerald-50 dark:bg-emerald-950/30 flex items-center justify-center shrink-0">
                  <FiCheckCircle className="h-4.5 w-4.5 text-emerald-600 dark:text-emerald-400" />
                </div>
                <div>
                  <p className="text-[11px] text-muted-foreground leading-tight">Acceptance Rate</p>
                  <p className="text-lg font-bold tabular-nums text-emerald-600 dark:text-emerald-400">{acceptanceRate}%</p>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Category score cards */}
          {categoryAvgs.map(({ category, average }) => {
            const catConfig: Record<string, { label: string; icon: JSX.Element; bg: string }> = {
              understanding: { label: 'Understanding', icon: <FiTarget className="h-4 w-4 text-blue-600 dark:text-blue-400" />, bg: 'bg-blue-50 dark:bg-blue-950/30' },
              quality: { label: 'Code Quality', icon: <FiAward className="h-4 w-4 text-purple-600 dark:text-purple-400" />, bg: 'bg-purple-50 dark:bg-purple-950/30' },
              correctness: { label: 'Correctness', icon: <FiShield className="h-4 w-4 text-amber-600 dark:text-amber-400" />, bg: 'bg-amber-50 dark:bg-amber-950/30' },
              best_practices: { label: 'Best Practices', icon: <FiZap className="h-4 w-4 text-teal-600 dark:text-teal-400" />, bg: 'bg-teal-50 dark:bg-teal-950/30' },
            };
            const cfg = catConfig[category] || { label: category.replace(/_/g, ' '), icon: <FiTarget className="h-4 w-4 text-muted-foreground" />, bg: 'bg-muted' };
            return (
              <Card key={category}>
                <CardContent className="px-4 py-3.5 flex items-center gap-3">
                  <div className={`h-9 w-9 rounded-lg ${cfg.bg} flex items-center justify-center shrink-0`}>
                    {cfg.icon}
                  </div>
                  <div>
                    <p className="text-[11px] text-muted-foreground leading-tight capitalize">{cfg.label}</p>
                    <p className={`text-lg font-bold tabular-nums ${scoreColor(average)}`}>{safeFixed(average)}</p>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* All Feedback */}
      <div className="space-y-3">
        <h3 className="text-[15px] font-semibold">
          All Feedback
          {feedbackSubs.length > 0 && (
            <span className="ml-2 text-[13px] text-muted-foreground font-normal">
              {feedbackSubs.length}
            </span>
          )}
        </h3>

        {feedbackSubs.map((sub) => {
          const st = statusDisplay(sub);
          const catScores = sub.categoryScores;
          const techStacks = sub.techStacks || [];

          return (
            <Card
              key={sub.id || sub.submissionId}
              className="cursor-pointer hover:shadow-sm transition-shadow"
              onClick={() => navigate(`/employee/tasks/${sub.taskId}`)}
            >
              <CardContent className="px-6 py-4">
                {/* Row 1: Title + Status */}
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0 flex-1">
                    <h4 className="text-[15px] font-semibold">{sub.taskTitle}</h4>
                    <div className="flex items-center gap-1.5 mt-0.5 text-[13px] text-muted-foreground">
                      {sub.submittedAt && (
                        <span>{formatDate(sub.submittedAt)}</span>
                      )}
                    </div>
                  </div>
                  <span className={`inline-flex items-center gap-1 text-[13px] font-medium shrink-0 ${st.color}`}>
                    {st.icon}
                    {st.label}
                  </span>
                </div>

                {/* Row 2: Summary / Mentor note */}
                {(sub.summary || sub.mentorNote) && (
                  <p className="text-[13px] text-muted-foreground mt-2 leading-relaxed line-clamp-2">
                    {sub.summary || sub.mentorNote}
                  </p>
                )}

                {/* Row 3: Tech stack scores */}
                {catScores && Object.keys(catScores).length > 0 && (
                  <div className="flex items-center gap-4 flex-wrap mt-3">
                    {techStacks.length > 0 && techStacks.map((tech) => (
                      <span key={tech} className="text-[12px] text-muted-foreground">
                        {TECH_STACK_LABELS[tech] || tech}
                        {' '}
                        {sub.score != null && (
                          <span className={`font-bold ${scoreColor(sub.score)}`}>{safeFixed(sub.score)}/10</span>
                        )}
                      </span>
                    ))}
                    {techStacks.length === 0 && Object.entries(catScores).map(([cat, data]) => (
                      <span key={cat} className="text-[12px] text-muted-foreground">
                        <span className="capitalize">{cat.replace(/_/g, ' ')}</span>
                        {' '}
                        <span className={`font-bold ${scoreColor(data.score)}`}>{data.score}/10</span>
                      </span>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          );
        })}

        {feedbackSubs.length === 0 && (
          <p className="text-[15px] text-muted-foreground text-center py-12">
            No feedback received yet. Submit tasks to get reviewed!
          </p>
        )}
      </div>
    </div>
  );
};

export default EmployeeFeedback;
