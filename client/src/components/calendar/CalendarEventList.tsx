import { useNavigate } from 'react-router-dom';
import { FiArrowRight } from 'react-icons/fi';
import { CalendarEvent } from '@/types';
import { formatDateTime } from '@/utils/formatDate';
import { cn } from '@/lib/utils';

const dotColors: Record<string, string> = {
  red: 'bg-red-500',
  blue: 'bg-blue-500',
  green: 'bg-emerald-500',
};

const typeBadge: Record<string, { label: string; bg: string; text: string; border: string }> = {
  deadline: { label: 'Deadline', bg: 'bg-red-50 dark:bg-red-950/30', text: 'text-red-600 dark:text-red-400', border: 'border-red-200 dark:border-red-800' },
  submission: { label: 'Submission', bg: 'bg-blue-50 dark:bg-blue-950/30', text: 'text-blue-600 dark:text-blue-400', border: 'border-blue-200 dark:border-blue-800' },
  review: { label: 'Created', bg: 'bg-emerald-50 dark:bg-emerald-950/30', text: 'text-emerald-600 dark:text-emerald-400', border: 'border-emerald-200 dark:border-emerald-800' },
};

interface CalendarEventListProps {
  events: CalendarEvent[];
  basePath: string;
}

export function CalendarEventList({ events, basePath }: CalendarEventListProps) {
  const navigate = useNavigate();

  if (events.length === 0) {
    return (
      <div className="py-12 text-center">
        <div className="h-12 w-12 rounded-full bg-muted/60 flex items-center justify-center mx-auto mb-3">
          <span className="text-xl">📅</span>
        </div>
        <p className="text-[13px] font-medium text-muted-foreground">No events on this day</p>
        <p className="text-[11px] text-muted-foreground/60 mt-1">Select a day with colored dots to see events</p>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <p className="text-[11px] font-medium text-muted-foreground/60 uppercase tracking-wider px-1 mb-3">
        {events.length} event{events.length !== 1 ? 's' : ''}
      </p>
      {events.map(event => {
        const badge = typeBadge[event.type];
        return (
          <button
            key={event.id}
            onClick={() => navigate(`${basePath}/${event.taskId}`)}
            className="w-full flex items-center gap-3 p-3 rounded-xl border border-transparent hover:border-border hover:bg-muted/40 hover:shadow-sm transition-all text-left group"
          >
            <div className={cn('h-9 w-9 rounded-lg flex items-center justify-center shrink-0', badge.bg)}>
              <span className={cn('h-2.5 w-2.5 rounded-full', dotColors[event.color])} />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-[13px] font-medium truncate group-hover:text-primary transition-colors">
                {event.title.replace(/^(Deadline|Submitted|Created): /, '')}
              </p>
              <p className="text-[11px] text-muted-foreground/70 mt-0.5">{formatDateTime(event.date)}</p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <span className={cn('text-[10px] font-medium px-2 py-0.5 rounded-full border', badge.bg, badge.text, badge.border)}>
                {badge.label}
              </span>
              <FiArrowRight className="h-3.5 w-3.5 text-muted-foreground/40 group-hover:text-primary transition-colors" />
            </div>
          </button>
        );
      })}
    </div>
  );
}
