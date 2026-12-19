import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  Bot,
  Calculator,
  Car,
  CheckCircle2,
  ClipboardList,
  Database,
  Flame,
  Globe2,
  Layers,
  Lock,
  Recycle,
  ShieldCheck,
  Sliders,
  Sparkles,
  Target,
  Train,
  Trophy,
  Zap,
} from 'lucide-react';
import BrandLogo from '../components/ui/BrandLogo.jsx';
import Button from '../components/ui/Button.jsx';
import Badge from '../components/ui/Badge.jsx';
import ForestBackground from '../components/ui/ForestBackground.jsx';
import { fetchHealthStatus } from '../lib/api.js';
import { useAuth } from '../context/AuthContext.jsx';

/**
 * Illustrative formula presets for the interactive hero preview.
 * Explicitly labelled as DEMO / Illustrative examples (not user data).
 */
const FORMULA_PRESETS = [
  {
    id: 'car',
    label: 'Car Commute',
    icon: Car,
    defaultQty: 25,
    maxQty: 250,
    unit: 'km',
    factor: 0.171,
    region: 'GLOBAL',
    version: '2024.1-demo',
    boundary: 'Tank-to-wheel tailpipe CO₂e',
  },
  {
    id: 'train',
    label: 'Rail Transit',
    icon: Train,
    defaultQty: 25,
    maxQty: 250,
    unit: 'km',
    factor: 0.035,
    region: 'GLOBAL',
    version: '2024.1-demo',
    boundary: 'Traction operational CO₂e per passenger-km',
  },
  {
    id: 'electricity',
    label: 'Grid Power',
    icon: Zap,
    defaultQty: 120,
    maxQty: 500,
    unit: 'kWh',
    factor: 0.367,
    region: 'US',
    version: '2024.1-demo',
    boundary: 'Scope 2 location-based grid generation',
  },
  {
    id: 'lpg',
    label: 'LPG Fuel',
    icon: Flame,
    defaultQty: 10,
    maxQty: 100,
    unit: 'kg',
    factor: 2.939,
    region: 'GLOBAL',
    version: '2024.1-demo',
    boundary: 'Direct Scope 1 combustion emissions',
  },
];

const SHOWCASE_TABS = [
  {
    id: 'calculator',
    label: 'Calculator',
    icon: Calculator,
    headline: 'Auditable factor lookup on every calculation',
    summary:
      'Matches category, activity, compatible unit, region (with GLOBAL fallback), and active factor version before multiplying deterministically.',
    highlights: [
      'Rejects incompatible units & negative inputs via Zod',
      'Requires explicit waste treatment pathway',
      'Returns sourceName, sourceYear, and boundaries',
    ],
  },
  {
    id: 'simulator',
    label: 'Simulator',
    icon: Sliders,
    headline: 'Model what-if shifts before changing habits',
    summary:
      'Load any existing activity or build a hypothetical baseline, adjust transport mode, frequency, or electricity, and save comparisons to MongoDB.',
    highlights: [
      'Reuses backend deterministic calculationService',
      'Handles reductions, no-change, and increases honestly',
      'Labels all projected savings strictly as estimates',
    ],
  },
  {
    id: 'analytics',
    label: 'Analytics',
    icon: BarChart3,
    headline: 'Real MongoDB aggregations with honest coverage',
    summary:
      'Explore daily and monthly emission trends and category breakdowns powered by Recharts—with incomplete reporting periods clearly flagged.',
    highlights: [
      'Never treats missing category logs as zero emissions',
      'Filterable by date range and granularity',
      'Updates live when activities are added, edited, or deleted',
    ],
  },
  {
    id: 'coach',
    label: 'AI Eco Coach',
    icon: Bot,
    headline: 'Practical sustainability advice with zero PII',
    summary:
      'Analyzes anonymized category totals on the server to suggest weekly habits, with a built-in rule-based fallback when no API key is configured.',
    highlights: [
      'API keys stay strictly on the Express backend',
      'Treats user prompts as untrusted input',
      'Separated cleanly from deterministic carbon math',
    ],
  },
];

const STEPS = [
  {
    step: '01',
    title: 'Onboard & set region',
    description:
      'Create an account with HttpOnly cookie security and set your grid region so calculations pick the right regional factors.',
  },
  {
    step: '02',
    title: 'Log activities & waste',
    description:
      'Record travel, electricity, fuel, and waste pathways. Each entry preserves an immutable emission factor snapshot.',
  },
  {
    step: '03',
    title: 'Simulate, track & improve',
    description:
      'Model what-if reductions, track activity-backed goals, and build daily momentum with self-reported green challenges.',
  },
];

export default function LandingPage() {
  const [apiOnline, setApiOnline] = useState(null);
  const [activePresetId, setActivePresetId] = useState('car');
  const [previewQty, setPreviewQty] = useState(25);
  const [activeTabId, setActiveTabId] = useState('calculator');
  const { isAuthenticated } = useAuth();

  useEffect(() => {
    let mounted = true;
    fetchHealthStatus()
      .then((data) => {
        if (mounted) setApiOnline(data?.status === 'ok');
      })
      .catch(() => {
        if (mounted) setApiOnline(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const activePreset =
    FORMULA_PRESETS.find((p) => p.id === activePresetId) || FORMULA_PRESETS[0];

  const handleSelectPreset = (preset) => {
    setActivePresetId(preset.id);
    setPreviewQty(preset.defaultQty);
  };

  const computedResult = Number((previewQty * activePreset.factor).toFixed(3));
  const activeTab =
    SHOWCASE_TABS.find((t) => t.id === activeTabId) || SHOWCASE_TABS[0];

  return (
    <div className="relative min-h-screen text-slate-900">
      <ForestBackground />

      {/* Sticky Floating Glass Navbar */}
      <div className="fixed inset-x-0 top-0 z-40 px-3 pt-3 sm:px-6">
        <header className="mx-auto flex max-w-6xl items-center justify-between rounded-2xl border border-emerald-200/50 bg-emerald-50/90 px-4 py-2.5 shadow-lg shadow-emerald-950/10 backdrop-blur-xl sm:px-6">
          <div className="flex items-center gap-3">
            <BrandLogo to="/" />
            {apiOnline !== null && (
              <span
                className={`hidden items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium sm:inline-flex ${
                  apiOnline
                    ? 'border-emerald-200 bg-emerald-50 text-[#14532D]'
                    : 'border-slate-200 bg-slate-50 text-slate-500'
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    apiOnline ? 'animate-pulse bg-[#059669]' : 'bg-slate-400'
                  }`}
                />
                {apiOnline ? 'API Live' : 'API Offline'}
              </span>
            )}
          </div>

          <nav aria-label="Primary" className="hidden items-center gap-7 md:flex">
            <a
              href="#platform"
              className="text-sm font-medium text-slate-700 transition hover:text-[#14532D]"
            >
              Platform
            </a>
            <a
              href="#features"
              className="text-sm font-medium text-slate-700 transition hover:text-[#14532D]"
            >
              Capabilities
            </a>
            <a
              href="#workflow"
              className="text-sm font-medium text-slate-700 transition hover:text-[#14532D]"
            >
              Workflow
            </a>
            <a
              href="#trust"
              className="text-sm font-medium text-slate-700 transition hover:text-[#14532D]"
            >
              Methodology
            </a>
          </nav>

          <div className="flex items-center gap-2">
            {isAuthenticated ? (
              <Button variant="primary" size="sm" to="/app/dashboard">
                Dashboard
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Button>
            ) : (
              <>
                <Button
                  variant="ghost"
                  size="sm"
                  to="/login"
                  className="text-[#14532D] hover:bg-emerald-200/60 hover:text-[#052e16]"
                >
                  Sign in
                </Button>
                <Button variant="forest" size="sm" to="/register">
                  Get started
                </Button>
              </>
            )}
          </div>
        </header>
      </div>

      <main className="relative z-10">
        {/* Cinematic Forest Hero Section */}
        <section className="relative pb-20 pt-28 text-white sm:pb-28 sm:pt-36">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#031d0f]/45 via-[#052e16]/15 to-transparent"
          />

          <div className="relative mx-auto max-w-6xl px-4 sm:px-6">
            <div className="grid items-center gap-12 lg:grid-cols-12">
              {/* Hero Copy */}
              <div className="animate-fade-up lg:col-span-6">
                <div className="inline-flex items-center gap-2 rounded-full border border-emerald-300/30 bg-emerald-400/15 px-3.5 py-1.5 text-xs font-semibold text-emerald-100 backdrop-blur-md">
                  <Sparkles className="h-3.5 w-3.5 text-emerald-300" aria-hidden="true" />
                  Climate-Tech Sustainability Platform
                </div>

                <h1 className="mt-6 text-4xl font-extrabold tracking-tight text-white sm:text-5xl lg:text-[3.5rem] lg:leading-[1.06]">
                  Measure carbon with{' '}
                  <span className="bg-gradient-to-r from-[#D1FAE5] via-emerald-300 to-teal-200 bg-clip-text text-transparent">
                    precision, not guesswork.
                  </span>
                </h1>

                <p className="mt-5 max-w-xl text-base leading-relaxed text-emerald-100/85 sm:text-lg">
                  EcoTrack unites deterministic emission factor math, daily
                  activity &amp; waste tracking, what-if reduction simulations,
                  and a privacy-first AI Eco Coach in one cohesive workspace.
                </p>

                <div className="mt-8 flex flex-wrap items-center gap-3.5">
                  <Button
                    variant="secondary"
                    size="lg"
                    to="/register"
                    className="font-semibold shadow-lg shadow-emerald-950/30"
                  >
                    Start free workspace
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Button>
                  <Button
                    variant="outline"
                    size="lg"
                    to={isAuthenticated ? '/app/dashboard' : '/login'}
                    className="border-white/25 bg-white/10 text-white backdrop-blur-md hover:bg-white/20"
                  >
                    {isAuthenticated ? 'Open Dashboard' : 'Sign in'}
                  </Button>
                </div>

                <div className="mt-9 grid grid-cols-3 gap-3 border-t border-white/15 pt-6">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-emerald-300">
                      Backend Math
                    </p>
                    <p className="mt-1 text-xs text-emerald-100/80">
                      Deterministic factors &amp; snapshots
                    </p>
                  </div>
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-emerald-300">
                      Zero Leaks
                    </p>
                    <p className="mt-1 text-xs text-emerald-100/80">
                      HttpOnly cookies &amp; CSRF guard
                    </p>
                  </div>
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-emerald-300">
                      Honest Data
                    </p>
                    <p className="mt-1 text-xs text-emerald-100/80">
                      Explicit DEMO &amp; coverage flags
                    </p>
                  </div>
                </div>
              </div>

              {/* Hero Interactive Glass Formula Explorer */}
              <div className="lg:col-span-6">
                <div className="animate-float-slow relative rounded-3xl border border-white/20 bg-slate-950/55 p-5 text-white shadow-2xl shadow-black/40 backdrop-blur-xl sm:p-7">
                  {/* Top Bar */}
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-4">
                    <div className="flex items-center gap-2">
                      <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
                      <span className="text-xs font-semibold tracking-wide text-emerald-100">
                        Live Formula Explorer
                      </span>
                    </div>
                    <span className="rounded-full border border-amber-300/30 bg-amber-400/15 px-2.5 py-0.5 text-[11px] font-medium text-amber-200">
                      Illustrative DEMO Factors
                    </span>
                  </div>

                  {/* Interactive Preset Pills */}
                  <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {FORMULA_PRESETS.map((preset) => {
                      const Icon = preset.icon;
                      const selected = preset.id === activePreset.id;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => handleSelectPreset(preset)}
                          className={`flex items-center justify-center gap-1.5 rounded-xl px-2.5 py-2 text-xs font-medium transition ${
                            selected
                              ? 'bg-[#059669] text-white shadow-sm ring-1 ring-emerald-300/60'
                              : 'bg-white/10 text-emerald-100/85 hover:bg-white/15 hover:text-white'
                          }`}
                        >
                          <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          <span className="truncate">{preset.label}</span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Quantity Slider */}
                  <div className="mt-4 rounded-2xl border border-white/10 bg-white/5 px-4 py-3">
                    <div className="flex items-center justify-between text-xs">
                      <label htmlFor="hero-qty-slider" className="font-medium text-emerald-200">
                        Adjust activity quantity
                      </label>
                      <span className="font-mono font-semibold text-white tabular-nums">
                        {previewQty} {activePreset.unit}
                      </span>
                    </div>
                    <input
                      id="hero-qty-slider"
                      type="range"
                      min="1"
                      max={activePreset.maxQty}
                      value={previewQty}
                      onChange={(e) => setPreviewQty(Number(e.target.value))}
                      className="mt-2 w-full accent-emerald-400"
                    />
                  </div>

                  {/* Live Deterministic Formula Display */}
                  <div className="mt-4 rounded-2xl border border-white/10 bg-black/35 p-5">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <div>
                        <p className="text-[11px] font-medium uppercase tracking-widest text-emerald-300">
                          Deterministic Output
                        </p>
                        <p className="mt-1 text-3xl font-extrabold tracking-tight text-white tabular-nums sm:text-4xl">
                          {computedResult}{' '}
                          <span className="text-base font-semibold text-emerald-300">
                            kg CO₂e
                          </span>
                        </p>
                      </div>
                      <div className="text-right text-xs text-emerald-200/80">
                        <p>Region: {activePreset.region}</p>
                        <p>v{activePreset.version}</p>
                      </div>
                    </div>

                    <div className="mt-4 flex flex-wrap items-center gap-2 rounded-xl bg-white/5 px-3.5 py-2.5 font-mono text-xs text-emerald-100">
                      <span>
                        {previewQty} {activePreset.unit}
                      </span>
                      <span className="text-emerald-400">×</span>
                      <span>
                        {activePreset.factor} kgCO₂e/{activePreset.unit}
                      </span>
                      <span className="text-emerald-400">=</span>
                      <span className="font-bold text-emerald-300">
                        {computedResult} kgCO₂e
                      </span>
                    </div>

                    <p className="mt-3 text-[11px] text-emerald-100/75">
                      <strong className="text-emerald-200">Boundary:</strong>{' '}
                      {activePreset.boundary}
                    </p>
                  </div>

                  {/* Bottom Architecture Strip */}
                  <div className="mt-4 grid grid-cols-3 gap-2 text-center text-[11px] text-emerald-100/85">
                    <div className="rounded-xl border border-white/10 bg-white/5 py-2">
                      Zod Validated
                    </div>
                    <div className="rounded-xl border border-white/10 bg-white/5 py-2">
                      MongoDB Snapshots
                    </div>
                    <div className="rounded-xl border border-white/10 bg-white/5 py-2">
                      Zero AI Math
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Interactive Platform Showcase Tabs */}
        <section id="platform" className="border-y border-white/10 bg-[#031d0f]/45 py-16 text-white backdrop-blur-xs sm:py-24">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="mx-auto max-w-2xl text-center">
              <span className="inline-flex items-center rounded-full border border-emerald-400/30 bg-emerald-400/15 px-3 py-1 text-xs font-medium text-emerald-200">
                Inside EcoTrack
              </span>
              <h2 className="mt-3 text-3xl font-bold tracking-tight text-white sm:text-4xl">
                Four integrated engines, one unified workflow
              </h2>
              <p className="mt-3 text-base text-emerald-100/90">
                Explore how EcoTrack connects deterministic accounting with
                actionable modeling and coaching.
              </p>
            </div>

            {/* Tab Buttons */}
            <div className="mt-10 flex flex-wrap justify-center gap-2">
              {SHOWCASE_TABS.map((tab) => {
                const Icon = tab.icon;
                const active = tab.id === activeTab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTabId(tab.id)}
                    className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition ${
                      active
                        ? 'bg-[#059669] text-white shadow-md ring-1 ring-emerald-300/40'
                        : 'border border-white/20 bg-white/10 text-emerald-100 hover:bg-white/20 hover:text-white'
                    }`}
                  >
                    <Icon className="h-4 w-4" aria-hidden="true" />
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {/* Active Tab Panel (single clean glass container, no nested boxes) */}
            <div
              key={activeTab.id}
              className="animate-fade-up mt-8 rounded-3xl border border-white/15 bg-[#052e16]/70 p-6 shadow-xl backdrop-blur-md transition-all duration-300 sm:p-10"
            >
              <div className="grid items-center gap-8 lg:grid-cols-12">
                <div className="lg:col-span-7">
                  <div className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-400/20 text-emerald-300 ring-1 ring-emerald-400/30">
                    <activeTab.icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <h3 className="mt-4 text-2xl font-bold text-white">
                    {activeTab.headline}
                  </h3>
                  <p className="mt-3 text-base leading-relaxed text-emerald-100/90">
                    {activeTab.summary}
                  </p>
                  <div className="mt-6">
                    <Button variant="secondary" size="md" to="/register">
                      Try {activeTab.label} in workspace
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Button>
                  </div>
                </div>

                <ul className="space-y-4 border-t border-white/10 pt-6 lg:col-span-5 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0">
                  {activeTab.highlights.map((item) => (
                    <li key={item} className="flex items-start gap-3">
                      <CheckCircle2
                        className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400"
                        aria-hidden="true"
                      />
                      <span className="text-sm font-medium leading-relaxed text-emerald-50">
                        {item}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </section>

        {/* Open Capabilities Grid (no heavy nested boxes) */}
        <section id="features" className="bg-[#031d0f]/35 py-16 text-white sm:py-24">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="max-w-2xl">
              <span className="inline-flex items-center rounded-full border border-emerald-400/30 bg-emerald-400/15 px-3 py-1 text-xs font-medium text-emerald-200">
                Full-Stack Capabilities
              </span>
              <h2 className="mt-3 text-3xl font-bold tracking-tight text-white sm:text-4xl">
                Built for accuracy, privacy, and daily clarity
              </h2>
            </div>

            <div className="mt-12 grid items-start gap-x-8 gap-y-10 md:grid-cols-2 lg:grid-cols-3">
              {[
                {
                  icon: ClipboardList,
                  title: 'Activity & Waste Logs',
                  desc: 'Create, edit, filter, and paginate travel, electricity, fuel, and waste records with automatic recalculation.',
                },
                {
                  icon: Recycle,
                  title: 'Treatment-Aware Waste',
                  desc: 'Track wet, dry, recyclable, and food waste across landfill, recycling, composting, and incineration pathways.',
                },
                {
                  icon: Database,
                  title: 'Versioned Factors',
                  desc: 'Every factor stores sourceName, sourceURL, sourceYear, region, and included/excluded emission boundaries.',
                },
                {
                  icon: Target,
                  title: 'Activity-Backed Goals',
                  desc: 'Compare baseline vs. target periods using real MongoDB activity totals—flagging insufficient data honestly.',
                },
                {
                  icon: Trophy,
                  title: 'Green Challenges',
                  desc: 'Join preset or custom self-reported habit sprints with one-time completion points and achievement badges.',
                },
                {
                  icon: Lock,
                  title: 'Production Security',
                  desc: 'HttpOnly JWT cookies, jti logout revocation, double-submit CSRF tokens, rate limiting, and Zod validation.',
                },
              ].map(({ icon: Icon, title, desc }) => (
                <div
                  key={title}
                  className="group border-l-2 border-emerald-400/40 pl-5 transition-colors hover:border-emerald-300"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-400/15 text-emerald-300 ring-1 ring-emerald-400/25 transition-colors group-hover:bg-[#059669] group-hover:text-white">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <h3 className="mt-4 text-lg font-semibold text-white">
                    {title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-emerald-100/85">
                    {desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Dark Forest 3-Step Workflow */}
        <section
          id="workflow"
          className="relative overflow-hidden border-y border-white/10 bg-[#052e16]/45 py-16 text-white sm:py-24"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_right,_rgba(52,211,153,0.18),_transparent_50%)]"
          />
          <div className="relative mx-auto max-w-6xl px-4 sm:px-6">
            <div className="text-center">
              <span className="inline-flex items-center rounded-full border border-emerald-400/30 bg-emerald-400/10 px-3 py-1 text-xs font-medium text-emerald-200">
                3-Step Workflow
              </span>
              <h2 className="mt-3 text-3xl font-bold tracking-tight text-white sm:text-4xl">
                From baseline to measurable reductions
              </h2>
            </div>

            <div className="mt-12 grid items-start gap-8 md:grid-cols-3">
              {STEPS.map(({ step, title, description }) => (
                <div
                  key={step}
                  className="rounded-2xl border border-white/15 bg-[#031d0f]/55 p-6 backdrop-blur-md transition hover:border-emerald-400/40"
                >
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-400/20 text-sm font-bold text-emerald-200 ring-1 ring-emerald-400/30">
                    {step}
                  </span>
                  <h3 className="mt-5 text-lg font-semibold text-white">
                    {title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-emerald-100/85">
                    {description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Realistic Visual Lifestyle & Methodology Section (open layout, no outer box) */}
        <section id="trust" className="bg-[#031d0f]/45 py-16 text-white backdrop-blur-xs sm:py-24">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="grid items-center gap-12 lg:grid-cols-12">
              {/* Left: Photorealistic Climate Analytics & Methodology Image */}
              <div className="lg:col-span-6">
                <div className="group relative overflow-hidden rounded-3xl border border-white/20 shadow-2xl shadow-black/30">
                  <img
                    src="/images/methodology-trust.jpg"
                    alt="Sustainability analytics desk with emerald-green carbon charts and indoor greenery"
                    className="h-80 w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105 sm:h-[420px]"
                  />
                  <div className="absolute inset-x-4 bottom-4 rounded-2xl border border-white/20 bg-[#031d0f]/80 p-4 shadow-lg backdrop-blur-md">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-300">
                          Real-World Scope Coverage
                        </p>
                        <p className="text-sm font-semibold text-white">
                          Home Energy · Mobility · Circular Waste
                        </p>
                      </div>
                      <Badge variant="mint">Verified Architecture</Badge>
                    </div>
                  </div>
                </div>
              </div>

              {/* Right: Methodology & Trust Pillars */}
              <div className="lg:col-span-6">
                <span className="inline-flex items-center rounded-full border border-emerald-400/30 bg-emerald-400/15 px-3 py-1 text-xs font-medium text-emerald-200">
                  Methodology &amp; Transparency
                </span>
                <h2 className="mt-3 text-3xl font-bold tracking-tight text-white sm:text-4xl">
                  Built on verifiable principles
                </h2>
                <p className="mt-4 text-base leading-relaxed text-emerald-100/90">
                  EcoTrack never fabricates metrics, never hides incomplete data
                  behind fake zeros, and never uses an LLM to calculate your
                  footprint.
                </p>

                <div className="mt-8 grid gap-6 sm:grid-cols-2">
                  <div className="flex items-start gap-3">
                    <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" aria-hidden="true" />
                    <div>
                      <h3 className="text-sm font-semibold text-white">
                        Deterministic Math
                      </h3>
                      <p className="mt-1 text-xs leading-relaxed text-emerald-100/80">
                        All calculations run on the server using stored factors.
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <Globe2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" aria-hidden="true" />
                    <div>
                      <h3 className="text-sm font-semibold text-white">
                        Regional Fallback
                      </h3>
                      <p className="mt-1 text-xs leading-relaxed text-emerald-100/80">
                        Matches US, UK, IN, or falls back transparently to GLOBAL.
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <Layers className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" aria-hidden="true" />
                    <div>
                      <h3 className="text-sm font-semibold text-white">
                        Factor Snapshots
                      </h3>
                      <p className="mt-1 text-xs leading-relaxed text-emerald-100/80">
                        Historical activities retain the exact factor version used.
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <Bot className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" aria-hidden="true" />
                    <div>
                      <h3 className="text-sm font-semibold text-white">
                        Privacy-First Coach
                      </h3>
                      <p className="mt-1 text-xs leading-relaxed text-emerald-100/80">
                        Only anonymized category totals are shared with the LLM.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Atmospheric Forest CTA Banner */}
        <section className="bg-transparent py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="group relative overflow-hidden rounded-3xl border border-white/25 bg-[#052e16]/45 px-6 py-14 text-center text-white shadow-2xl backdrop-blur-md sm:px-12 sm:py-20">
              <h2 className="relative text-3xl font-bold tracking-tight sm:text-4xl">
                Ready to measure what matters?
              </h2>
              <p className="relative mx-auto mt-3 max-w-xl text-base text-emerald-100">
                Sign up in seconds to log activities, simulate reductions, and
                track real sustainability progress.
              </p>
              <div className="relative mt-8 flex flex-wrap items-center justify-center gap-3.5">
                <Button
                  variant="secondary"
                  size="lg"
                  to={isAuthenticated ? '/app/dashboard' : '/register'}
                  className="font-semibold shadow-lg"
                >
                  {isAuthenticated ? 'Open Dashboard' : 'Create free account'}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Button>
                <Button
                  variant="outline"
                  size="lg"
                  to="/login"
                  className="border-white/30 bg-white/10 text-white backdrop-blur-md hover:bg-white/20"
                >
                  Sign in
                </Button>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="relative z-10 border-t border-emerald-400/20 bg-[#031d0f]/95 text-emerald-100/80 backdrop-blur-xl">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
          <div className="grid items-start gap-10 sm:grid-cols-2 lg:grid-cols-12">
            {/* Brand & Status */}
            <div className="lg:col-span-5">
              <BrandLogo to="/" dark />
              <p className="mt-4 max-w-sm text-sm leading-relaxed text-emerald-100/75">
                Deterministic carbon accounting, daily activity &amp; waste
                tracking, and privacy-first sustainability coaching.
              </p>
              {apiOnline !== null && (
                <div className="mt-5 inline-flex items-center gap-2 rounded-full border border-emerald-400/25 bg-emerald-400/10 px-3 py-1 text-xs font-medium text-emerald-200">
                  <span
                    className={`h-2 w-2 rounded-full ${
                      apiOnline ? 'animate-pulse bg-emerald-400' : 'bg-slate-400'
                    }`}
                  />
                  {apiOnline ? 'Backend API Operational' : 'Backend API Offline'}
                </div>
              )}
            </div>

            {/* Platform */}
            <div className="lg:col-span-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-white">
                Platform
              </h3>
              <ul className="mt-4 space-y-2.5 text-sm">
                <li>
                  <a href="#platform" className="transition hover:text-emerald-300">
                    Inside EcoTrack
                  </a>
                </li>
                <li>
                  <a href="#features" className="transition hover:text-emerald-300">
                    Capabilities
                  </a>
                </li>
                <li>
                  <a href="#workflow" className="transition hover:text-emerald-300">
                    Workflow
                  </a>
                </li>
                <li>
                  <a href="#trust" className="transition hover:text-emerald-300">
                    Methodology
                  </a>
                </li>
              </ul>
            </div>

            {/* Workspace */}
            <div className="lg:col-span-3">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-white">
                Workspace
              </h3>
              <ul className="mt-4 space-y-2.5 text-sm">
                <li>
                  <Link to="/app/dashboard" className="transition hover:text-emerald-300">
                    Sustainability Dashboard
                  </Link>
                </li>
                <li>
                  <Link to="/app/calculator" className="transition hover:text-emerald-300">
                    Carbon Calculator
                  </Link>
                </li>
                <li>
                  <Link to="/app/simulator" className="transition hover:text-emerald-300">
                    Reduction Simulator
                  </Link>
                </li>
                <li>
                  <Link to="/app/coach" className="transition hover:text-emerald-300">
                    AI Eco Coach
                  </Link>
                </li>
              </ul>
            </div>

            {/* Account */}
            <div className="lg:col-span-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-white">
                Account
              </h3>
              <ul className="mt-4 space-y-2.5 text-sm">
                <li>
                  <Link to="/register" className="transition hover:text-emerald-300">
                    Create Account
                  </Link>
                </li>
                <li>
                  <Link to="/login" className="transition hover:text-emerald-300">
                    Sign In
                  </Link>
                </li>
                <li>
                  <Link to="/app/goals" className="transition hover:text-emerald-300">
                    Goals
                  </Link>
                </li>
                <li>
                  <Link to="/app/challenges" className="transition hover:text-emerald-300">
                    Challenges
                  </Link>
                </li>
              </ul>
            </div>
          </div>

          <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-white/10 pt-6 text-xs text-emerald-200/60 sm:flex-row">
            <p>© {new Date().getFullYear()} EcoTrack. All rights reserved.</p>
            <p>Deterministic server-side calculations · Zero fabricated metrics</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
