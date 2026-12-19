export function Card({ children, className = '' }) {
  return (
    <div
      className={`rounded-3xl border border-white/15 bg-slate-950/40 text-white shadow-xl shadow-black/30 backdrop-blur-md transition-all duration-200 ${className}`}
    >
      {children}
    </div>
  );
}

export function CardHeader({ children, className = '' }) {
  return (
    <div className={`border-b border-white/10 px-5 py-4 sm:px-6 ${className}`}>
      {children}
    </div>
  );
}

export function CardTitle({ children, className = '' }) {
  return (
    <h2 className={`text-base font-semibold tracking-tight text-white ${className}`}>
      {children}
    </h2>
  );
}

export function CardDescription({ children, className = '' }) {
  return (
    <p className={`mt-1 text-xs leading-relaxed text-emerald-100/75 sm:text-sm ${className}`}>
      {children}
    </p>
  );
}

export function CardContent({ children, className = '' }) {
  return <div className={`p-5 sm:p-6 ${className}`}>{children}</div>;
}
