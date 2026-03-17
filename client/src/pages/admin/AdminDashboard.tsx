import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';

import { useAuth } from '@/hooks/useAuth';
import { PageHeader } from '@/components/common/PageHeader';
import { StatCard } from '@/components/metrics/StatCard';
import { employeeService } from '@/api/employeeService';
import { TechStackChip } from '@/components/common/TechStackChip';
import { timeAgo } from '@/utils/formatDate';
import {
  FiUsers, FiInbox, FiAlertCircle,
  FiPlus, FiEye, FiCheckCircle, FiClock, FiXCircle,
  FiTrendingUp,
} from 'react-icons/fi';
import { Loader2 } from 'lucide-react';
import { useDemoStore } from '@/store/demoStore';
import { dummyAdminSubmissions } from '@/data/dummyData';
import { CreateTaskDialog } from '@/components/admin/CreateTaskDialog';
import { CalendarWidget } from '@/components/calendar/CalendarWidget';
import { DeadlineAlert } from '@/components/calendar/DeadlineAlert';
import { useCalendarEvents } from '@/hooks/useCalendarEvents';
import { useTaskStore } from '@/store/taskStore';
import { useTeamStore } from '@/store/teamStore';

// Cache across navigations
let cachedStats: { totalInterns: number; totalSubmissions: number; pendingReviews: number } | null = null;
let cachedSubmissions: any[] | null = null;
let cachedPerformers: any[] | null = null;

const statusConfig: Record<string, { label: string; color: string; bg: string; icon: React.ElementType }> = {
  pending: { label: 'Pending', color: 'text-muted-foreground', bg: 'bg-muted/60', icon: FiClock },
  reviewing: { label: 'Under Review', color: 'text-blue-600 dark:text-blue-400', bg: 'bg-blue-50 dark:bg-blue-950/40', icon: Loader2 },
  reviewed: { label: 'Pending Analysis', color: 'text-amber-600 dark:text-amber-400', bg: 'bg-amber-50 dark:bg-amber-950/40', icon: FiEye },
  accepted: { label: 'Accepted', color: 'text-emerald-600 dark:text-emerald-400', bg: 'bg-emerald-50 dark:bg-emerald-950/40', icon: FiCheckCircle },
  changes_requested: { label: 'Changes Requested', color: 'text-red-500 dark:text-red-400', bg: 'bg-red-50 dark:bg-red-950/40', icon: FiXCircle },
  failed: { label: 'Failed', color: 'text-red-500 dark:text-red-400', bg: 'bg-red-50 dark:bg-red-950/40', icon: FiXCircle },
};

function getScoreColor(score: number): string {
  if (score >= 8) return 'text-emerald-600 dark:text-emerald-400';
  if (score >= 6) return 'text-amber-600 dark:text-amber-400';
  return 'text-red-500 dark:text-red-400';
}

function getProficiencyLabel(score: number): { label: string; bg: string; text: string } {
  if (score >= 8.5) return { label: 'Expert', bg: 'bg-emerald-100 dark:bg-emerald-950/50', text: 'text-emerald-700 dark:text-emerald-400' };
  if (score >= 6) return { label: 'Proficient', bg: 'bg-amber-100 dark:bg-amber-950/50', text: 'text-amber-700 dark:text-amber-400' };
  return { label: 'Developing', bg: 'bg-red-100 dark:bg-red-950/50', text: 'text-red-700 dark:text-red-400' };
}

const AdminDashboard = () => {
  const { currentUser } = useAuth();
  const navigate = useNavigate();
  const { isDemoMode } = useDemoStore();
  const { fetchTasks: fetchCalendarTasks } = useTaskStore();
  const calendarEvents = useCalendarEvents();
  const { activeTeamId } = useTeamStore();
  const [stats, setStats] = useState(cachedStats || { totalInterns: 0, totalSubmissions: 0, pendingReviews: 0 });
  const [loaded, setLoaded] = useState(cachedStats != null);
  const [submissions, setSubmissions] = useState<any[]>(cachedSubmissions || []);
  const [performers, setPerformers] = useState<any[]>(cachedPerformers || []);
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [subsLoading, setSubsLoading] = useState(cachedSubmissions == null);
  const fetchedRef = useRef(false);

  useEffect(() => { fetchCalendarTasks(); }, []);

  // Clear caches when active team changes
  useEffect(() => {
    cachedStats = null;
    cachedSubmissions = null;
    cachedPerformers = null;
    fetchedRef.current = false;
    setLoaded(false);
    setSubsLoading(true);
    setStats({ totalInterns: 0, totalSubmissions: 0, pendingReviews: 0 });
    setSubmissions([]);
    setPerformers([]);
  }, [activeTeamId]);

  useEffect(() => {
    if (fetchedRef.current) return;
    fetchedRef.current = true;

    const loadData = async () => {
      try {
        const [analytics, subs] = await Promise.all([
          employeeService.getTeamAnalytics().catch(() => null),
          employeeService.getTeamSubmissions(15).catch(() => []),
        ]);

        if (analytics) {
          const newStats = {
            totalInterns: analytics.internPerformance?.length || 0,
            totalSubmissions: analytics.teamOverview?.totalSubmissions || 0,
            pendingReviews: analytics.teamOverview?.statusBreakdown?.reviewed || 0,
          };
          cachedStats = newStats;
          setStats(newStats);

          // Build top performers from intern performance data
          const topPerformers = (analytics.internPerformance || [])
            .filter((p: any) => p.avgScore != null && p.submissions > 0)
            .sort((a: any, b: any) => b.avgScore - a.avgScore)
            .slice(0, 5);
          cachedPerformers = topPerformers;
          setPerformers(topPerformers);
        }

        cachedSubmissions = subs;
        setSubmissions(subs);
      } finally {
        setLoaded(true);
        setSubsLoading(false);
      }
    };
    loadData();
  }, [currentUser?.teamId]);

  const effectiveSubs = isDemoMode ? [...submissions, ...dummyAdminSubmissions] : submissions;

  const pendingVerdicts = effectiveSubs.filter(
    (s) => s.status === 'reviewed' && !s.mentorVerdict
  );

  const recentSubs = effectiveSubs.slice(0, 6);

  const effectiveStats = isDemoMode
    ? {
        totalInterns: Math.max(stats.totalInterns, 6),
        totalSubmissions: stats.totalSubmissions + dummyAdminSubmissions.length,
        pendingReviews: stats.pendingReviews + dummyAdminSubmissions.filter(s => s.status === 'reviewed' && !s.mentorVerdict).length,
      }
    : stats;

  return (
    <div className="space-y-6">
      <PageHeader title="Dashboard" description="Overview of tasks and team performance" />

      {/* Quick Actions */}
      <div className="flex items-center gap-3" data-tour="dashboard-actions">
        <Button size="sm" className="gap-2" onClick={() => setShowCreateDialog(true)}>
          <FiPlus className="h-3.5 w-3.5" />
          Create Task
        </Button>
        {pendingVerdicts.length > 0 && (
          <Button size="sm" variant="outline" className="gap-2" onClick={() => navigate('/admin/pending-reviews')}>
            <FiAlertCircle className="h-3.5 w-3.5" />
            Review Pending ({pendingVerdicts.length})
          </Button>
        )}
      </div>

      {/* Stats */}
      <Card className="p-4" data-tour="dashboard-stats">
        <div className="grid grid-cols-3 gap-4">
          <StatCard label="Total Interns" value={effectiveStats.totalInterns} color="blue" icon={FiUsers} loading={!loaded} />
          <StatCard label="Total Submissions" value={effectiveStats.totalSubmissions} color="green" icon={FiInbox} loading={!loaded} />
          <StatCard label="Pending Reviews" value={effectiveStats.pendingReviews} color="yellow" icon={FiAlertCircle} loading={!loaded} />
        </div>
      </Card>

      <DeadlineAlert events={calendarEvents} basePath="/admin/tasks" />

      {/* Recent Submissions + Right Sidebar */}
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_340px] gap-6">
        {/* Merged Recent Submissions */}
        <div data-tour="dashboard-submissions">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-[15px] font-semibold">Recent Submissions</h3>
            {pendingVerdicts.length > 0 && (
              <button
                className="text-[13px] text-primary hover:underline font-medium"
                onClick={() => navigate('/admin/pending-reviews')}
              >
                View all
              </button>
            )}
          </div>
          <div className="space-y-3">
            {subsLoading ? (
              Array.from({ length: 4 }).map((_, i) => (
                <Card key={i} className="p-4 animate-pulse">
                  <div className="flex items-start justify-between">
                    <div className="space-y-2 flex-1">
                      <div className="h-4 w-3/5 bg-muted-foreground/15 rounded" />
                      <div className="h-3 w-1/4 bg-muted-foreground/10 rounded" />
                      <div className="h-3 w-4/5 bg-muted-foreground/10 rounded mt-2" />
                      <div className="flex gap-2 mt-3">
                        <div className="h-5 w-16 bg-muted-foreground/10 rounded-full" />
                        <div className="h-5 w-16 bg-muted-foreground/10 rounded-full" />
                      </div>
                    </div>
                    <div className="h-5 w-24 bg-muted-foreground/10 rounded" />
                  </div>
                </Card>
              ))
            ) : recentSubs.length === 0 ? (
              <Card className="py-12 text-center">
                <FiInbox className="h-8 w-8 text-muted-foreground/30 mx-auto mb-2" />
                <p className="text-[13px] text-muted-foreground">No submissions yet</p>
              </Card>
            ) : (
              recentSubs.map((sub) => {
                const displayStatus = sub.mentorVerdict || sub.status;
                const cfg = statusConfig[displayStatus] || statusConfig.pending;
                const StatusIcon = cfg.icon;
                const techStacks: string[] = sub.taskTechStacks || sub.techStacks || [];
                const maxTags = 3;
                const visibleTags = techStacks.slice(0, maxTags);
                const extraCount = techStacks.length - maxTags;

                return (
                  <Card
                    key={sub.id}
                    className="p-4 cursor-pointer bg-gray-50/80 dark:bg-gray-900/40 border-gray-200/80 dark:border-gray-700/40 hover:shadow-md hover:border-gray-300 dark:hover:border-gray-600 transition-all"
                    onClick={() => navigate(`/admin/tasks/${sub.taskId}/submissions/${sub.id}`)}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 mb-0.5">
                          <p className="text-[14px] font-semibold truncate">{sub.taskTitle}</p>
                        </div>
                        <p className="text-[12.5px] text-muted-foreground">{sub.internName}</p>
                        {sub.taskDescription && (
                          <p className="text-[12px] text-muted-foreground/70 line-clamp-2 mt-1 max-w-[500px]">
                            {sub.taskDescription}
                          </p>
                        )}
                        <div className="flex items-center gap-2 mt-2.5">
                          {visibleTags.length > 0 && (
                            <>
                              {visibleTags.map((t) => (
                                <TechStackChip key={t} tech={t} size="sm" />
                              ))}
                              {extraCount > 0 && (
                                <span className="px-2 py-0.5 text-[11px] font-medium rounded-full bg-muted text-muted-foreground border">
                                  +{extraCount} more
                                </span>
                              )}
                            </>
                          )}
                        </div>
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

        {/* Right Sidebar: Calendar + Top Performers */}
        <div className="space-y-6">
        <div data-tour="dashboard-calendar"><CalendarWidget events={calendarEvents} calendarPath="/admin/calendar" /></div>
        <Card className="h-fit" data-tour="dashboard-performers">
          <div className="flex items-center justify-between px-5 py-3 border-b">
            <div className="flex items-center gap-2">
              <FiTrendingUp className="h-4 w-4 text-primary" />
              <h3 className="text-[14px] font-semibold">Top Performers</h3>
            </div>
            <span className="text-[11px] text-muted-foreground/60 flex items-center gap-1">
              <span>&#127942;</span> Elite Team
            </span>
          </div>
          <div className="p-3 space-y-2">
            {!loaded ? (
              Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="flex items-center gap-3 p-3 animate-pulse">
                  <div className="h-7 w-7 rounded-full bg-muted-foreground/15" />
                  <div className="flex-1 space-y-1.5">
                    <div className="h-3.5 w-2/3 bg-muted-foreground/15 rounded" />
                    <div className="h-3 w-1/3 bg-muted-foreground/10 rounded" />
                  </div>
                </div>
              ))
            ) : performers.length === 0 ? (
              <div className="py-8 text-center">
                <FiTrendingUp className="h-7 w-7 text-muted-foreground/30 mx-auto mb-2" />
                <p className="text-[13px] text-muted-foreground">No data yet</p>
              </div>
            ) : (
              performers.map((p, idx) => {
                const proficiency = getProficiencyLabel(p.avgScore);
                return (
                  <div
                    key={p.id}
                    className="flex items-center gap-3 p-3 rounded-lg hover:bg-muted/40 transition-colors"
                  >
                    <div className="flex items-center justify-center h-7 w-7 rounded-full bg-muted text-[12px] font-bold text-muted-foreground shrink-0">
                      {idx + 1}
                    </div>
                    <Avatar className="h-7 w-7 shrink-0">
                      <AvatarImage src={p.avatarUrl} />
                      <AvatarFallback className="text-[11px] bg-muted">
                        {(p.name || '?')[0]}
                      </AvatarFallback>
                    </Avatar>
                    <div className="min-w-0 flex-1">
                      <p className="text-[13px] font-medium truncate">{p.name}</p>
                      <p className="text-[11px] text-muted-foreground">
                        {p.submissions} task{p.submissions !== 1 ? 's' : ''} completed
                      </p>
                    </div>
                    <div className="flex flex-col items-end gap-1 shrink-0">
                      <span className={`text-[15px] font-bold ${getScoreColor(p.avgScore)}`}>
                        {p.avgScore}
                      </span>
                      <span className={`text-[10px] font-medium px-1.5 py-0.5 rounded-full ${proficiency.bg} ${proficiency.text}`}>
                        {proficiency.label}
                      </span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </Card>
        </div>
      </div>

      <CreateTaskDialog open={showCreateDialog} onOpenChange={setShowCreateDialog} />
    </div>
  );
};

export default AdminDashboard;
