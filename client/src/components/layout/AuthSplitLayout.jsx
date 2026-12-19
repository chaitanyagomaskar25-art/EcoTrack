import { ArrowLeft, CheckCircle2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import BrandLogo from '../ui/BrandLogo.jsx';

/**
 * Seamless 2-period vertical wave path (0..1000 repeats identically over 1000..2000)
 * so translating Y from 0% to -50% loops infinitely without any straight-line seam.
 */
const VERTICAL_WAVE_PRIMARY =
  'M180,0 L180,2000 L70,2000 C130,1917 20,1833 70,1750 C130,1667 20,1583 70,1500 C130,1417 20,1333 70,1250 C130,1167 20,1083 70,1000 C130,917 20,833 70,750 C130,667 20,583 70,500 C130,417 20,333 70,250 C130,167 20,83 70,0 Z';

const VERTICAL_WAVE_SECONDARY =
  'M180,0 L180,2000 L45,2000 C115,1917 5,1833 45,1750 C115,1667 5,1583 45,1500 C115,1417 5,1333 45,1250 C115,1167 5,1083 45,1000 C115,917 5,833 45,750 C115,667 5,583 45,500 C115,417 5,333 45,250 C115,167 5,83 45,0 Z';

/**
 * 70% / 30% split authentication layout:
 * - Left 70%: live animated forest background image + brand story
 * - Right 30%: dark forest form panel (desktop only; mobile renders directly over the forest image)
 * - Divided by a multi-curved SVG wave on desktop
 */
export default function AuthSplitLayout({
  headline,
  accentText,
  subtitle,
  highlights = [],
  children,
}) {
  return (
    <div className="relative min-h-screen overflow-x-clip bg-[#031d0f] lg:grid lg:grid-cols-[70%_30%] lg:bg-[#ECFDF5]">
      {/* Mobile Full-Page Live Forest Image Background (< lg only) */}
      <img
        src="/images/hero-forest-aerial.jpg"
        alt=""
        aria-hidden="true"
        className="animate-ken-burns pointer-events-none fixed inset-0 h-full w-full object-cover object-center will-change-transform lg:hidden"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 bg-gradient-to-b from-black/55 via-black/40 to-black/65 lg:hidden"
      />

      {/* 70% Live Image Half */}
      <div className="relative flex flex-col justify-between px-6 pb-2 pt-8 text-white sm:px-10 lg:overflow-hidden lg:bg-[#031d0f] lg:px-16 lg:py-12">
        <img
          src="/images/hero-forest-aerial.jpg"
          alt=""
          aria-hidden="true"
          className="animate-ken-burns pointer-events-none absolute inset-0 hidden h-full w-full object-cover object-center will-change-transform lg:block"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 hidden bg-gradient-to-br from-[#031d0f]/75 via-[#052e16]/40 to-[#052e16]/20 lg:block"
        />

        <div className="relative z-10">
          <BrandLogo to="/" dark />
        </div>

        <div className="relative z-10 mt-6 max-w-xl lg:my-0">
          <h1 className="text-3xl font-extrabold leading-tight tracking-tight [text-shadow:0_2px_12px_rgba(0,0,0,0.65)] sm:text-5xl lg:[text-shadow:none]">
            {headline}{' '}
            <span className="bg-gradient-to-r from-[#D1FAE5] via-emerald-300 to-teal-200 bg-clip-text text-transparent">
              {accentText}
            </span>
          </h1>
          <p className="mt-3 max-w-lg text-sm leading-relaxed text-emerald-50/95 [text-shadow:0_1px_8px_rgba(0,0,0,0.65)] sm:mt-4 sm:text-base lg:text-emerald-100/90 lg:[text-shadow:none]">
            {subtitle}
          </p>

          {highlights.length > 0 && (
            <ul className="mt-8 hidden space-y-3 lg:block">
              {highlights.map((item) => (
                <li
                  key={item}
                  className="flex items-center gap-3 text-sm text-emerald-50/95"
                >
                  <CheckCircle2
                    className="h-4 w-4 shrink-0 text-emerald-300"
                    aria-hidden="true"
                  />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="relative z-10 hidden lg:block">
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-xs font-medium text-emerald-200/90 transition hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back to EcoTrack home
          </Link>
        </div>

        {/* Desktop Static Multi-Curved Vertical Wave Divider */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 -right-px z-20 hidden w-24 overflow-hidden lg:block"
        >
          <svg
            viewBox="0 0 180 2000"
            preserveAspectRatio="none"
            className="h-full w-full"
          >
            <path
              d={VERTICAL_WAVE_SECONDARY}
              fill="#10B981"
              fillOpacity="0.28"
            />
            <path d={VERTICAL_WAVE_PRIMARY} fill="#052e16" />
          </svg>
        </div>
      </div>

      {/* 30% Form Half (transparent over image on mobile, green split panel on desktop) */}
      <div className="relative flex flex-col items-center justify-center overflow-hidden px-5 pb-10 pt-6 text-white sm:px-8 lg:bg-gradient-to-r lg:from-[#052e16] lg:via-[#052e16] lg:to-[#031d0f] lg:px-7 lg:py-10">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-20 -top-20 hidden h-64 w-64 rounded-full bg-emerald-500/15 blur-3xl lg:block"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 right-0 hidden h-56 w-56 rounded-full bg-teal-400/10 blur-3xl lg:block"
        />

        <div className="animate-fade-up relative z-10 w-full max-w-sm rounded-3xl border border-white/20 bg-slate-950/55 p-6 text-white shadow-2xl shadow-black/50 backdrop-blur-xl sm:p-7 lg:border-emerald-400/25 lg:bg-slate-950/50">
          {children}
        </div>
        <Link
          to="/"
          className="relative z-10 mt-6 inline-flex items-center gap-2 text-xs font-medium text-white/90 transition hover:text-white [text-shadow:0_1px_6px_rgba(0,0,0,0.8)] lg:hidden"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Back to EcoTrack home
        </Link>
      </div>
    </div>
  );
}
