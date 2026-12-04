import { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { logout, verifySession } from './features/auth/authSlice';
import {
  fetchMyApplications,
  fetchMyProfile,
  resetCandidateState,
  syncSavedJobsForUser,
} from './features/candidate/candidateSlice';
import {
  fetchMyCompany,
  fetchRecruiterApplications,
  resetRecruiterState,
} from './features/recruiter/recruiterSlice';
import {
  fetchAdminJobsOverview,
  fetchAllCompanies,
  resetAdminState,
} from './features/admin/adminSlice';
import { registerUnauthorizedHandler } from './services/api';
import { ToastProvider } from './context/ToastContext';
import ToastContainer from './components/ToastContainer';
import AppLayout from './components/AppLayout';
import ProtectedRoute from './components/ProtectedRoute';

import JobsPage from './pages/JobsPage';
import JobDetailPage from './pages/JobDetailPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import NotFoundPage from './pages/NotFoundPage';

import CandidateDashboardPage from './pages/candidate/CandidateDashboardPage';
import CandidateProfilePage from './pages/candidate/CandidateProfilePage';
import CandidateApplicationsPage from './pages/candidate/CandidateApplicationsPage';
import SavedJobsPage from './pages/candidate/SavedJobsPage';

import RecruiterDashboardPage from './pages/recruiter/RecruiterDashboardPage';
import RecruiterCompanyPage from './pages/recruiter/RecruiterCompanyPage';
import RecruiterJobsPage from './pages/recruiter/RecruiterJobsPage';
import RecruiterApplicationsPage from './pages/recruiter/RecruiterApplicationsPage';

import AdminDashboardPage from './pages/admin/AdminDashboardPage';
import AdminCompaniesPage from './pages/admin/AdminCompaniesPage';
import AdminJobsPage from './pages/admin/AdminJobsPage';

function AppRoutes() {
  const dispatch = useDispatch();
  const { token, user } = useSelector((state) => state.auth);

  useEffect(() => {
    registerUnauthorizedHandler(() => {
      dispatch(logout());
      dispatch(resetCandidateState());
      dispatch(resetRecruiterState());
      dispatch(resetAdminState());
    });
  }, [dispatch]);

  useEffect(() => {
    if (token) {
      dispatch(verifySession());
    }
  }, [dispatch, token]);

  useEffect(() => {
    dispatch(syncSavedJobsForUser(user?.id || null));
    if (!token || !user) return;

    if (user.role === 'candidate') {
      dispatch(fetchMyProfile());
      dispatch(fetchMyApplications());
    } else if (user.role === 'recruiter') {
      dispatch(fetchMyCompany());
      dispatch(fetchRecruiterApplications());
    } else if (user.role === 'admin') {
      dispatch(fetchAllCompanies());
      dispatch(fetchAdminJobsOverview());
    }
  }, [dispatch, token, user]);

  return (
    <Routes>
      <Route element={<AppLayout />}>
        {/* Public Routes */}
        <Route path="/" element={<JobsPage />} />
        <Route path="/jobs/:id" element={<JobDetailPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />

        {/* Candidate Protected Routes */}
        <Route element={<ProtectedRoute allowedRoles={['candidate']} />}>
          <Route path="/candidate" element={<Navigate to="/candidate/dashboard" replace />} />
          <Route path="/candidate/dashboard" element={<CandidateDashboardPage />} />
          <Route path="/candidate/profile" element={<CandidateProfilePage />} />
          <Route path="/candidate/applications" element={<CandidateApplicationsPage />} />
          <Route path="/candidate/saved" element={<SavedJobsPage />} />
        </Route>

        {/* Recruiter Protected Routes */}
        <Route element={<ProtectedRoute allowedRoles={['recruiter']} />}>
          <Route path="/recruiter" element={<Navigate to="/recruiter/dashboard" replace />} />
          <Route path="/recruiter/dashboard" element={<RecruiterDashboardPage />} />
          <Route path="/recruiter/company" element={<RecruiterCompanyPage />} />
          <Route path="/recruiter/jobs" element={<RecruiterJobsPage />} />
          <Route path="/recruiter/applications" element={<RecruiterApplicationsPage />} />
        </Route>

        {/* Admin Protected Routes */}
        <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
          <Route path="/admin" element={<Navigate to="/admin/dashboard" replace />} />
          <Route path="/admin/dashboard" element={<AdminDashboardPage />} />
          <Route path="/admin/companies" element={<AdminCompaniesPage />} />
          <Route path="/admin/jobs" element={<AdminJobsPage />} />
        </Route>

        {/* Fallback */}
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}

export default function App() {
  return (
    <ToastProvider>
      <BrowserRouter>
        <AppRoutes />
        <ToastContainer />
      </BrowserRouter>
    </ToastProvider>
  );
}
