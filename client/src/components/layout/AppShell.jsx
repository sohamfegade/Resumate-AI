import {
  Briefcase,
  FileSpreadsheet,
  FileText,
  FolderOpen,
  LayoutDashboard,
  LogOut,
  Menu,
  SearchCheck,
  Settings,
  UploadCloud,
  Wand2,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { BrandLogo } from './BrandLogo';

const NAVIGATION_ITEMS = [
  { label: 'Dashboard', to: '/dashboard', icon: LayoutDashboard, end: true },
  { label: 'Resume Upload', to: '/dashboard/upload', icon: UploadCloud },
  { label: 'Resume Analysis', to: '/dashboard/analysis', icon: SearchCheck },
  { label: 'Job Matcher', to: '/dashboard/job-matcher', icon: Briefcase },
  { label: 'AI Improver', to: '/dashboard/improve', icon: Wand2 },
  { label: 'Resume Builder', to: '/dashboard/builder', icon: FileSpreadsheet },
  { label: 'My Resumes', to: '/dashboard/resumes', icon: FolderOpen },
  { label: 'Profile Settings', to: '/dashboard/settings', icon: Settings },
];

const ROUTE_TITLES = {
  '/dashboard': 'Dashboard',
  '/dashboard/upload': 'Resume Upload',
  '/dashboard/analysis': 'Resume Analysis',
  '/dashboard/job-matcher': 'Job Matcher',
  '/dashboard/improve': 'AI Resume Improvement',
  '/dashboard/builder': 'Resume Builder',
  '/dashboard/resumes': 'My Resumes',
  '/dashboard/settings': 'Profile Settings',
};

function getInitials(name = '') {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('') || 'RM';
}

export function AppShell() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const pageTitle = location.pathname.startsWith('/dashboard/analysis/')
    ? 'Resume Analysis'
    : ROUTE_TITLES[location.pathname] || 'Workspace';

  const handleLogout = async () => {
    setIsLoggingOut(true);
    await logout();
    navigate('/login', { replace: true });
  };

  const sidebarContent = (
    <div className="flex h-full flex-col bg-white border-r border-slate-200">
      <div className="flex h-16 items-center justify-between px-5 border-b border-slate-200/80">
        <BrandLogo to="/dashboard" size="sm" />
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          className="lg:hidden rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
          aria-label="Close sidebar"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-5 space-y-1" aria-label="Workspace navigation">
        {NAVIGATION_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors duration-150 ${
                  isActive
                    ? 'bg-blue-50 text-navy-900 border border-blue-100'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900 border border-transparent'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <Icon
                    className={`h-4 w-4 shrink-0 ${
                      isActive ? 'text-blue-700' : 'text-slate-400'
                    }`}
                    aria-hidden="true"
                  />
                  <span>{item.label}</span>
                </>
              )}
            </NavLink>
          );
        })}
      </nav>

      <div className="border-t border-slate-200 p-4 space-y-3">
        <div className="rounded-lg bg-slate-50 border border-slate-200/80 p-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-800">
            <FileText className="h-3.5 w-3.5 text-blue-700" aria-hidden="true" />
            <span>Career Intelligence</span>
          </div>
          <p className="mt-1 text-xs text-slate-500 leading-relaxed">
            ATS diagnostics, job matching, skill gap analysis, and AI resume improvements active.
          </p>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          disabled={isLoggingOut}
          className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-slate-600 hover:bg-red-50 hover:text-red-700 transition-colors"
        >
          <LogOut className="h-4 w-4" aria-hidden="true" />
          <span>{isLoggingOut ? 'Signing out...' : 'Sign Out'}</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Desktop sidebar */}
      <aside className="hidden lg:block lg:w-64 lg:shrink-0 lg:sticky lg:top-0 lg:h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile sidebar drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/30 backdrop-blur-[1px]"
            onClick={() => setSidebarOpen(false)}
            aria-hidden="true"
          />
          <div className="relative z-10 w-72 max-w-[85vw] h-full">{sidebarContent}</div>
        </div>
      )}

      {/* Main workspace column */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 h-16 bg-white/95 backdrop-blur-sm border-b border-slate-200/80 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden rounded-lg p-2 text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              aria-label="Open navigation sidebar"
            >
              <Menu className="h-5 w-5" />
            </button>
            <h1 className="text-base sm:text-lg font-semibold text-slate-900 truncate">
              {pageTitle}
            </h1>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden sm:flex flex-col items-end">
              <span className="text-sm font-medium text-slate-900 leading-tight">{user?.name}</span>
              <span className="text-xs text-slate-500 leading-tight">{user?.email}</span>
            </div>
            <div
              className="flex h-9 w-9 items-center justify-center rounded-full bg-navy-900 text-xs font-semibold text-white"
              title={user?.name}
            >
              {getInitials(user?.name)}
            </div>
          </div>
        </header>

        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

