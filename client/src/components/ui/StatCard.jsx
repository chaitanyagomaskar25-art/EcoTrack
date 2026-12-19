import { Card, CardContent } from './Card.jsx';

export default function StatCard({
  label,
  value = '—',
  unit,
  hint,
  icon: Icon,
  accent = 'default',
}) {
  const isForest = accent === 'forest';

  return (
    <Card
      className={`group transition-all duration-200 hover:-translate-y-0.5 ${
        isForest
          ? 'border-emerald-400/35 bg-gradient-to-br from-[#065f46]/85 via-[#059669]/75 to-[#047857]/80 shadow-emerald-950/40'
          : 'hover:border-emerald-400/35'
      }`}
    >
      <CardContent className="p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-200/85">
              {label}
            </p>
            <div className="mt-2 flex items-baseline gap-1.5 tabular-nums">
              <span className="text-2xl font-extrabold tracking-tight text-white">
                {value}
              </span>
              {unit && (
                <span className="text-xs font-medium text-emerald-200/90">
                  {unit}
                </span>
              )}
            </div>
          </div>
          {Icon && (
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-400/20 text-emerald-200 ring-1 ring-emerald-400/30 transition-transform duration-200 group-hover:scale-105">
              <Icon className="h-5 w-5" aria-hidden="true" />
            </div>
          )}
        </div>
        {hint && (
          <p className="mt-3 text-xs text-emerald-100/75">{hint}</p>
        )}
      </CardContent>
    </Card>
  );
}
