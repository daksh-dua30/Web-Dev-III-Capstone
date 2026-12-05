import { BrowserRouter, Navigate, Outlet, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { WorkspaceProvider } from './context/WorkspaceContext';
import { ToastProvider } from './context/ToastContext';
import { ToastContainer } from './components/ui/ToastContainer';
import { LoadingState } from './components/ui/LoadingState';
import { SidebarLayout } from './components/layout/SidebarLayout';

import { LandingPage } from './pages/LandingPage';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { ForgotPasswordPage } from './pages/ForgotPasswordPage';
import { ResetPasswordPage } from './pages/ResetPasswordPage';
import { WorkspaceSetupPage } from './pages/WorkspaceSetupPage';
import { DashboardPage } from './pages/DashboardPage';
import { ProjectsPage } from './pages/ProjectsPage';
import { ProjectOverviewPage } from './pages/ProjectOverviewPage';
import { KanbanBoardPage } from './pages/KanbanBoardPage';
import { TasksListPage } from './pages/TasksListPage';
import { TaskDetailPage } from './pages/TaskDetailPage';
import { CalendarMilestonesPage } from './pages/CalendarMilestonesPage';
import { TeamPage } from './pages/TeamPage';
import { ActivityPage } from './pages/ActivityPage';
import { NotificationsPage } from './pages/NotificationsPage';
import { ProfileSettingsPage } from './pages/ProfileSettingsPage';
import { WorkspaceAdminPage } from './pages/WorkspaceAdminPage';
import { NotFoundPage } from './pages/NotFoundPage';

function RequireAuth({ requireWorkspace = false }) {
  const { isAuthenticated, workspaces, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <LoadingState label="Checking session..." />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (requireWorkspace && workspaces.length === 0) {
    return <Navigate to="/workspaces/setup" replace />;
  }

  return <Outlet />;
}

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <WorkspaceProvider>
            <Routes>
              {/* Public Routes */}
              <Route path="/" element={<LandingPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route path="/forgot-password" element={<ForgotPasswordPage />} />
              <Route path="/reset-password" element={<ResetPasswordPage />} />

              {/* Authenticated Workspace Setup */}
              <Route element={<RequireAuth />}>
                <Route path="/workspaces/setup" element={<WorkspaceSetupPage />} />
              </Route>

              {/* Protected Workspace App Routes */}
              <Route element={<RequireAuth requireWorkspace />}>
                <Route path="/app" element={<SidebarLayout />}>
                  <Route index element={<Navigate to="/app/dashboard" replace />} />
                  <Route path="dashboard" element={<DashboardPage />} />
                  <Route path="projects" element={<ProjectsPage />} />
                  <Route path="projects/:projectId" element={<ProjectOverviewPage />} />
                  <Route path="projects/:projectId/board" element={<KanbanBoardPage />} />
                  <Route path="tasks" element={<TasksListPage />} />
                  <Route path="tasks/:taskId" element={<TaskDetailPage />} />
                  <Route path="calendar" element={<CalendarMilestonesPage />} />
                  <Route path="team" element={<TeamPage />} />
                  <Route path="activity" element={<ActivityPage />} />
                  <Route path="notifications" element={<NotificationsPage />} />
                  <Route path="settings/profile" element={<ProfileSettingsPage />} />
                  <Route path="settings/workspace" element={<WorkspaceAdminPage />} />
                </Route>
              </Route>

              <Route path="*" element={<NotFoundPage />} />
            </Routes>
            <ToastContainer />
          </WorkspaceProvider>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}
