import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  Building2,
  Eye,
  EyeOff,
  Home,
  Lock,
  Mail,
  ShieldCheck,
  Sparkles,
  User,
} from 'lucide-react';
import toast from 'react-hot-toast';
import AuthSplitLayout from '../../components/layout/AuthSplitLayout.jsx';
import RoleQuickFill from '../../components/auth/RoleQuickFill.jsx';
import { useAuth } from '../../context/AuthContext.jsx';

const ACCOUNT_TYPES = [
  { value: 'individual', label: 'Individual', icon: User },
  { value: 'household', label: 'Household', icon: Home },
  { value: 'business', label: 'Business', icon: Building2 },
];

const HIGHLIGHTS = [
  'Track travel, electricity, fuel & waste in one place',
  'Compare what-if reductions with the Simulator',
  'Set activity-backed goals & earn habit badges',
];

export default function RegisterPage() {
  const { register, isAuthenticated, loading: authLoading } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [accountType, setAccountType] = useState('individual');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (!authLoading && isAuthenticated) {
    return <Navigate to="/app/dashboard" replace />;
  }

  const passwordScore =
    password.length === 0
      ? 0
      : password.length < 8
      ? 1
      : password.length < 12
      ? 2
      : 3;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      await register({ name, email, password, accountType });
      toast.success('Welcome to EcoTrack!');
      navigate('/app/dashboard', { replace: true });
    } catch (err) {
      const apiDetails = err.response?.data?.details;
      const detailMessage = Array.isArray(apiDetails)
        ? apiDetails.map((d) => d.message).join('. ')
        : '';
      setError(
        detailMessage ||
          err.response?.data?.message ||
          'Unable to create account. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthSplitLayout
      headline="Build your"
      accentText="sustainability baseline."
      subtitle="Create your free EcoTrack account to measure your carbon footprint with documented emission factors."
      highlights={HIGHLIGHTS}
    >
      {/* Mode Switcher */}
      <div className="mb-6 grid grid-cols-2 rounded-2xl bg-white/10 p-1 text-xs font-semibold">
        <Link
          to="/login"
          className="rounded-xl py-2 text-center text-emerald-100 transition hover:bg-white/10"
        >
          Sign In
        </Link>
        <span className="rounded-xl bg-[#059669] py-2 text-center text-white shadow-sm">
          Create Account
        </span>
      </div>

      <div>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-400/15 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-200">
          <Sparkles className="h-3 w-3 text-emerald-300" aria-hidden="true" />
          Free Climate Account
        </span>
        <h2 className="mt-2.5 text-2xl font-extrabold tracking-tight text-white">
          Create your account
        </h2>
        <p className="mt-1 text-xs text-emerald-200/80 sm:text-sm">
          Start measuring and reducing your carbon footprint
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
        title="Quick Fill Sample Role"
        selectedEmail={email}
        onSelect={(preset) => {
          setName(preset.name);
          setEmail(preset.email);
          setPassword(preset.password);
          setAccountType(preset.accountType);
          setError('');
        }}
      />

      <form onSubmit={handleSubmit} className="mt-5 space-y-3.5">
        <div>
          <label
            htmlFor="register-name"
            className="block text-[11px] font-semibold uppercase tracking-wider text-emerald-200/80"
          >
            Full name
          </label>
          <div className="relative mt-1">
            <User
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-emerald-300/65"
              aria-hidden="true"
            />
            <input
              id="register-name"
              type="text"
              required
              minLength={2}
              autoComplete="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Alex Rivera"
              className="w-full rounded-xl border border-white/15 bg-slate-950/60 py-2.5 pl-10 pr-3.5 text-sm text-white placeholder:text-emerald-200/45 transition focus:border-emerald-400 focus:bg-slate-950/80 focus:outline-none focus:ring-4 focus:ring-emerald-400/15"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="register-email"
            className="block text-[11px] font-semibold uppercase tracking-wider text-emerald-200/80"
          >
            Email address
          </label>
          <div className="relative mt-1">
            <Mail
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-emerald-300/65"
              aria-hidden="true"
            />
            <input
              id="register-email"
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
          <span className="block text-[11px] font-semibold uppercase tracking-wider text-emerald-200/80">
            Account type
          </span>
          <div className="mt-1 grid grid-cols-3 gap-2">
            {ACCOUNT_TYPES.map(({ value, label, icon: Icon }) => {
              const active = accountType === value;
              return (
                <button
                  key={value}
                  type="button"
                  onClick={() => setAccountType(value)}
                  className={`flex items-center justify-center gap-1.5 rounded-xl border py-2 text-xs font-medium transition ${
                    active
                      ? 'border-emerald-400/60 bg-emerald-500/25 text-white shadow-2xs'
                      : 'border-white/15 bg-white/5 text-emerald-100/85 hover:bg-white/10'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <label
            htmlFor="register-password"
            className="block text-[11px] font-semibold uppercase tracking-wider text-emerald-200/80"
          >
            Password
          </label>
          <div className="relative mt-1">
            <Lock
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-emerald-300/65"
              aria-hidden="true"
            />
            <input
              id="register-password"
              type={showPassword ? 'text' : 'password'}
              required
              minLength={8}
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimum 8 characters"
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
          {password.length > 0 && (
            <div className="mt-2 flex items-center gap-1.5">
              {[1, 2, 3].map((level) => (
                <span
                  key={level}
                  className={`h-1 flex-1 rounded-full transition-colors ${
                    passwordScore >= level
                      ? passwordScore === 1
                        ? 'bg-amber-400'
                        : 'bg-emerald-400'
                      : 'bg-white/15'
                  }`}
                />
              ))}
              <span className="ml-1 text-[10px] font-medium text-emerald-200/75">
                {passwordScore === 1
                  ? 'Min 8 chars'
                  : passwordScore === 2
                  ? 'Good'
                  : 'Strong'}
              </span>
            </div>
          )}
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#059669] to-emerald-500 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-emerald-950/40 transition hover:from-emerald-500 hover:to-emerald-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {submitting ? 'Creating account...' : 'Create account'}
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </form>

      <div className="mt-5 flex items-center justify-center gap-2 border-t border-white/10 pt-4 text-xs text-emerald-200/75">
        <ShieldCheck className="h-4 w-4 text-emerald-400" aria-hidden="true" />
        <span>Your password is hashed with bcryptjs (12 rounds)</span>
      </div>
    </AuthSplitLayout>
  );
}
