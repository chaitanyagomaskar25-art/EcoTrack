import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  Eye,
  EyeOff,
  Lock,
  Mail,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import toast from 'react-hot-toast';
import AuthSplitLayout from '../../components/layout/AuthSplitLayout.jsx';
import RoleQuickFill from '../../components/auth/RoleQuickFill.jsx';
import { useAuth } from '../../context/AuthContext.jsx';

const HIGHLIGHTS = [
  'Deterministic carbon math backed by stored factors',
  'HttpOnly cookie sessions with CSRF protection',
  'Real-time analytics, simulator & AI Eco Coach',
];

export default function LoginPage() {
  const { login, isAuthenticated, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from?.pathname || '/app/dashboard';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (!authLoading && isAuthenticated) {
    return <Navigate to={redirectTo} replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      await login({ email, password });
      toast.success('Signed in to EcoTrack');
      navigate(redirectTo, { replace: true });
    } catch (err) {
      const msg =
        err.response?.data?.message ||
        'Unable to sign in. Please check your credentials.';
      setError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthSplitLayout
      headline="Welcome back to"
      accentText="verifiable climate action."
      subtitle="Sign in to review your emissions breakdown, log daily activities, and model reduction scenarios."
      highlights={HIGHLIGHTS}
    >
      {/* Mode Switcher */}
      <div className="mb-6 grid grid-cols-2 rounded-2xl bg-white/10 p-1 text-xs font-semibold">
        <span className="rounded-xl bg-[#059669] py-2 text-center text-white shadow-sm">
          Sign In
        </span>
        <Link
          to="/register"
          className="rounded-xl py-2 text-center text-emerald-100 transition hover:bg-white/10"
        >
          Create Account
        </Link>
      </div>

      <div>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-400/15 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-200">
          <Sparkles className="h-3 w-3 text-emerald-300" aria-hidden="true" />
          EcoTrack Workspace
        </span>
        <h2 className="mt-2.5 text-2xl font-extrabold tracking-tight text-white">
          Sign in to continue
        </h2>
        <p className="mt-1 text-xs text-emerald-200/80 sm:text-sm">
          Access your carbon dashboard and sustainability tools
        </p>
      </div>

      {error && (
        <div
          role="alert"
          className="mt-4 flex items-start gap-2.5 rounded-xl border border-rose-400/35 bg-rose-950/75 p-3 text-xs text-rose-200"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      <RoleQuickFill
        title="Quick Fill Demo Role"
        selectedEmail={email}
        onSelect={(preset) => {
          setEmail(preset.email);
          setPassword(preset.password);
          setError('');
        }}
      />

      <form onSubmit={handleSubmit} className="mt-5 space-y-4">
        <div>
          <label
            htmlFor="login-email"
            className="block text-[11px] font-semibold uppercase tracking-wider text-emerald-200/80"
          >
            Email address
          </label>
          <div className="relative mt-1.5">
            <Mail
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-emerald-300/65"
              aria-hidden="true"
            />
            <input
              id="login-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full rounded-xl border border-white/15 bg-slate-950/60 py-2.5 pl-10 pr-3.5 text-sm text-white placeholder:text-emerald-200/45 transition focus:border-emerald-400 focus:bg-slate-950/80 focus:outline-none focus:ring-4 focus:ring-emerald-400/15"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="login-password"
            className="block text-[11px] font-semibold uppercase tracking-wider text-emerald-200/80"
          >
            Password
          </label>
          <div className="relative mt-1.5">
            <Lock
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-emerald-300/65"
              aria-hidden="true"
            />
            <input
              id="login-password"
              type={showPassword ? 'text' : 'password'}
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-xl border border-white/15 bg-slate-950/60 py-2.5 pl-10 pr-10 text-sm text-white placeholder:text-emerald-200/45 transition focus:border-emerald-400 focus:bg-slate-950/80 focus:outline-none focus:ring-4 focus:ring-emerald-400/15"
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-emerald-200/60 hover:text-white"
            >
              {showPassword ? (
                <EyeOff className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Eye className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#059669] to-emerald-500 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-emerald-950/40 transition hover:from-emerald-500 hover:to-emerald-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {submitting ? 'Signing in...' : 'Sign in'}
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </form>

      <div className="mt-6 flex items-center justify-center gap-2 border-t border-white/10 pt-4 text-xs text-emerald-200/75">
        <ShieldCheck className="h-4 w-4 text-emerald-400" aria-hidden="true" />
        <span>Protected by HttpOnly JWT &amp; CSRF security</span>
      </div>
    </AuthSplitLayout>
  );
}
