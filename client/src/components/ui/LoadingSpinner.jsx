import { Leaf } from 'lucide-react';

/**
 * Modern EcoTrack orbital loading spinner matching the forest-emerald glass theme.
 */
export default function LoadingSpinner({
  label = 'Loading...',
  size = 'md',
  className = '',
}) {
  const sizes = {
    sm: { ring: 'h-7 w-7', icon: 'h-3 w-3', text: 'text-xs' },
    md: { ring: 'h-11 w-11', icon: 'h-4 w-4', text: 'text-sm' },
    lg: { ring: 'h-14 w-14', icon: 'h-5 w-5', text: 'text-sm' },
  };
  const s = sizes[size] || sizes.md;

  return (
    <div
      role="status"
      aria-live="polite"
      className={`flex flex-col items-center justify-center gap-3 ${className}`}
    >
      <div className={`relative flex items-center justify-center ${s.ring}`}>
        {/* Subtle dark-forest backdrop disc + emerald glow so spinner pops cleanly */}
        <span
          aria-hidden="true"
          className="absolute -inset-2 rounded-full bg-emerald-500/20 blur-lg"
        />
        <span
          aria-hidden="true"
          className="absolute inset-0 rounded-full bg-[#031d0f]/75 backdrop-blur-md"
        />
        {/* Outer static glass track */}
        <span
          aria-hidden="true"
          className="absolute inset-0 rounded-full border-2 border-emerald-300/25"
        />
        {/* Primary spinning arc */}
        <span
          aria-hidden="true"
          className="absolute inset-0 animate-spin rounded-full border-2 border-transparent border-t-emerald-400 border-r-emerald-300/80"
        />
        {/* Counter-rotating inner accent ring */}
        <span
          aria-hidden="true"
          className="absolute inset-1.5 animate-spin rounded-full border-2 border-transparent border-b-[#D1FAE5]/90 [animation-direction:reverse] [animation-duration:1.4s]"
        />
        {/* Center EcoTrack leaf emblem */}
        <Leaf
          className={`relative text-emerald-300 drop-shadow-xs ${s.icon}`}
          aria-hidden="true"
        />
      </div>
      {label && (
        <p className={`font-medium tracking-wide text-white drop-shadow-sm ${s.text}`}>
          {label}
        </p>
      )}
    </div>
  );
}
