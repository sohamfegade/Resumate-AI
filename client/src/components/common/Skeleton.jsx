export function SkeletonLine({ className = 'h-4 w-full' }) {
  return <div className={`animate-pulse rounded bg-slate-200/80 ${className}`} />;
}

export function DashboardSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading dashboard">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-4 rounded-xl border border-slate-200 bg-white p-6 space-y-4">
          <SkeletonLine className="h-5 w-40" />
          <SkeletonLine className="h-28 w-full rounded-xl" />
          <SkeletonLine className="h-10 w-full rounded-lg" />
        </div>
        <div className="lg:col-span-8 rounded-xl border border-slate-200 bg-white p-6 space-y-4">
          <SkeletonLine className="h-5 w-52" />
          <SkeletonLine className="h-52 w-full rounded-xl" />
        </div>
      </div>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-3">
          <SkeletonLine className="h-5 w-44" />
          <SkeletonLine className="h-16 w-full rounded-lg" />
          <SkeletonLine className="h-16 w-full rounded-lg" />
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-3">
          <SkeletonLine className="h-5 w-44" />
          <SkeletonLine className="h-16 w-full rounded-lg" />
          <SkeletonLine className="h-16 w-full rounded-lg" />
        </div>
      </div>
    </div>
  );
}
