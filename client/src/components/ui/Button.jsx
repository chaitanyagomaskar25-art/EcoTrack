import { Link } from 'react-router-dom';

const VARIANTS = {
  primary:
    'bg-gradient-to-r from-[#059669] to-emerald-500 text-white hover:from-[#047857] hover:to-emerald-600 shadow-md shadow-emerald-950/30 focus-visible:outline-emerald-400',
  forest:
    'bg-[#14532D] text-white hover:bg-[#0f3f22] shadow-sm shadow-emerald-950/20 focus-visible:outline-emerald-400',
  secondary:
    'bg-emerald-400/20 text-emerald-100 ring-1 ring-inset ring-emerald-400/35 hover:bg-emerald-400/30 focus-visible:outline-emerald-400',
  outline:
    'border border-white/20 bg-white/10 text-white hover:bg-white/20 focus-visible:outline-emerald-400',
  ghost:
    'text-emerald-100/85 hover:bg-white/10 hover:text-white focus-visible:outline-emerald-400',
};

const SIZES = {
  sm: 'px-3 py-1.5 text-xs gap-1.5',
  md: 'px-4 py-2.5 text-sm gap-2',
  lg: 'px-6 py-3 text-base gap-2.5',
};

export default function Button({
  children,
  variant = 'primary',
  size = 'md',
  to,
  className = '',
  type = 'button',
  ...props
}) {
  const classes = [
    'inline-flex items-center justify-center rounded-xl font-medium transition-all',
    'focus-visible:outline-2 focus-visible:outline-offset-2',
    'disabled:cursor-not-allowed disabled:opacity-50',
    VARIANTS[variant] || VARIANTS.primary,
    SIZES[size] || SIZES.md,
    className,
  ].join(' ');

  if (to) {
    return (
      <Link to={to} className={classes} {...props}>
        {children}
      </Link>
    );
  }

  return (
    <button type={type} className={classes} {...props}>
      {children}
    </button>
  );
}
