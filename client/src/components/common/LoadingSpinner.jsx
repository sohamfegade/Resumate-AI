import { Loader2 } from 'lucide-react';

export function LoadingSpinner({ fullScreen = false, label = 'Loading workspace...' }) {
  if (fullScreen) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center gap-3 px-4">
        <Loader2 className="h-7 w-7 animate-spin text-navy-900" aria-hidden="true" />
        <p className="text-sm font-medium text-slate-600">{label}</p>
      </div>
    );
  }

  return (
    <div className="flex items-center justify-center gap-2 py-8 text-slate-500">
      <Loader2 className="h-5 w-5 animate-spin text-navy-900" aria-hidden="true" />
      <span className="text-sm font-medium">{label}</span>
    </div>
  );
}

