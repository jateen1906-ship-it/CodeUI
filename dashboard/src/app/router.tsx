import React, { lazy, Suspense } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { AppShell } from './AppShell';
import { AuthGuard, RoleGuard, FreelancerRedirect, FullScreenSkeleton } from './guards';
import { ErrorBoundary } from './ErrorBoundary';
import { NotFound } from './NotFound';
import { useSession } from '../features/session/session';

import OwnerDashboard from '../features/dashboard/OwnerDashboard';
const PostProjectPage = lazy(() => import('../features/post-project/PostProjectPage'));
const ProjectMatchesPage = lazy(() => import('../features/matching/ProjectMatchesPage'));
const ReviewPage = lazy(() => import('../features/review/ReviewPage'));
const GithubCallbackPage = lazy(() => import('../features/matching/GithubCallbackPage'));
const AdminModerationPage = lazy(() => import('../features/admin/AdminModerationPage'));

/** `/` is the owner overview; admins have their own home at `/admin`. */
const HomeRoute: React.FC = () => {
  const { user } = useSession();
  if (user?.role === 'admin') return <Navigate to="/admin" replace />;
  return <OwnerDashboard />;
};

export const AppRoutes: React.FC = () => {
  return (
    <AuthGuard>
      <AppShell>
        <Suspense fallback={<FullScreenSkeleton />}>
          <Routes>
            <Route
              path="/"
              element={
                <ErrorBoundary fallbackTitle="Owner Dashboard Error">
                  <HomeRoute />
                </ErrorBoundary>
              }
            />
            <Route
              path="/owner"
              element={
                <ErrorBoundary fallbackTitle="Owner Dashboard Error">
                  <OwnerDashboard />
                </ErrorBoundary>
              }
            />
            <Route
              path="/owner/projects/new"
              element={
                <ErrorBoundary fallbackTitle="Post Project Error">
                  <PostProjectPage />
                </ErrorBoundary>
              }
            />
            <Route
              path="/owner/projects/:projectId"
              element={
                <ErrorBoundary fallbackTitle="Project Matches Error">
                  <ProjectMatchesPage />
                </ErrorBoundary>
              }
            />
            <Route
              path="/owner/projects/:projectId/review"
              element={
                <ErrorBoundary fallbackTitle="Review Submission Error">
                  <ReviewPage />
                </ErrorBoundary>
              }
            />
            <Route
              path="/github/connected"
              element={
                <ErrorBoundary fallbackTitle="GitHub Connection Error">
                  <GithubCallbackPage />
                </ErrorBoundary>
              }
            />
            {/* Admin Analytics: redirects to Admin Overview #analytics */}
            <Route
              path="/admin/analytics"
              element={<Navigate to="/admin#analytics" replace />}
            />
            {/* Admin Overview */}
            <Route
              path="/admin"
              element={
                <RoleGuard requiredRole="admin">
                  <ErrorBoundary fallbackTitle="Admin Moderation Error">
                    <AdminModerationPage />
                  </ErrorBoundary>
                </RoleGuard>
              }
            />
            {/* Freelancer route redirects to Freelancer Workspace on port 5177 */}
            <Route path="/freelancer" element={<FreelancerRedirect />} />
            <Route
              path="*"
              element={
                <ErrorBoundary fallbackTitle="Page Error">
                  <NotFound />
                </ErrorBoundary>
              }
            />
          </Routes>
        </Suspense>
      </AppShell>
    </AuthGuard>
  );
};

export default AppRoutes;
