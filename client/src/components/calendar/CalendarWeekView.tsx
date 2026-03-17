import { useNavigate } from 'react-router-dom';
import { FiChevronLeft, FiChevronRight } from 'react-icons/fi';
import { cn } from '@/lib/utils';
import { CalendarEvent } from '@/types';
import { isSameDay } from '@/utils/formatDate';

const DAY_LABELS_SHORT = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

const eventStyles: Record<string, { bg: string; text: string; dot: string }> = {
  red: { bg: 'bg-red-100/70 dark:bg-red-950/40', text: 'text-red-700 dark:text-red-300', dot: 'bg-red-500' },
  blue: { bg: 'bg-blue-100/70 dark:bg-blue-950/40', text: 'text-blue-700 dark:text-blue-300', dot: 'bg-blue-500' },
};

const typeLabel: Record<string, string> = {
  deadline: 'Deadline',
  submission: 'Submitted',
};

function getWeekDates(refDate: Date): Date[] {
  const d = new Date(refDate);
  const day = d.getDay();
  const mondayOffset = day === 0 ? -6 : 1 - day;
  const monday = new Date(d.getFullYear(), d.getMonth(), d.getDate() + mondayOffset);
  return Array.from({ length: 7 }, (_, i) =>
    new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + i)
  );
}

function formatMonthYear(dates: Date[]): string {
  const first = dates[0];
  const last = dates[6];
  const fMonth = first.toLocaleDateString('en-US', { month: 'long' });
  const lMonth = last.toLocaleDateString('en-US', { month: 'long' });
  if (fMonth === lMonth) return `${fMonth} ${first.getFullYear()}`;
  return `${first.toLocaleDateString('en-US', { month: 'short' })} – ${last.toLocaleDateString('en-US', { month: 'short' })} ${last.getFullYear()}`;
}

interface CalendarWeekViewProps {
  events: CalendarEvent[];
  weekStart: Date;
  onChangeWeek: (date: Date) => void;
  basePath: string;
}

export function CalendarWeekView({ events, weekStart, onChangeWeek, basePath }: CalendarWeekViewProps) {
  const navigate = useNavigate();
  const today = new Date();
  const weekDates = getWeekDates(weekStart);

  const prev = () => {
    const d = new Date(weekDates[0]);
    d.setDate(d.getDate() - 7);
    onChangeWeek(d);
  };

  const next = () => {
    const d = new Date(weekDates[0]);
    d.setDate(d.getDate() + 7);
    onChangeWeek(d);
  };

  const goToday = () => onChangeWeek(new Date());

  const getEventsForDay = (date: Date) =>
    events.filter(e => isSameDay(e.date, date));

  const isCurrentWeek = weekDates.some(d => isSameDay(d, today));

  return (
    <div>
      {/* Navigation */}
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-[20px] font-bold tracking-tight">
          {formatMonthYear(weekDates)}
        </h2>
        <div className="flex items-center gap-2">
          {!isCurrentWeek && (
            <button
              onClick={goToday}
              className="text-[13px] font-medium px-3.5 py-1.5 rounded-lg border hover:bg-muted transition-colors"
            >
              Today
            </button>
          )}
          <button onClick={prev} className="p-2 rounded-lg border hover:bg-muted transition-colors text-muted-foreground hover:text-foreground">
            <FiChevronLeft className="h-4 w-4" />
          </button>
          <button onClick={next} className="p-2 rounded-lg border hover:bg-muted transition-colors text-muted-foreground hover:text-foreground">
            <FiChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Week columns */}
      <div className="grid grid-cols-7 gap-3">
        {weekDates.map((date, i) => {
          const isToday = isSameDay(date, today);
          const dayEvents = getEventsForDay(date);

          return (
            <div key={i} className="min-h-[260px]">
              {/* Day header */}
              <div className={cn(
                'text-center pb-3 mb-3 border-b-2',
                isToday ? 'border-primary' : 'border-transparent',
              )}>
                <p className={cn(
                  'text-[11px] font-medium uppercase tracking-wider',
                  isToday ? 'text-primary' : 'text-muted-foreground/50',
                )}>
                  {DAY_LABELS_SHORT[i]}
                </p>
                <div className={cn(
                  'inline-flex items-center justify-center h-9 w-9 rounded-full mt-1 text-[16px] font-bold',
                  isToday
                    ? 'bg-primary text-primary-foreground'
                    : 'text-foreground',
                )}>
                  {date.getDate()}
                </div>
              </div>

              {/* Events */}
              <div className="space-y-2">
                {dayEvents.map(event => {
                  const style = eventStyles[event.color] || eventStyles.blue;
                  return (
                    <button
                      key={event.id}
                      onClick={() => navigate(`${basePath}/${event.taskId}`)}
                      className={cn(
                        'w-full text-left px-3 py-2.5 rounded-xl transition-all hover:shadow-md hover:-translate-y-0.5 cursor-pointer',
                        style.bg,
                      )}
                    >
                      <div className="flex items-center gap-1.5 mb-1">
                        <span className={cn('h-1.5 w-1.5 rounded-full', style.dot)} />
                        <span className={cn('text-[10px] font-semibold uppercase tracking-wide', style.text)}>
                          {typeLabel[event.type]}
                        </span>
                      </div>
                      <p className="text-[12px] font-medium text-foreground line-clamp-2 leading-relaxed">
                        {event.title}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export { getWeekDates };
