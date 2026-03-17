import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FiCalendar } from 'react-icons/fi';
import { Card } from '@/components/ui/card';
import { CalendarGrid } from './CalendarGrid';
import { CalendarEvent } from '@/types';
import { isSameDay } from '@/utils/formatDate';

const dotColors: Record<string, string> = {
  red: 'bg-red-400',
  blue: 'bg-blue-400',
  green: 'bg-emerald-400',
};

interface CalendarWidgetProps {
  events: CalendarEvent[];
  calendarPath: string;
}

export function CalendarWidget({ events, calendarPath }: CalendarWidgetProps) {
  const navigate = useNavigate();
  const [selectedDate, setSelectedDate] = useState<Date | null>(new Date());

  const dayEvents = selectedDate
    ? events.filter(e => isSameDay(e.date, selectedDate))
    : [];

  return (
    <Card className="h-fit">
      <div className="flex items-center justify-between px-5 py-3 border-b">
        <div className="flex items-center gap-2">
          <FiCalendar className="h-4 w-4 text-primary" />
          <h3 className="text-[14px] font-semibold">Calendar</h3>
        </div>
        <span className="text-[11px] text-muted-foreground/50">{events.length} events</span>
      </div>
      <div className="p-3">
        <CalendarGrid
          events={events}
          selectedDate={selectedDate}
          onSelectDate={setSelectedDate}
          compact
        />
        {/* Mini event preview for selected day */}
        {dayEvents.length > 0 && (
          <div className="mt-3 pt-3 border-t space-y-1.5">
            {dayEvents.slice(0, 3).map(e => {
              const typeLabel = e.title.match(/^(Deadline|Submitted|Created)/)?.[1];
              const taskName = e.title.replace(/^(Deadline|Submitted|Created): /, '');
              const bgColors: Record<string, string> = {
                red: 'bg-red-50 dark:bg-red-950/30 border-red-200 dark:border-red-800',
                blue: 'bg-blue-50 dark:bg-blue-950/30 border-blue-200 dark:border-blue-800',
                green: 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800',
              };
              const textColors: Record<string, string> = {
                red: 'text-red-600 dark:text-red-400',
                blue: 'text-blue-600 dark:text-blue-400',
                green: 'text-emerald-600 dark:text-emerald-400',
              };
              return (
                <div
                  key={e.id}
                  className={`flex items-center gap-2 px-2.5 py-1.5 rounded-md border ${bgColors[e.color] || 'bg-muted/50 border-border'} cursor-pointer hover:shadow-sm transition-shadow`}
                  onClick={() => navigate(`${calendarPath.replace('/calendar', '/tasks')}/${e.taskId}`)}
                >
                  <span className={`h-2 w-2 rounded-full shrink-0 ${dotColors[e.color] || 'bg-muted-foreground'}`} />
                  <div className="min-w-0 flex-1">
                    <p className="text-[11px] font-medium truncate">{taskName}</p>
                    {typeLabel && (
                      <p className={`text-[10px] ${textColors[e.color] || 'text-muted-foreground'}`}>{typeLabel}</p>
                    )}
                  </div>
                </div>
              );
            })}
            {dayEvents.length > 3 && (
              <p className="text-[10px] text-muted-foreground/50 px-1">+{dayEvents.length - 3} more</p>
            )}
          </div>
        )}
      </div>
    </Card>
  );
}
