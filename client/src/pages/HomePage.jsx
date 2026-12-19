import { useEffect, useState } from 'react';
import { Leaf, Activity, ShieldCheck, AlertCircle, RefreshCw } from 'lucide-react';
import { fetchHealthStatus } from '../lib/api.js';

export default function HomePage() {
  const [health, setHealth] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const checkHealth = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchHealthStatus();
      setHealth(data);
    } catch (err) {
      setHealth(null);
      setError(
        err.response?.data?.message ||
          err.message ||
          'Unable to reach the EcoTrack API.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    checkHealth();
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-950 via-teal-950 to-slate-950 text-slate-100">
      <header className="border-b border-emerald-800/40 bg-emerald-950/60 backdrop-blur-md">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-400 ring-1 ring-emerald-400/30">
              <Leaf className="h-5 w-5" aria-hidden="true" />
            </div>
            <span className="text-lg font-semibold tracking-tight text-white">
              EcoTrack
            </span>
          </div>
          <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-300">
            Platform Foundation
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-6 py-16">
        <section className="max-w-2xl">
          <p className="text-sm font-medium uppercase tracking-widest text-emerald-400">
            Carbon Footprint &amp; Sustainability
          </p>
          <h1 className="mt-3 text-4xl font-bold tracking-tight text-white sm:text-5xl">
            Measure what matters. Reduce with clarity.
          </h1>
          <p className="mt-4 text-base leading-relaxed text-slate-300 sm:text-lg">
            EcoTrack is initialized and ready for modular sustainability
            tracking, deterministic emission calculations, and actionable
            insights.
          </p>
        </section>

        <section
          aria-labelledby="api-status-heading"
          className="mt-12 rounded-2xl border border-emerald-800/40 bg-slate-900/60 p-6 shadow-xl backdrop-blur"
        >
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <Activity className="h-5 w-5 text-emerald-400" aria-hidden="true" />
              <h2
                id="api-status-heading"
                className="text-base font-semibold text-white"
              >
                Backend Service Status
              </h2>
            </div>
            <button
              type="button"
              onClick={checkHealth}
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-1.5 text-sm font-medium text-emerald-300 transition hover:bg-emerald-500/20 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <RefreshCw
                className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              Refresh
            </button>
          </div>

          <div className="mt-5">
            {loading && (
              <p className="text-sm text-slate-300">
                Checking connection to EcoTrack API...
              </p>
            )}

            {!loading && error && (
              <div
                role="alert"
                className="flex items-start gap-3 rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-200"
              >
                <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-400" aria-hidden="true" />
                <div>
                  <p className="font-medium">API Unavailable</p>
                  <p className="mt-1 text-rose-300/90">{error}</p>
                </div>
              </div>
            )}

            {!loading && !error && health && (
              <div className="grid gap-4 sm:grid-cols-3">
                <div className="rounded-xl border border-emerald-500/20 bg-emerald-950/50 p-4">
                  <p className="text-xs uppercase tracking-wider text-slate-400">
                    Service
                  </p>
                  <p className="mt-1 flex items-center gap-2 text-sm font-semibold text-emerald-300">
                    <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                    {health.service} ({health.status})
                  </p>
                </div>
                <div className="rounded-xl border border-emerald-500/20 bg-emerald-950/50 p-4">
                  <p className="text-xs uppercase tracking-wider text-slate-400">
                    Database
                  </p>
                  <p className="mt-1 text-sm font-semibold text-slate-100">
                    {health.database?.status || 'unknown'}
                  </p>
                </div>
                <div className="rounded-xl border border-emerald-500/20 bg-emerald-950/50 p-4">
                  <p className="text-xs uppercase tracking-wider text-slate-400">
                    Environment
                  </p>
                  <p className="mt-1 text-sm font-semibold text-slate-100">
                    {health.environment}
                  </p>
                </div>
              </div>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}
