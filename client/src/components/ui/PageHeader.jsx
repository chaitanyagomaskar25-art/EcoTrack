export default function PageHeader({ title, description, badge, actions }) {
  return (
    <header className="flex flex-col gap-4 pb-2 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="text-2xl font-extrabold tracking-tight text-white [text-shadow:0_2px_12px_rgba(0,0,0,0.9),0_1px_3px_rgba(0,0,0,0.95)] sm:text-3xl">
            {title}
          </h1>
          {badge}
        </div>
        {description && (
          <p className="mt-1.5 max-w-2xl text-sm font-medium text-emerald-50 [text-shadow:0_1px_10px_rgba(0,0,0,0.95),0_1px_2px_rgba(0,0,0,0.95)]">
            {description}
          </p>
        )}
      </div>
      {actions && (
        <div className="flex flex-wrap items-center gap-2.5 sm:shrink-0">
          {actions}
        </div>
      )}
    </header>
  );
}
