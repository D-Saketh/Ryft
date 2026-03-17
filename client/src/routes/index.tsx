import { createBrowserRouter, Navigate } from 'react-router-dom';
import { ProtectedRoute } from './ProtectedRoute';
import { AdminLayout } from '../layouts/AdminLayout';
import { EmployeeLayout } from '../layouts/EmployeeLayout';
import LoginPage from '../pages/LoginPage';
import OAuthCallback from '../pages/OAuthCallback';
import TeamSetup from '../pages/TeamSetup';
import AdminDashboard from '../pages/admin/AdminDashboard';
import AdminTaskList from '../pages/admin/AdminTaskList';
import AdminTaskReview from '../pages/admin/AdminTaskReview';
import AdminEmployeeList from '../pages/admin/AdminEmployeeList';
import AdminEmployeeDetail from '../pages/admin/AdminEmployeeDetail';
import AdminTeamView from '../pages/admin/AdminTeamView';
import AdminProfile from '../pages/admin/AdminProfile';
import AdminSubmissionDetail from '../pages/admin/AdminSubmissionDetail';
import TechStackMembers from '../pages/admin/TechStackMembers';
import AdminPendingReviews from '../pages/admin/AdminPendingReviews';
import AdminAnalytics from '../pages/admin/AdminAnalytics';
import AdminLeaderboard from '../pages/admin/AdminLeaderboard';
import AdminCalendar from '../pages/admin/AdminCalendar';
import AdminFAQ from '../pages/admin/AdminFAQ';
import EmployeeDashboard from '../pages/employee/EmployeeDashboard';
import EmployeeSubmitTask from '../pages/employee/EmployeeSubmitTask';
import EmployeeTaskHistory from '../pages/employee/EmployeeTaskHistory';
import EmployeeTaskDetail from '../pages/employee/EmployeeTaskDetail';
import EmployeeFeedback from '../pages/employee/EmployeeFeedback';
import EmployeeProfile from '../pages/employee/EmployeeProfile';
import EmployeeLeaderboard from '../pages/employee/EmployeeLeaderboard';
import EmployeeCalendar from '../pages/employee/EmployeeCalendar';
import EmployeeFAQ from '../pages/employee/EmployeeFAQ';

export const router = createBrowserRouter([
  {
    path: '/',
    element: <Navigate to="/login" replace />,
  },
  {
    path: '/login',
    element: <LoginPage />,
  },
  {
    path: '/auth/callback',
    element: <OAuthCallback />,
  },
  {
    path: '/team-setup',
    element: <TeamSetup />,
  },
  {
    path: '/admin',
    element: (
      <ProtectedRoute allowedRole="admin">
        <AdminLayout />
      </ProtectedRoute>
    ),
    children: [
      { index: true, element: <Navigate to="/admin/dashboard" replace /> },
      { path: 'dashboard', element: <AdminDashboard /> },
      { path: 'tasks', element: <AdminTaskList /> },
      { path: 'tasks/:taskId', element: <AdminTaskReview /> },
      { path: 'tasks/:taskId/submissions/:submissionId', element: <AdminSubmissionDetail /> },
      { path: 'pending-reviews', element: <AdminPendingReviews /> },
      { path: 'employees', element: <AdminEmployeeList /> },
      { path: 'employees/:empId', element: <AdminEmployeeDetail /> },
      { path: 'teams', element: <AdminTeamView /> },
      { path: 'tech-stack-members', element: <TechStackMembers /> },
      { path: 'analytics', element: <AdminAnalytics /> },
      { path: 'leaderboard', element: <AdminLeaderboard /> },
      { path: 'calendar', element: <AdminCalendar /> },
      { path: 'faq', element: <AdminFAQ /> },
      { path: 'profile', element: <AdminProfile /> },
    ],
  },
  {
    path: '/employee',
    element: (
      <ProtectedRoute allowedRole="employee">
        <EmployeeLayout />
      </ProtectedRoute>
    ),
    children: [
      { index: true, element: <Navigate to="/employee/dashboard" replace /> },
      { path: 'dashboard', element: <EmployeeDashboard /> },
      { path: 'submit', element: <EmployeeSubmitTask /> },
      { path: 'tasks', element: <EmployeeTaskHistory /> },
      { path: 'tasks/:taskId', element: <EmployeeTaskDetail /> },
      { path: 'feedback', element: <EmployeeFeedback /> },
      { path: 'leaderboard', element: <EmployeeLeaderboard /> },
      { path: 'calendar', element: <EmployeeCalendar /> },
      { path: 'faq', element: <EmployeeFAQ /> },
      { path: 'profile', element: <EmployeeProfile /> },
    ],
  },
]);
