import { useState } from 'react';
import { FiChevronLeft, FiChevronRight } from 'react-icons/fi';
import { cn } from '@/lib/utils';
import { CalendarEvent } from '@/types';
import { isSameDay, getMonthDays } from '@/utils/formatDate';

const DAY_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const dotColors: Record<string, string> = {
  red: 'bg-red-400',
  blue: 'bg-blue-400',
  green: 'bg-emerald-400',
};

interface CalendarGridProps {
  events: CalendarEvent[];
  selectedDate: Date | null;
  onSelectDate: (date: Date) => void;
  compact?: boolean;
}

export function CalendarGrid({ events, selectedDate, onSelectDate, compact }: CalendarGridProps) {
  const today = new Date();
  const [year, setYear] = useState(today.getFullYear());
  const [month, setMonth] = useState(today.getMonth());

  const days = getMonthDays(year, month);

  const prev = () => {
    if (month === 0) { setYear(y => y - 1); setMonth(11); }
    else setMonth(m => m - 1);
  };

  const next = () => {
    if (month === 11) { setYear(y => y + 1); setMonth(0); }
    else setMonth(m => m + 1);
  };

  const goToday = () => {
    setYear(today.getFullYear());
    setMonth(today.getMonth());
    onSelectDate(today);
  };

  const getEventsForDay = (date: Date) =>
    events.filter(e => isSameDay(e.date, date));

  const isCurrentMonthView = year === today.getFullYear() && month === today.getMonth();

  return (
    <div>
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <button
          onClick={prev}
          className={cn(
            'rounded-lg hover:bg-muted transition-colors text-muted-foreground hover:text-foreground',
            compact ? 'p-1' : 'p-2',
          )}
        >
          <FiChevronLeft className={compact ? 'h-3.5 w-3.5' : 'h-4.5 w-4.5'} />
        </button>
        <div className="flex items-center gap-2">
          <h3 className={cn('font-semibold tracking-tight', compact ? 'text-[13px]' : 'text-[17px]')}>
            {MONTH_NAMES[month]} {year}
          </h3>
          {!compact && !isCurrentMonthView && (
            <button
              onClick={goToday}
              className="text-[11px] font-medium text-primary hover:text-primary/80 px-2 py-0.5 rounded-full bg-primary/8 hover:bg-primary/12 transition-colors"
            >
              Today
            </button>
          )}
        </div>
        <button
          onClick={next}
          className={cn(
            'rounded-lg hover:bg-muted transition-colors text-muted-foreground hover:text-foreground',
            compact ? 'p-1' : 'p-2',
          )}
        >
          <FiChevronRight className={compact ? 'h-3.5 w-3.5' : 'h-4.5 w-4.5'} />
        </button>
      </div>

      {/* Day headers */}
      <div className="grid grid-cols-7 mb-2">
        {DAY_LABELS.map(d => (
          <div key={d} className={cn(
            'text-center font-semibold uppercase tracking-wider text-muted-foreground/60',
            compact ? 'text-[9px] py-1' : 'text-[10px] py-2'
          )}>
            {compact ? d[0] : d}
          </div>
        ))}
      </div>

      {/* Days grid */}
      <div className={cn('grid grid-cols-7', compact ? 'gap-0.5' : 'gap-1')}>
        {days.map((date, i) => {
          const isCurrentMonth = date.getMonth() === month;
          const isToday = isSameDay(date, today);
          const isSelected = selectedDate && isSameDay(date, selectedDate);
          const dayEvents = getEventsForDay(date);
          const uniqueColors = [...new Set(dayEvents.map(e => e.color))];
          const hasEvents = uniqueColors.length > 0;
          const isWeekend = date.getDay() === 0 || date.getDay() === 6;

          return (
            <button
              key={i}
              onClick={() => onSelectDate(date)}
              className={cn(
                'relative flex flex-col items-center justify-center transition-all duration-150 rounded-xl',
                compact ? 'h-8 text-[11px]' : 'h-12 text-[14px]',
                !isCurrentMonth && 'text-muted-foreground/25',
                isCurrentMonth && !isWeekend && 'text-foreground',
                isCurrentMonth && isWeekend && 'text-muted-foreground/70',
                isToday && !isSelected && 'bg-primary/10 text-primary font-bold ring-1 ring-primary/30',
                isSelected && 'bg-primary text-primary-foreground shadow-md shadow-primary/25 scale-105',
                !isSelected && isCurrentMonth && 'hover:bg-muted/80',
                !isSelected && !isCurrentMonth && 'hover:bg-muted/40',
              )}
            >
              <span className={cn(
                isSelected ? 'font-bold' : isToday ? 'font-bold' : hasEvents ? 'font-semibold' : 'font-medium',
              )}>
                {date.getDate()}
              </span>
              {uniqueColors.length > 0 && (
                <div className={cn('flex gap-0.5 absolute', compact ? 'bottom-0.5' : 'bottom-1.5')}>
                  {uniqueColors.slice(0, 3).map(color => (
                    <span
                      key={color}
                      className={cn(
                        'rounded-full',
                        compact ? 'h-1 w-1' : 'h-1.5 w-1.5',
                        isSelected ? 'bg-primary-foreground/70' : dotColors[color] || 'bg-muted-foreground',
                      )}
                    />
                  ))}
                </div>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
