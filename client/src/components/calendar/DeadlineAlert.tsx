import { FiAlertTriangle, FiClock } from 'react-icons/fi';
import { CalendarEvent } from '@/types';

interface DeadlineAlertProps {
  events: CalendarEvent[];
  basePath: string;
}

export function DeadlineAlert({ events }: DeadlineAlertProps) {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const weekFromNow = new Date(today.getTime() + 7 * 24 * 60 * 60 * 1000);

  const deadlines = events
    .filter(e => e.type === 'deadline')
    .filter(e => e.date.getTime() <= weekFromNow.getTime())
    .sort((a, b) => a.date.getTime() - b.date.getTime());

  if (deadlines.length === 0) return null;

  const overdue = deadlines.filter(e => e.date.getTime() < today.getTime());
  const upcoming = deadlines.filter(e => e.date.getTime() >= today.getTime());

  const formatRelative = (date: Date) => {
    const diff = Math.ceil((date.getTime() - today.getTime()) / (24 * 60 * 60 * 1000));
    if (diff < 0) return `${Math.abs(diff)}d overdue`;
    if (diff === 0) return 'Today';
    if (diff === 1) return 'Tomorrow';
    return `In ${diff} days`;
  };

  return (
    <div className="space-y-2">
      {overdue.length > 0 && (
        <div
          className="w-full flex items-center gap-3 px-4 py-3 rounded-lg bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/50 text-left"
        >
          <FiAlertTriangle className="h-4 w-4 text-red-500 shrink-0" />
          <div className="flex-1 min-w-0">
            <p className="text-[13px] font-medium text-red-700 dark:text-red-400">
              {overdue.length} overdue deadline{overdue.length > 1 ? 's' : ''}
            </p>
            <div className="flex flex-wrap gap-x-4 gap-y-1 mt-1">
              {overdue.map(e => (
                <span key={e.id} className="text-[12px] text-red-600 dark:text-red-400 truncate max-w-[200px]">
                  {e.title.replace('Deadline: ', '')} · {formatRelative(e.date)}
                </span>
              ))}
            </div>
          </div>
        </div>
      )}

      {upcoming.length > 0 && (
        <div
          className="w-full flex items-center gap-3 px-4 py-3 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/50 text-left"
        >
          <FiClock className="h-4 w-4 text-amber-500 shrink-0" />
          <div className="flex-1 min-w-0">
            <p className="text-[13px] font-medium text-amber-700 dark:text-amber-400">
              {upcoming.length} upcoming deadline{upcoming.length > 1 ? 's' : ''} this week
            </p>
            <div className="flex flex-wrap gap-x-4 gap-y-1 mt-1">
              {upcoming.slice(0, 3).map(e => (
                <span key={e.id} className="text-[12px] text-amber-600 dark:text-amber-400 truncate max-w-[200px]">
                  {e.title.replace('Deadline: ', '')} · {formatRelative(e.date)}
                </span>
              ))}
              {upcoming.length > 3 && (
                <span className="text-[12px] text-amber-500">+{upcoming.length - 3} more</span>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
