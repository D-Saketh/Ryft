import { useEffect, useRef } from 'react';
import { driver, type DriveStep } from 'driver.js';
import { useTour } from '@/hooks/useTour';

export const TOUR_TRIGGER_EVENT = 'ryft:start-tour';

const adminSteps: DriveStep[] = [
  { element: '[data-tour="header-logo"]', popover: { title: 'Welcome to Ryft', description: 'Your AI-powered code review platform. Let us show you around!', side: 'bottom', align: 'start' } },
  { element: '[data-tour="header-notifications"]', popover: { title: 'Notifications', description: 'Stay updated with task submissions, reviews, and team activity.', side: 'bottom', align: 'end' } },
  { element: '[data-tour="header-profile"]', popover: { title: 'Your Profile', description: 'View your profile, settings, and sign out from here.', side: 'bottom', align: 'end' } },
  { element: '[data-tour="sidebar-dashboard"]', popover: { title: 'Dashboard', description: 'Your central hub with stats, submissions, and team overview.', side: 'right', align: 'start' } },
  { element: '[data-tour="sidebar-tasks"]', popover: { title: 'Tasks', description: 'Create, manage, and review all task submissions.', side: 'right', align: 'start' } },
  { element: '[data-tour="sidebar-employees"]', popover: { title: 'Employees', description: 'Manage your team members and their roles.', side: 'right', align: 'start' } },
  { element: '[data-tour="sidebar-analytics"]', popover: { title: 'Analytics', description: 'Deep dive into team performance and trends.', side: 'right', align: 'start' } },
  { element: '[data-tour="sidebar-leaderboard"]', popover: { title: 'Leaderboard', description: 'See top performers and team rankings.', side: 'right', align: 'start' } },
  { element: '[data-tour="dashboard-actions"]', popover: { title: 'Quick Actions', description: 'Create tasks and jump to pending reviews from here.', side: 'bottom', align: 'start' } },
  { element: '[data-tour="dashboard-stats"]', popover: { title: 'Team Stats', description: 'A quick snapshot of interns, submissions, and pending reviews.', side: 'bottom', align: 'start' } },
  { element: '[data-tour="dashboard-submissions"]', popover: { title: 'Recent Submissions', description: 'Browse the latest task submissions from your team.', side: 'top', align: 'start' } },
  { element: '[data-tour="dashboard-calendar"]', popover: { title: 'Calendar', description: 'Keep track of deadlines and upcoming events.', side: 'left', align: 'start' } },
  { element: '[data-tour="dashboard-performers"]', popover: { title: 'Top Performers', description: 'Recognize your highest-scoring team members.', side: 'left', align: 'start' } },
  { element: '[data-tour="sidebar-faq"]', popover: { title: 'Need Help?', description: 'Check the FAQ for answers to common questions. Enjoy Ryft!', side: 'right', align: 'start' } },
];

const employeeSteps: DriveStep[] = [
  { element: '[data-tour="header-logo"]', popover: { title: 'Welcome to Ryft', description: 'Your AI-powered code review platform. Let us show you around!', side: 'bottom', align: 'start' } },
  { element: '[data-tour="header-notifications"]', popover: { title: 'Notifications', description: 'Get notified about new tasks, reviews, and feedback.', side: 'bottom', align: 'end' } },
  { element: '[data-tour="header-profile"]', popover: { title: 'Your Profile', description: 'View your profile, settings, and sign out from here.', side: 'bottom', align: 'end' } },
  { element: '[data-tour="sidebar-dashboard"]', popover: { title: 'Dashboard', description: 'Your personal overview with stats and recent activity.', side: 'right', align: 'start' } },
  { element: '[data-tour="sidebar-submit"]', popover: { title: 'Submit Task', description: 'Upload your completed work for AI-powered code review.', side: 'right', align: 'start' } },
  { element: '[data-tour="sidebar-my-tasks"]', popover: { title: 'My Tasks', description: 'Track all your assigned tasks and submission history.', side: 'right', align: 'start' } },
  { element: '[data-tour="sidebar-feedback"]', popover: { title: 'Feedback', description: 'View review comments and mentor feedback on your work.', side: 'right', align: 'start' } },
  { element: '[data-tour="sidebar-leaderboard"]', popover: { title: 'Leaderboard', description: 'See how you rank against your peers.', side: 'right', align: 'start' } },
  { element: '[data-tour="dashboard-submit-btn"]', popover: { title: 'Submit Task', description: 'Click here to submit your work for review anytime.', side: 'bottom', align: 'start' } },
  { element: '[data-tour="dashboard-stats"]', popover: { title: 'Your Stats', description: 'Track your pending reviews, tasks, and average score.', side: 'bottom', align: 'start' } },
  { element: '[data-tour="dashboard-submissions"]', popover: { title: 'Recent Submissions', description: 'View your latest submissions and their review status.', side: 'top', align: 'start' } },
  { element: '[data-tour="dashboard-calendar"]', popover: { title: 'Calendar', description: 'Keep track of deadlines and upcoming events.', side: 'left', align: 'start' } },
  { element: '[data-tour="sidebar-faq"]', popover: { title: 'Need Help?', description: 'Check the FAQ for answers to common questions. Enjoy Ryft!', side: 'right', align: 'start' } },
];

interface HomeTourProps {
  role: 'admin' | 'employee';
}

export const HomeTour = ({ role }: HomeTourProps) => {
  const { shouldAutoStart, markTourCompleted } = useTour();
  const driverRef = useRef<ReturnType<typeof driver> | null>(null);

  const startTour = () => {
    const d = driver({
      showProgress: true,
      animate: true,
      overlayColor: 'black',
      stagePadding: 4,
      stageRadius: 8,
      steps: role === 'admin' ? adminSteps : employeeSteps,
      onDestroyed: () => {
        markTourCompleted();
      },
    });
    driverRef.current = d;
    d.drive();
  };

  useEffect(() => {
    if (shouldAutoStart()) {
      const timer = setTimeout(startTour, 600);
      return () => clearTimeout(timer);
    }
  }, []);

  useEffect(() => {
    const handler = () => startTour();
    window.addEventListener(TOUR_TRIGGER_EVENT, handler);
    return () => window.removeEventListener(TOUR_TRIGGER_EVENT, handler);
  }, []);

  return null;
};
