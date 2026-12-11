import { useEffect, useState } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AppLoader } from './components/common/AppLoader';
import { ProtectedRoute, PublicOnlyRoute } from './components/common/ProtectedRoute';
import { AppShell } from './components/layout/AppShell';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { DashboardPage } from './pages/DashboardPage';
import { JobMatcherPage } from './pages/JobMatcherPage';
import { LandingPage } from './pages/LandingPage';
import { LoginPage } from './pages/LoginPage';
import { MyResumesPage } from './pages/MyResumesPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { ProfileSettingsPage } from './pages/ProfileSettingsPage';
import { RegisterPage } from './pages/RegisterPage';
import { ResumeAnalysisPage } from './pages/ResumeAnalysisPage';
import { ResumeBuilderPage } from './pages/ResumeBuilderPage';
import { ResumeImproverPage } from './pages/ResumeImproverPage';
import { ResumeUploadPage } from './pages/ResumeUploadPage';

function AppRoutes() {
  const { isInitializing } = useAuth();
  const [minDelayDone, setMinDelayDone] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setMinDelayDone(true);
    }, 750);
    return () => clearTimeout(timer);
  }, []);

  if (!minDelayDone || isInitializing) {
    return <AppLoader message="Preparing ResuMate AI..." />;
  }

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<LandingPage />} />

        <Route element={<PublicOnlyRoute />}>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
        </Route>

        <Route element={<ProtectedRoute />}>
          <Route path="/dashboard" element={<AppShell />}>
            <Route index element={<DashboardPage />} />
            <Route path="upload" element={<ResumeUploadPage />} />
            <Route path="analysis" element={<ResumeAnalysisPage />} />
            <Route path="analysis/:id" element={<ResumeAnalysisPage />} />
            <Route path="job-matcher" element={<JobMatcherPage />} />
            <Route path="improve" element={<ResumeImproverPage />} />
            <Route path="builder" element={<ResumeBuilderPage />} />
            <Route path="resumes" element={<MyResumesPage />} />
            <Route path="settings" element={<ProfileSettingsPage />} />
          </Route>
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </BrowserRouter>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <ToastProvider>
        <AppRoutes />
      </ToastProvider>
    </AuthProvider>
  );
}
