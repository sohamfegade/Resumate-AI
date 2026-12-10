import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { ProtectedRoute, PublicOnlyRoute } from './components/common/ProtectedRoute';
import { AppShell } from './components/layout/AppShell';
import { AuthProvider } from './context/AuthContext';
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

export default function App() {
  return (
    <AuthProvider>
      <ToastProvider>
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
      </ToastProvider>
    </AuthProvider>
  );
}
