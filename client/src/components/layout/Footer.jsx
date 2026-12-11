import { Link } from 'react-router-dom';
import { scrollToSection } from '../../utils/gsapConfig';
import { BrandLogo } from './BrandLogo';

export function Footer() {
  const handleAnchorClick = (event, href) => {
    event.preventDefault();
    scrollToSection(href);
  };

  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-4">
          <div className="md:col-span-2 space-y-3">
            <BrandLogo />
            <p className="max-w-sm text-sm text-slate-600 leading-relaxed">
              Build Better Resumes. Unlock Better Opportunities. Structured resume diagnostics,
              role-specific matching, and clean document workflows for modern candidates.
            </p>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Platform
            </h3>
            <ul className="mt-3 space-y-2.5 text-sm text-slate-600">
              <li>
                <a
                  href="#features"
                  onClick={(e) => handleAnchorClick(e, '#features')}
                  className="hover:text-navy-900 transition-colors"
                >
                  Features
                </a>
              </li>
              <li>
                <a
                  href="#how-it-works"
                  onClick={(e) => handleAnchorClick(e, '#how-it-works')}
                  className="hover:text-navy-900 transition-colors"
                >
                  How It Works
                </a>
              </li>
              <li>
                <a
                  href="#benefits"
                  onClick={(e) => handleAnchorClick(e, '#benefits')}
                  className="hover:text-navy-900 transition-colors"
                >
                  Students &amp; Professionals
                </a>
              </li>
              <li>
                <a
                  href="#faq"
                  onClick={(e) => handleAnchorClick(e, '#faq')}
                  className="hover:text-navy-900 transition-colors"
                >
                  FAQ
                </a>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Account
            </h3>
            <ul className="mt-3 space-y-2.5 text-sm text-slate-600">
              <li>
                <Link to="/register" className="hover:text-navy-900 transition-colors">
                  Create Account
                </Link>
              </li>
              <li>
                <Link to="/login" className="hover:text-navy-900 transition-colors">
                  Sign In
                </Link>
              </li>
              <li>
                <Link to="/dashboard" className="hover:text-navy-900 transition-colors">
                  Workspace Dashboard
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 border-t border-slate-200 pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <p>&copy; {new Date().getFullYear()} ResuMate AI. All rights reserved.</p>
          <p>Precision career tooling built for real-world hiring pipelines.</p>
        </div>
      </div>
    </footer>
  );
}
