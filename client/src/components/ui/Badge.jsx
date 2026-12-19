const BADGE_STYLES = {
  emerald: 'bg-emerald-500/25 text-emerald-200 ring-emerald-400/40',
  forest: 'bg-[#14532D] text-white ring-emerald-400/30',
  mint: 'bg-emerald-400/20 text-emerald-100 ring-emerald-400/30',
  neutral: 'bg-white/10 text-emerald-100/85 ring-white/20',
  amber: 'bg-amber-400/20 text-amber-200 ring-amber-400/35',
};

export default function Badge({ children, variant = 'mint', className = '' }) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${
        BADGE_STYLES[variant] || BADGE_STYLES.mint
      } ${className}`}
    >
      {children}
    </span>
  );
}
