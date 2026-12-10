import { Badge } from './Badge';

export function EmptyState({
  icon: Icon,
  title,
  description,
  badgeText,
  action,
  compact = false,
}) {
  return (
    <div
      className={`flex flex-col items-center justify-center text-center rounded-xl border border-dashed border-slate-200 bg-slate-50/70 ${
        compact ? 'px-5 py-7' : 'px-6 py-12'
      }`}
    >
      {Icon && (
        <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 bg-white text-navy-800 shadow-xs">
          <Icon className="h-5 w-5" aria-hidden="true" />
        </div>
      )}
      {badgeText && (
        <Badge variant="neutral" className="mb-2.5">
          {badgeText}
        </Badge>
      )}
      <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
      <p className="mt-1 max-w-md text-sm text-slate-500 leading-relaxed">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

