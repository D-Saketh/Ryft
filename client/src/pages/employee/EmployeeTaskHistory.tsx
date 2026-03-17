import { useEffect, useRef, useState, useMemo } from 'react';
import { useTaskStore } from '@/store/taskStore';
import { TaskCard } from '@/components/task/TaskCard';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

const STATUS_OPTIONS = [
  { value: 'all', label: 'All Statuses' },
  { value: 'pending', label: 'Pending' },
  { value: 'reviewing', label: 'Under Review' },
  { value: 'reviewed', label: 'Reviewed' },
  { value: 'accepted', label: 'Accepted' },
  { value: 'changes_requested', label: 'Changes Requested' },
  { value: 'failed', label: 'Failed' },
  { value: 'not_submitted', label: 'Not Submitted' },
];

const EmployeeTaskHistory = () => {
  const { tasks, isLoading, fetchTasks } = useTaskStore();
  const [statusFilter, setStatusFilter] = useState('all');

  const pollingRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    fetchTasks();
  }, []);

  // 30s auto-refresh polling
  useEffect(() => {
    pollingRef.current = setInterval(() => { fetchTasks(true); }, 30000);
    return () => { if (pollingRef.current) clearInterval(pollingRef.current); };
  }, []);

  const filtered = useMemo(() => {
    if (statusFilter === 'all') return tasks;
    if (statusFilter === 'not_submitted') return tasks.filter((t) => !t.latestStatus);
    return tasks.filter((t) => t.latestStatus === statusFilter);
  }, [tasks, statusFilter]);

  if (isLoading && tasks.length === 0) {
    return (
      <div className="space-y-5">
        <div>
          <h1 className="text-[22px] font-bold tracking-tight">My Tasks</h1>
          <p className="text-[14px] text-muted-foreground mt-0.5">Loading...</p>
        </div>
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="rounded-lg border p-5 animate-pulse">
              <div className="space-y-2">
                <div className="h-4 w-2/5 bg-muted-foreground/15 rounded" />
                <div className="h-3 w-3/5 bg-muted-foreground/10 rounded" />
                <div className="flex gap-2 mt-3">
                  <div className="h-5 w-16 bg-muted-foreground/10 rounded-full" />
                  <div className="h-5 w-20 bg-muted-foreground/10 rounded-full" />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-[22px] font-bold tracking-tight">My Tasks</h1>
          <p className="text-[14px] text-muted-foreground mt-0.5">
            {tasks.length} total task{tasks.length !== 1 ? 's' : ''}
          </p>
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-[160px] h-9 text-[13px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {STATUS_OPTIONS.map((opt) => (
              <SelectItem key={opt.value} value={opt.value} className="text-[13px]">
                {opt.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-3">
        {filtered.map((task) => (
          <TaskCard key={task.id} task={task} basePath="/employee/tasks" />
        ))}
        {filtered.length === 0 && (
          <p className="text-[15px] text-muted-foreground text-center py-12">
            {statusFilter === 'all' ? 'No tasks found.' : 'No tasks match the selected filter.'}
          </p>
        )}
      </div>
    </div>
  );
};

export default EmployeeTaskHistory;
