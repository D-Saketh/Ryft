import { useEffect, useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { FiPlus, FiClock, FiInbox, FiTrendingUp, FiEye, FiCheckCircle, FiXCircle } from 'react-icons/fi';
import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { useAuth } from '@/hooks/useAuth';
import { useTaskStore } from '@/store/taskStore';
import { employeeService } from '@/api/employeeService';
import { PageHeader } from '@/components/common/PageHeader';
import { StatCard } from '@/components/metrics/StatCard';
import { timeAgo } from '@/utils/formatDate';
import { useDemoStore } from '@/store/demoStore';
import { CalendarWidget } from '@/components/calendar/CalendarWidget';
import { DeadlineAlert } from '@/components/calendar/DeadlineAlert';
import { useCalendarEvents } from '@/hooks/useCalendarEvents';
import { dummySubmissions, dummyAnalyticsOverview } from '@/data/dummyData';
import { safeFixed } from '@/lib/utils';
import { TechStackChip } from '@/components/common/TechStackChip';

interface AnalyticsOverview {
  totalSubmissions: number;
  avgScore: number;
}

interface AnalyticsSubmission {
  submissionId: string;
  taskTitle: string;
  taskDescription?: string;
  techStacks?: string[];
  score: number | null;
  status: string;
  mentorVerdict: string | null;
  mentorNote: string | null;
  submittedAt: string;
  severityCounts?: Record<string, number>;
}

const scoreColor = (score: number) => {
  if (score >= 8) return 'text-emerald-600 dark:text-emerald-400';
  if (score >= 5) return 'text-amber-600 dark:text-amber-400';
  return 'text-red-600 dark:text-red-400';
};

const statusConfig: Record<string, { label: string; color: string; icon: React.ElementType }> = {
  pending: { label: 'Pending', color: 'text-muted-foreground', icon: FiClock },
  reviewing: { label: 'Under Review', color: 'text-blue-600 dark:text-blue-400', icon: Loader2 },
  reviewed: { label: 'Pending Analysis', color: 'text-amber-600 dark:text-amber-400', icon: FiEye },
  accepted: { label: 'Accepted', color: 'text-emerald-600 dark:text-emerald-400', icon: FiCheckCircle },
  changes_requested: { label: 'Changes Requested', color: 'text-red-500 dark:text-red-400', icon: FiXCircle },
  failed: { label: 'Failed', color: 'text-red-500 dark:text-red-400', icon: FiXCircle },
};

let cachedEmpOverview: AnalyticsOverview | null = null;
let cachedEmpAllSubs: AnalyticsSubmission[] | null = null;

const EmployeeDashboard = () => {
  const { currentUser } = useAuth();
  const { tasks, isLoading: tasksLoading, fetchTasks } = useTaskStore();
  const calendarEvents = useCalendarEvents();
  const navigate = useNavigate();
  const { isDemoMode } = useDemoStore();

  const [overview, setOverview] = useState<AnalyticsOverview | null>(cachedEmpOverview);
  const [allSubmissions, setAllSubmissions] = useState<AnalyticsSubmission[]>(cachedEmpAllSubs || []);
  const [analyticsLoading, setAnalyticsLoading] = useState(cachedEmpOverview == null);

  useEffect(() => {
    fetchTasks();
  }, []);

  useEffect(() => {
    if (cachedEmpOverview != null) return;
    const loadAnalytics = async () => {
      try {
        const analytics = await employeeService.getMyAnalytics();
        const ov = analytics?.overview || null;
        const subs = (analytics?.submissions || [])
          .sort((a: AnalyticsSubmission, b: AnalyticsSubmission) =>
            new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime()
          );
        cachedEmpOverview = ov;
        cachedEmpAllSubs = subs;
        setOverview(ov);
        setAllSubmissions(subs);
      } catch {
        // Analytics not available
      } finally {
        setAnalyticsLoading(false);
      }
    };
    loadAnalytics();
  }, []);

  const effectiveSubs = isDemoMode ? [...allSubmissions, ...dummySubmissions] : allSubmissions;
  const effectiveOverview = isDemoMode && overview
    ? {
        totalSubmissions: overview.totalSubmissions + dummyAnalyticsOverview.totalSubmissions,
        avgScore: +((overview.avgScore + dummyAnalyticsOverview.avgScore) / 2).toFixed(1),
      }
    : isDemoMode
      ? { totalSubmissions: dummyAnalyticsOverview.totalSubmissions, avgScore: dummyAnalyticsOverview.avgScore }
      : overview;

  const recentSubmissions = effectiveSubs.slice(0, 6);

  const quickStats = useMemo(() => {
    const pendingReview = effectiveSubs.filter(s =>
      !s.mentorVerdict && (s.status === 'reviewing' || s.status === 'reviewed' || s.status === 'pending')
    ).length;
    const pendingTasks = Math.max(0, tasks.length - (effectiveOverview?.totalSubmissions ?? 0));
    const avgScore = effectiveOverview?.avgScore;
    return { pendingReview, pendingTasks, avgScore };
  }, [effectiveSubs, tasks.length, effectiveOverview]);

  const firstLoad = (tasksLoading && tasks.length === 0) && analyticsLoading;

  if (firstLoad) {
    return (
      <div className="space-y-6">
        <PageHeader
          title={`Welcome back, ${currentUser?.name?.split(' ')[0] || 'there'}`}
          description="Here's an overview of your tasks and feedback"
          action={
            <Button onClick={() => navigate('/employee/submit')}>
              <FiPlus className="mr-1.5 h-4 w-4" /> Submit Task
            </Button>
          }
        />
        <Card className="p-4">
          <div className="grid grid-cols-3 gap-4">
            <StatCard label="Pending Review" value={0} color="yellow" icon={FiClock} loading />
            <StatCard label="Pending Tasks" value={0} color="blue" icon={FiInbox} loading />
            <StatCard label="Avg Score" value="--" color="green" icon={FiTrendingUp} loading />
          </div>
        </Card>
        <div className="space-y-3">
          <div className="h-5 w-40 bg-muted-foreground/15 rounded animate-pulse" />
          {Array.from({ length: 4 }).map((_, i) => (
            <Card key={i} className="p-4 animate-pulse">
              <div className="flex items-start justify-between">
                <div className="space-y-2 flex-1">
                  <div className="h-4 w-3/5 bg-muted-foreground/15 rounded" />
                  <div className="h-3 w-4/5 bg-muted-foreground/10 rounded" />
                </div>
                <div className="h-5 w-24 bg-muted-foreground/10 rounded" />
              </div>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Welcome back, ${currentUser?.name?.split(' ')[0] || 'there'}`}
        description="Here's an overview of your tasks and feedback"
        action={
          <Button data-tour="dashboard-submit-btn" onClick={() => navigate('/employee/submit')}>
            <FiPlus className="mr-1.5 h-4 w-4" /> Submit Task
          </Button>
        }
      />

      <Card className="p-4" data-tour="dashboard-stats">
        <div className="grid grid-cols-3 gap-4">
          <StatCard
            label="Pending Review"
            value={quickStats.pendingReview}
            color="yellow"
            icon={FiClock}
            loading={analyticsLoading}
          />
          <StatCard
            label="Pending Tasks"
            value={quickStats.pendingTasks}
            color="blue"
            icon={FiInbox}
            loading={analyticsLoading || tasksLoading}
          />
          <StatCard
            label="Avg Score"
            value={quickStats.avgScore != null ? quickStats.avgScore.toFixed(1) : '--'}
            color="green"
            icon={FiTrendingUp}
            loading={analyticsLoading}
          />
        </div>
      </Card>

      <DeadlineAlert events={calendarEvents} basePath="/employee/tasks" />

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_340px] gap-6">
        {/* Recent Submissions */}
        <div data-tour="dashboard-submissions">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-[15px] font-semibold">Recent Submissions</h3>
            <button
              className="text-[13px] text-primary hover:underline font-medium"
              onClick={() => navigate('/employee/tasks')}
            >
              View all
            </button>
          </div>
          <div className="space-y-3">
            {analyticsLoading ? (
              Array.from({ length: 4 }).map((_, i) => (
                <Card key={i} className="p-4 animate-pulse">
                  <div className="flex items-start justify-between">
                    <div className="space-y-2 flex-1">
                      <div className="h-4 w-3/5 bg-muted-foreground/15 rounded" />
                      <div className="h-3 w-4/5 bg-muted-foreground/10 rounded" />
                    </div>
                    <div className="h-5 w-24 bg-muted-foreground/10 rounded" />
                  </div>
                </Card>
              ))
            ) : recentSubmissions.length === 0 ? (
              <Card className="py-12 text-center">
                <FiInbox className="h-8 w-8 text-muted-foreground/30 mx-auto mb-2" />
                <p className="text-[13px] text-muted-foreground">No submissions yet</p>
              </Card>
            ) : (
              recentSubmissions.map((sub) => {
                const displayStatus = sub.mentorVerdict || sub.status;
                const cfg = statusConfig[displayStatus] || statusConfig.pending;
                const StatusIcon = cfg.icon;

                return (
                  <Card
                    key={sub.submissionId}
                    className="p-4 cursor-pointer bg-gray-50/80 dark:bg-gray-900/40 border-gray-200/80 dark:border-gray-700/40 hover:shadow-md hover:border-gray-300 dark:hover:border-gray-600 transition-all"
                    onClick={() => navigate(`/employee/tasks/${(sub as any).taskId || ''}`)}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <p className="text-[14px] font-semibold truncate">{sub.taskTitle}</p>
                        {sub.taskDescription && (
                          <p className="text-[12px] text-muted-foreground/70 line-clamp-2 mt-1">
                            {sub.taskDescription}
                          </p>
                        )}
                        {(sub.techStacks?.length ?? 0) > 0 && (
                          <div className="flex items-center gap-2 mt-2">
                            {sub.techStacks!.slice(0, 3).map((t) => (
                              <TechStackChip key={t} tech={t} size="sm" />
                            ))}
                            {sub.techStacks!.length > 3 && (
                              <span className="px-2 py-0.5 text-[11px] font-medium rounded-full bg-muted text-muted-foreground border">
                                +{sub.techStacks!.length - 3} more
                              </span>
                            )}
                          </div>
                        )}
                        {sub.score != null && (
                          <div className="flex items-center gap-2 mt-2">
                            <span className="text-[12px] text-muted-foreground/60">Score:</span>
                            <span className={`text-[13px] font-bold tabular-nums ${scoreColor(sub.score)}`}>
                              {safeFixed(sub.score)}/10
                            </span>
                          </div>
                        )}
                      </div>
                      <div className="flex flex-col items-end gap-2 shrink-0">
                        <span className={`inline-flex items-center gap-1 text-[12px] font-medium ${cfg.color}`}>
                          <StatusIcon className={`h-3.5 w-3.5 ${sub.status === 'reviewing' ? 'animate-spin' : ''}`} />
                          {cfg.label}
                        </span>
                        <span className="text-[11px] text-muted-foreground/60">
                          {sub.submittedAt ? timeAgo(sub.submittedAt) : ''}
                        </span>
                      </div>
                    </div>
                  </Card>
                );
              })
            )}
          </div>
        </div>

        {/* Right Sidebar: Calendar + Recent Feedback */}
        <div className="space-y-6">
          <div data-tour="dashboard-calendar"><CalendarWidget events={calendarEvents} calendarPath="/employee/calendar" /></div>
        </div>
      </div>
    </div>
  );
};

export default EmployeeDashboard;
