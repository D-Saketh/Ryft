import { useEffect, useRef, useState, useMemo } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useTaskStore } from '@/store/taskStore';
import { PageHeader } from '@/components/common/PageHeader';
import { StatCard } from '@/components/metrics/StatCard';
import { SearchInput } from '@/components/common/SearchInput';
import { CreateTaskDialog } from '@/components/admin/CreateTaskDialog';
import { TechStackChip } from '@/components/common/TechStackChip';
import { timeAgo } from '@/utils/formatDate';
import { useDebounce } from '@/hooks/useDebounce';
import {
  FiFilter, FiPlus, FiCalendar, FiInbox, FiAlertCircle, FiList
} from 'react-icons/fi';

const AdminTaskList = () => {
  const { tasks, isLoading, fetchTasks } = useTaskStore();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search);
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const pollingRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => { fetchTasks(); }, []);

  // 30s auto-refresh polling
  useEffect(() => {
    pollingRef.current = setInterval(() => { fetchTasks(true); }, 30000);
    return () => { if (pollingRef.current) clearInterval(pollingRef.current); };
  }, []);

  // Auto-open create dialog when navigated with ?create=true
  useEffect(() => {
    if (searchParams.get('create') === 'true') {
      setShowCreateDialog(true);
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const filteredTasks = tasks.filter((t) => {
    if (!debouncedSearch) return true;
    const s = debouncedSearch.toLowerCase();
    return t.title.toLowerCase().includes(s) || t.techStacks.some((ts) => ts.toLowerCase().includes(s));
  });

  const stats = useMemo(() => {
    let totalSubs = 0;
    let pendingVerdicts = 0;
    for (const t of tasks) {
      totalSubs += t.submissionCount || 0;
      pendingVerdicts += t.pendingVerdictCount || 0;
    }
    return { total: tasks.length, totalSubs, pendingVerdicts };
  }, [tasks]);

  const firstLoad = isLoading && tasks.length === 0;

  if (firstLoad) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Task Management"
          description="Loading..."
          action={
            <Button className="gap-2" onClick={() => setShowCreateDialog(true)}>
              <FiPlus className="h-4 w-4" />
              Create Task
            </Button>
          }
        />
        <Card className="p-4">
          <div className="grid grid-cols-3 gap-4">
            <StatCard label="Total Tasks" value={0} color="blue" icon={FiList} loading />
            <StatCard label="Total Submissions" value={0} color="green" icon={FiInbox} loading />
            <StatCard label="Pending Verdicts" value={0} color="yellow" icon={FiAlertCircle} loading />
          </div>
        </Card>
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <Card key={i} className="p-5 animate-pulse">
              <div className="space-y-2">
                <div className="h-4 w-2/5 bg-muted-foreground/15 rounded" />
                <div className="h-3 w-3/5 bg-muted-foreground/10 rounded" />
                <div className="flex gap-2 mt-3">
                  <div className="h-5 w-16 bg-muted-foreground/10 rounded-full" />
                  <div className="h-5 w-20 bg-muted-foreground/10 rounded-full" />
                </div>
              </div>
            </Card>
          ))}
        </div>
        <CreateTaskDialog open={showCreateDialog} onOpenChange={setShowCreateDialog} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Task Management"
        description={`${tasks.length} total tasks`}
        action={
          <Button className="gap-2" onClick={() => setShowCreateDialog(true)}>
            <FiPlus className="h-4 w-4" />
            Create Task
          </Button>
        }
      />

      {/* Stats Cards */}
      <Card className="p-4">
        <div className="grid grid-cols-3 gap-4">
          <StatCard label="Total Tasks" value={stats.total} color="blue" icon={FiList} />
          <StatCard label="Total Submissions" value={stats.totalSubs} color="green" icon={FiInbox} />
          <StatCard label="Pending Verdicts" value={stats.pendingVerdicts} color="yellow" icon={FiAlertCircle} />
        </div>
      </Card>

      {/* Search */}
      <div className="flex items-center justify-between gap-4">
        <div className="flex-1 max-w-md">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search by title or language..."
          />
        </div>
        <span className="text-sm text-muted-foreground flex items-center gap-1.5">
          <FiCalendar className="h-3.5 w-3.5" />
          {filteredTasks.length} of {tasks.length} tasks
        </span>
      </div>

      {/* Task Cards */}
      <div className="space-y-3">
        {filteredTasks.map((task) => {
          const createdTime = task.submittedAt || (task.createdAt?._seconds
            ? new Date(task.createdAt._seconds * 1000).toISOString()
            : task.createdAt);

          return (
            <Card
              key={task.id}
              className="cursor-pointer hover:shadow-md transition-all hover:border-gray-300 dark:hover:border-gray-600"
              onClick={() => navigate(`/admin/tasks/${task.id}`)}
            >
              <CardContent className="px-5 py-4">
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0 flex-1">
                    <h3 className="text-[15px] font-semibold leading-snug">{task.title}</h3>
                    {task.description && (
                      <p className="text-[13px] text-muted-foreground mt-0.5 line-clamp-2 leading-snug">
                        {task.description}
                      </p>
                    )}
                  </div>
                  <span className="text-[12px] text-muted-foreground/60 shrink-0">
                    {createdTime ? timeAgo(createdTime) : ''}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-4 mt-3">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {task.techStacks.length > 0 ? (
                      task.techStacks.map((tech) => (
                        <TechStackChip key={tech} tech={tech} />
                      ))
                    ) : (
                      <span className="text-[12px] text-muted-foreground/50">No tech stack</span>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="inline-flex items-center text-[11px] font-medium px-2 py-0.5 rounded-full bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400">
                      {task.submissionCount ?? 0} submitted
                    </span>
                    {(task.pendingVerdictCount ?? 0) > 0 && (
                      <span className="inline-flex items-center text-[11px] font-medium px-2 py-0.5 rounded-full bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400">
                        {task.pendingVerdictCount} pending
                      </span>
                    )}
                    {(task.acceptedCount ?? 0) > 0 && (
                      <span className="inline-flex items-center text-[11px] font-medium px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400">
                        {task.acceptedCount} accepted
                      </span>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}

        {filteredTasks.length === 0 && (
          <div className="text-center py-12">
            <div className="h-12 w-12 bg-muted rounded-full flex items-center justify-center mx-auto mb-4">
              <FiFilter className="h-6 w-6 text-muted-foreground" />
            </div>
            <p className="text-lg font-medium text-muted-foreground mb-1">No tasks found</p>
            <p className="text-sm text-muted-foreground">
              {tasks.length === 0 ? 'Create your first task to get started.' : 'Try adjusting your search criteria.'}
            </p>
          </div>
        )}
      </div>

      <CreateTaskDialog open={showCreateDialog} onOpenChange={setShowCreateDialog} />
    </div>
  );
};

export default AdminTaskList;
