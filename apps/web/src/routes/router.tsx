import { Suspense, lazy, type ReactElement } from 'react'
import { Navigate, createBrowserRouter } from 'react-router-dom'
import PageLoader from '@/components/layout/PageLoader'
import AppLayout from '@/components/layout/AppLayout'
import ProtectedRoute from '@/components/auth/ProtectedRoute'
import AuthLayout from '@/routes/auth/AuthLayout'
import LoginPage from '@/routes/auth/LoginPage'
import RegisterPage from '@/routes/auth/RegisterPage'
import DashboardRedirect from '@/routes/DashboardRedirect'

const StudentModule = lazy(() => import('./student/StudentModule'))
const ProfessorModule = lazy(() => import('./professor/ProfessorModule'))
const ProfessorSessionDetail = lazy(() => import('./professor/ProfessorSessionDetail'))
const ProfessorProfilePage = lazy(() => import('./professor/ProfessorProfilePage'))
const AdminModule = lazy(() => import('./admin/AdminModule'))
const StudentProfilePage = lazy(() => import('./student/StudentProfilePage'))

const withSuspense = (node: ReactElement) => <Suspense fallback={<PageLoader />}>{node}</Suspense>

export const appRouter = createBrowserRouter([
  {
    path: '/auth',
    element: <AuthLayout />,
    children: [
      { path: 'login', element: <LoginPage /> },
      { path: 'register', element: <RegisterPage /> },
    ],
  },
  {
    path: '/',
    element: (
      <ProtectedRoute>
        <AppLayout />
      </ProtectedRoute>
    ),
    children: [
      { index: true, element: <DashboardRedirect /> },
      {
        path: 'student',
        element: withSuspense(
          <ProtectedRoute allowedRoles={['student']} redirectTo="/">
            <StudentModule />
          </ProtectedRoute>
        ),
      },
      {
        path: 'student/profile',
        element: withSuspense(
          <ProtectedRoute allowedRoles={['student']} redirectTo="/">
            <StudentProfilePage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'professor',
        element: withSuspense(
          <ProtectedRoute allowedRoles={['professor']} redirectTo="/">
            <ProfessorModule />
          </ProtectedRoute>
        ),
      },
      {
        path: 'professor/profile',
        element: withSuspense(
          <ProtectedRoute allowedRoles={['professor']} redirectTo="/">
            <ProfessorProfilePage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'professor/session/:sessionId',
        element: withSuspense(
          <ProtectedRoute allowedRoles={['professor']} redirectTo="/">
            <ProfessorSessionDetail />
          </ProtectedRoute>
        ),
      },
      {
        path: 'admin',
        element: withSuspense(
          <ProtectedRoute allowedRoles={[ 'admin' ]} redirectTo="/">
            <AdminModule />
          </ProtectedRoute>
        ),
      },
    ],
  },
  { path: '*', element: <Navigate to="/" replace /> },
])
