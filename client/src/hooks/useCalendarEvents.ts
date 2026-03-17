import { useMemo } from 'react';
import { CalendarEvent } from '@/types';
import { useTaskStore } from '@/store/taskStore';

function toDate(value: any): Date {
  if (!value) return new Date(NaN);
  if (value._seconds != null) return new Date(value._seconds * 1000);
  if (value.seconds != null) return new Date(value.seconds * 1000);
  return new Date(value);
}

export function useCalendarEvents(): CalendarEvent[] {
  const { tasks } = useTaskStore();

  return useMemo(() => {
    const events: CalendarEvent[] = [];

    for (const task of tasks) {
      // Only show one event per task — deadline takes priority, then submission
      if (task.deadline) {
        const d = toDate(task.deadline);
        if (!isNaN(d.getTime())) {
          events.push({
            id: `deadline-${task.id}`,
            title: task.title,
            date: d,
            type: 'deadline',
            taskId: task.id,
            color: 'red',
          });
          continue;
        }
      }

      const subDate = task.latestSubmittedAt || task.submittedAt;
      if (subDate) {
        const d = toDate(subDate);
        if (!isNaN(d.getTime())) {
          events.push({
            id: `submission-${task.id}`,
            title: task.title,
            date: d,
            type: 'submission',
            taskId: task.id,
            color: 'blue',
          });
        }
      }
    }

    events.sort((a, b) => a.date.getTime() - b.date.getTime());
    return events;
  }, [tasks]);
}
