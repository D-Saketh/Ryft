import { useState, useEffect, useMemo } from 'react';
import { FiCalendar, FiGrid } from 'react-icons/fi';
import { cn } from '@/lib/utils';
import { PageHeader } from '@/components/common/PageHeader';
import { Card } from '@/components/ui/card';
import { CalendarGrid } from '@/components/calendar/CalendarGrid';
import { CalendarEventList } from '@/components/calendar/CalendarEventList';
import { CalendarWeekView } from '@/components/calendar/CalendarWeekView';
import { useCalendarEvents } from '@/hooks/useCalendarEvents';
import { useTaskStore } from '@/store/taskStore';
import { isSameDay } from '@/utils/formatDate';

type ViewMode = 'week' | 'month';

const CalendarSkeleton = () => (
  <div className="space-y-6">
    <div className="flex items-start justify-between gap-4">
      <div>
        <div className="h-7 w-32 bg-muted-foreground/15 rounded animate-pulse" />
        <div className="h-4 w-64 bg-muted-foreground/10 rounded mt-2 animate-pulse" />
      </div>
      <div className="flex items-center gap-2">
        <div className="h-8 w-20 bg-muted-foreground/10 rounded-lg animate-pulse" />
        <div className="h-8 w-20 bg-muted-foreground/10 rounded-lg animate-pulse" />
      </div>
    </div>
    <Card className="p-5">
      <div className="flex items-center justify-between mb-6">
        <div className="h-6 w-40 bg-muted-foreground/15 rounded animate-pulse" />
        <div className="flex gap-2">
          <div className="h-8 w-8 bg-muted-foreground/10 rounded-lg animate-pulse" />
          <div className="h-8 w-8 bg-muted-foreground/10 rounded-lg animate-pulse" />
        </div>
      </div>
      <div className="grid grid-cols-7 gap-3">
        {Array.from({ length: 7 }).map((_, i) => (
          <div key={i} className="min-h-[260px]">
            <div className="text-center pb-3 mb-3">
              <div className="h-3 w-8 bg-muted-foreground/10 rounded mx-auto animate-pulse" />
              <div className="h-9 w-9 bg-muted-foreground/15 rounded-full mx-auto mt-1 animate-pulse" />
            </div>
            <div className="space-y-2">
              {i % 3 === 0 && <div className="h-16 bg-muted-foreground/10 rounded-xl animate-pulse" />}
              {i % 4 === 1 && <div className="h-16 bg-muted-foreground/10 rounded-xl animate-pulse" />}
            </div>
          </div>
        ))}
      </div>
    </Card>
  </div>
);

const AdminCalendar = () => {
  const { fetchTasks, isLoading } = useTaskStore();
  const events = useCalendarEvents();
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [view, setView] = useState<ViewMode>('week');
  const [weekStart, setWeekStart] = useState<Date>(new Date());

  useEffect(() => { fetchTasks(); }, []);

  if (isLoading && events.length === 0) return <CalendarSkeleton />;

  const dayEvents = events.filter(e => isSameDay(e.date, selectedDate));

  const stats = useMemo(() => {
    const deadlines = events.filter(e => e.type === 'deadline').length;
    const submissions = events.filter(e => e.type === 'submission').length;
    return { deadlines, submissions };
  }, [events]);

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4">
        <PageHeader
          title="Calendar"
          description="Task deadlines, submissions, and activity timeline"
        />
        <div className="flex items-center gap-2 shrink-0">
          {/* Legend */}
          <div className="hidden md:flex items-center gap-4 mr-4 text-[12px]">
            <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-red-400" /> {stats.deadlines} Deadlines</span>
            <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-blue-400" /> {stats.submissions} Submissions</span>
          </div>
          {/* View Toggle */}
          <div className="flex rounded-lg border p-0.5 bg-muted/30">
            <button
              onClick={() => setView('week')}
              className={cn(
                'px-3 py-1.5 text-[12px] font-medium rounded-md transition-all',
                view === 'week' ? 'bg-background shadow-sm text-foreground' : 'text-muted-foreground hover:text-foreground',
              )}
            >
              Week
            </button>
            <button
              onClick={() => setView('month')}
              className={cn(
                'px-3 py-1.5 text-[12px] font-medium rounded-md transition-all',
                view === 'month' ? 'bg-background shadow-sm text-foreground' : 'text-muted-foreground hover:text-foreground',
              )}
            >
              Month
            </button>
          </div>
        </div>
      </div>

      {view === 'week' ? (
        <Card className="p-5">
          <CalendarWeekView
            events={events}
            weekStart={weekStart}
            onChangeWeek={setWeekStart}
            basePath="/admin/tasks"
          />
        </Card>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_380px] gap-6">
          <Card className="p-6">
            <CalendarGrid
              events={events}
              selectedDate={selectedDate}
              onSelectDate={setSelectedDate}
            />
          </Card>

          <Card className="h-fit">
            <div className="px-5 py-4 border-b">
              <div className="flex items-center gap-2 mb-1">
                <FiCalendar className="h-4 w-4 text-primary" />
                <h3 className="text-[15px] font-semibold">
                  {isSameDay(selectedDate, new Date()) ? 'Today' : selectedDate.toLocaleDateString('en-US', { weekday: 'long' })}
                </h3>
              </div>
              <p className="text-[13px] text-muted-foreground">
                {selectedDate.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}
              </p>
            </div>
            <div className="p-4">
              <CalendarEventList events={dayEvents} basePath="/admin/tasks" />
            </div>
          </Card>
        </div>
      )}
    </div>
  );
};

export default AdminCalendar;
