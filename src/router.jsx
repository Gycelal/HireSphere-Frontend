import { createBrowserRouter, Navigate } from 'react-router-dom'

import App from './App'

// Layouts
import AuthLayout from './layouts/AuthLayout'
import HomeLayout from './layouts/HomeLayout'
import DashboardLayout from './layouts/DashboardLayout'
import ApplicationLayout from './layouts/ApplicationLayout'

// Route guards
import ProtectedRoutes from './routes/ProtectedRoutes'
import PublicRoutes from './routes/PublicRoutes'

// Auth pages
import LoginPage from './pages/auth/LoginPage'
import RegisterPage from './pages/auth/RegisterPage'
import OtpVerificationPage from './pages/auth/OtpVerificationPage'
import VerifyEmailPage from './pages/auth/VerifyEmailPage'
import ResetPasswordPage from './pages/auth/ResetPasswordPage'
import AdminLoginPage from './pages/auth/AdminLoginPage'

// Common pages
import LandingPageBody from './pages/LandingPage'
import RoleSelectionPage from './pages/common/RoleSelectionPage'
import FindJobs from './pages/candidate/FindJobs'

// Candidate pages
import HomeJobDetailsPage from './pages/candidate/HomeJobDetailsPage'
import CandidateDashboard from './pages/candidate/CandidateDashboard'
import CandidateProfile from './pages/candidate/CandidateProfile'
import ApplicationsJobDetailsPage from './pages/candidate/ApplicationsJobDetailsPage'
import ResumeSelectionPage from './pages/candidate/ResumeSelectionPage'
import AIAnalysisPage from './pages/candidate/AIAnalysisPage'
import CoverLetterPage from './pages/candidate/CoverLetterPage'
import ReviewApplicationPage from './pages/candidate/ReviewApplicationPage'
import CandidateRecruiterProfilePage from './pages/candidate/CandidateRecruiterProfilePage'

// Recruiter pages
import RecruiterDashboard from './pages/recruiter/RecruiterDashboard'
import RecruiterProfile from './pages/recruiter/RecruiterProfile'
import MyJobPosts from './pages/recruiter/MyJobPosts'
import RecruiterJobDetailsPage from './pages/recruiter/RecruiterJobDetailsPage'
import PostJobPage from './pages/recruiter/PostJobPage'
import EditJobPage from './pages/recruiter/EditJobPage'

// Admin pages
import AdminDashboard from './pages/admin/AdminDashboard'
import AdminRecruiterApprovalsPage from './pages/admin/AdminRecruiterApprovals'
import AdminUserProfilePage from './pages/admin/AdminUserProfilePage'
import UserManagementPage from './pages/admin/UserManagementPage'

const router = createBrowserRouter([
  {
    element: <App />,
    children: [

      // Public routes (redirect to dashboard if already logged in)
      {
        element: <PublicRoutes />,
        children: [
          {
            element: <HomeLayout />,
            children: [
              { path: '/',         element: <LandingPageBody /> },
              { path: 'find-jobs', element: <FindJobs /> },
            ],
          },
          {
            element: <AuthLayout />,
            children: [
              { path: 'login',                   element: <LoginPage /> },
              { path: 'register',                element: <RegisterPage /> },
              { path: 'verify-otp',              element: <OtpVerificationPage /> },
              { path: 'verify-email',            element: <VerifyEmailPage /> },
              { path: 'reset-password/:token',   element: <ResetPasswordPage /> },
              { path: 'admin-login',             element: <AdminLoginPage /> },
            ],
          },
        ],
      },

      // Role selection (any authenticated user)
      {
        element: <ProtectedRoutes />,
        children: [
          { path: 'select-role', element: <RoleSelectionPage /> },
        ],
      },

      // Candidate routes
      {
        element: <ProtectedRoutes allowedRole="candidate" />,
        children: [
          {
            path: 'candidate',
            children: [
              // Home-layout pages
              {
                element: <HomeLayout />,
                children: [
                  { path: 'find-jobs',           element: <FindJobs /> },
                  { path: 'jobs/:jobId',         element: <HomeJobDetailsPage /> },

                  // Multi-step application flow 
                  {
                    path: 'jobs/:jobId/apply',
                    element: <ApplicationLayout />,
                    children: [
                      { index: true,              element: <ResumeSelectionPage /> },
                      { path: 'ai-analysis',      element: <AIAnalysisPage /> },
                      { path: 'cover-letter',     element: <CoverLetterPage /> },
                      { path: 'review',           element: <ReviewApplicationPage /> },
                    ],
                  },

                  { path: 'recruiter/:id',           element: <CandidateRecruiterProfilePage /> },
                  { path: 'recruiter/profile/:id',   element: <CandidateRecruiterProfilePage /> },
                ],
              },

              // Dashboard-layout pages
              {
                element: <DashboardLayout />,
                children: [
                  { path: 'overview', element: <CandidateDashboard /> },
                  { path: 'profile',  element: <CandidateProfile /> },
                  { path: 'jobs/:id', element: <ApplicationsJobDetailsPage /> },
                ],
              },
            ],
          },
        ],
      },

      // Recruiter routes
      {
        element: <ProtectedRoutes allowedRole="recruiter" />,
        children: [
          {
            path: 'recruiter',
            children: [
              {
                element: <DashboardLayout />,
                children: [
                  { path: 'overview',       element: <RecruiterDashboard /> },
                  { path: 'profile',        element: <RecruiterProfile /> },
                  { path: 'my-job-posts',   element: <MyJobPosts /> },
                  { path: 'jobs/:id',       element: <RecruiterJobDetailsPage /> },
                  { path: 'post-job',       element: <PostJobPage /> },
                  { path: 'edit-job/:id',   element: <EditJobPage /> },
                ],
              },
            ],
          },
        ],
      },

      // Admin routes
      {
        element: <ProtectedRoutes allowedRole="admin" />,
        children: [
          {
            path: 'admin',
            element: <DashboardLayout />,
            children: [
              { path: 'dashboard',                element: <AdminDashboard /> },
              { path: 'recruiter-approvals',      element: <AdminRecruiterApprovalsPage /> },
              { path: 'recruiter-approvals/:id',  element: <AdminUserProfilePage /> },
              { path: 'users',                    element: <UserManagementPage /> },
              { path: 'users/:role/:id',          element: <AdminUserProfilePage /> },
            ],
          },
        ],
      },

      // Catch-all
      { path: '*', element: <Navigate to="/" replace /> },
    ],
  },
])

export default router
