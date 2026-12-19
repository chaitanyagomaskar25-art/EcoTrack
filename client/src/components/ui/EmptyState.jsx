import Badge from './Badge.jsx';

export default function EmptyState({
  icon: Icon,
  title,
  description,
  statusLabel = 'Empty',
  action,
  className = '',
}) {
  return (
    <div
      className={`flex flex-col items-center justify-center rounded-2xl border border-dashed border-emerald-300/25 bg-slate-950/25 px-6 py-10 text-center ${className}`}
    >
      {Icon && (
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-400/15 text-emerald-300 ring-1 ring-emerald-400/30">
          <Icon className="h-6 w-6" aria-hidden="true" />
        </div>
      )}
      {statusLabel && (
        <Badge variant="mint" className="mt-4">
          {statusLabel}
        </Badge>
      )}
      <h3 className="mt-3 text-base font-semibold text-white">{title}</h3>
      <p className="mt-1.5 max-w-md text-xs leading-relaxed text-emerald-100/80 sm:text-sm">
        {description}
      </p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
