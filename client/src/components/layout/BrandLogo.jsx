import { FileCheck2 } from 'lucide-react';
import { Link } from 'react-router-dom';

export function BrandLogo({ to = '/', size = 'md' }) {
  const iconBox = size === 'sm' ? 'h-8 w-8 rounded-lg' : 'h-9 w-9 rounded-lg';
  const iconSize = size === 'sm' ? 'h-4 w-4' : 'h-5 w-5';
  const textSize = size === 'sm' ? 'text-base' : 'text-lg';

  return (
    <Link to={to} className="inline-flex items-center gap-2.5 group focus:outline-none">
      <div
        className={`${iconBox} bg-navy-900 text-white flex items-center justify-center shadow-xs transition-colors group-hover:bg-navy-800`}
      >
        <FileCheck2 className={iconSize} aria-hidden="true" />
      </div>
      <div className="flex items-baseline gap-1">
        <span className={`${textSize} font-bold tracking-tight text-slate-900`}>ResuMate</span>
        <span className="text-xs font-semibold uppercase tracking-wider text-blue-700">AI</span>
      </div>
    </Link>
  );
}

