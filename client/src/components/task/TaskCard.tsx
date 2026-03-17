import { Card, CardContent } from '@/components/ui/card';
import { useNavigate } from 'react-router-dom';
import { Task } from '@/types';
import { formatDate } from '@/utils/formatDate';
import { TechStackChip } from '@/components/common/TechStackChip';

const STATUS_CONFIG: Record<string, { label: string; color: string }> = {
  pending: { label: 'Pending', color: 'text-slate-500' },
  reviewing: { label: 'Under Review', color: 'text-amber-600 dark:text-amber-400' },
  reviewed: { label: 'Reviewed', color: 'text-blue-600 dark:text-blue-400' },
  accepted: { label: 'Accepted', color: 'text-emerald-600 dark:text-emerald-400' },
  changes_requested: { label: 'Changes Requested', color: 'text-amber-600 dark:text-amber-400' },
  failed: { label: 'Failed', color: 'text-red-600 dark:text-red-400' },
};

interface TaskCardProps {
  task: Task;
  basePath: string;
  showEmployee?: boolean;
  employeeName?: string;
  className?: string;
  compact?: boolean;
}

export const TaskCard = ({ task, basePath, className }: TaskCardProps) => {
  const navigate = useNavigate();

  const statusKey = task.latestStatus || null;
  const statusCfg = statusKey ? STATUS_CONFIG[statusKey] || { label: statusKey.replace(/_/g, ' '), color: 'text-muted-foreground' } : null;

  const dateStr = task.latestSubmittedAt || task.createdAt;
  const techStacks = task.techStacks || [];

  return (
    <Card
      className={`cursor-pointer hover:shadow-sm transition-shadow ${className || ''}`}
      onClick={() => navigate(`${basePath}/${task.id}`)}
    >
      <CardContent className="px-5 py-2.5">
        {/* Row 1: Title + Status */}
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0 flex-1">
            <h3 className="text-[15px] font-semibold leading-snug">{task.title}</h3>
            {task.description && (
              <p className="text-[13px] text-muted-foreground mt-0.5 line-clamp-2 leading-snug">
                {task.description}
              </p>
            )}
          </div>
          {statusCfg && (
            <span className={`text-[13px] font-medium shrink-0 ${statusCfg.color}`}>
              {statusCfg.label}
            </span>
          )}
        </div>

        {/* Row 2: Tech stacks + date */}
        {(techStacks.length > 0 || dateStr) && (
          <div className="flex items-center justify-between gap-4 mt-2">
            {techStacks.length > 0 ? (
              <div className="flex items-center gap-1.5 flex-wrap min-w-0">
                {techStacks.map((tech) => (
                  <TechStackChip key={tech} tech={tech} />
                ))}
              </div>
            ) : (
              <div />
            )}
            {dateStr && (
              <span className="text-[12px] text-muted-foreground/50 shrink-0">
                {formatDate(dateStr)}
              </span>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
};
