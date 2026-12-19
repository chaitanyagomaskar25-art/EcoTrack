import { Leaf } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function BrandLogo({ to = '/', dark = false }) {
  return (
    <Link
      to={to}
      className="inline-flex items-center gap-2.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#059669]"
    >
      <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#059669] text-white shadow-sm shadow-emerald-900/20">
        <Leaf className="h-5 w-5" aria-hidden="true" />
      </div>
      <span
        className={`font-display text-lg font-bold tracking-tight ${
          dark ? 'text-white' : 'text-[#14532D]'
        }`}
      >
        EcoTrack
      </span>
    </Link>
  );
}
