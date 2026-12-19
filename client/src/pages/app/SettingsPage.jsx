import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  Briefcase,
  Calendar,
  Check,
  CheckCircle2,
  Copy,
  Globe,
  Home,
  Lock,
  LogOut,
  Mail,
  MapPin,
  Pencil,
  Save,
  Shield,
  ShieldCheck,
  Sparkles,
  User,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import PageHeader from '../../components/ui/PageHeader.jsx';
import Badge from '../../components/ui/Badge.jsx';
import Button from '../../components/ui/Button.jsx';
import ConfirmDialog from '../../components/ui/ConfirmDialog.jsx';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '../../components/ui/Card.jsx';
import { useAuth } from '../../context/AuthContext.jsx';

const ACCOUNT_TYPES = [
  {
    value: 'individual',
    label: 'Individual',
    description: 'Personal footprint tracking',
    icon: User,
  },
  {
    value: 'household',
    label: 'Household',
    description: 'Shared home & family energy',
    icon: Home,
  },
  {
    value: 'business',
    label: 'Small Business',
    description: 'Team & workspace operations',
    icon: Briefcase,
  },
];

function getInitials(name) {
  if (!name) return 'ET';
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');
}

function getAccountTypeMeta(type) {
  return ACCOUNT_TYPES.find((item) => item.value === type) || ACCOUNT_TYPES[0];
}

function formatLocation(location) {
  const parts = [location?.city, location?.region, location?.country]
    .map((part) => (part || '').trim())
    .filter(Boolean);
  return parts.length > 0 ? parts.join(', ') : '';
}

function formatMemberSince(dateValue) {
  if (!dateValue) return '—';
  return new Date(dateValue).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function getProfileCompletion(user) {
  const checks = [
    { label: 'Name', done: Boolean(user?.name?.trim()) },
    { label: 'Email', done: Boolean(user?.email?.trim()) },
    { label: 'Account type', done: Boolean(user?.accountType) },
    { label: 'Country', done: Boolean(user?.location?.country?.trim()) },
    { label: 'State / Region', done: Boolean(user?.location?.region?.trim()) },
    { label: 'City', done: Boolean(user?.location?.city?.trim()) },
  ];
  const completed = checks.filter((c) => c.done).length;
  const percent = Math.round((completed / checks.length) * 100);
  const missing = checks.filter((c) => !c.done).map((c) => c.label);
  return { completed, total: checks.length, percent, missing };
}

function InfoRow({ icon: Icon, label, value, muted = false, trailing = null }) {
  return (
    <div className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
      <div className="flex min-w-0 items-center gap-3">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-emerald-300/90">
          <Icon className="h-4 w-4" aria-hidden="true" />
        </span>
        <span className="truncate text-xs font-medium text-emerald-200/75 sm:text-sm">
          {label}
        </span>
      </div>
      <div className="flex min-w-0 items-center justify-end gap-2">
        <span
          className={`truncate text-right text-sm font-semibold ${
            muted ? 'italic text-emerald-200/50' : 'text-white'
          }`}
        >
          {value}
        </span>
        {trailing}
      </div>
    </div>
  );
}

function EditProfileModal({ open, initialFocus = 'name', user, onClose, onSave }) {
  const [name, setName] = useState('');
  const [accountType, setAccountType] = useState('individual');
  const [country, setCountry] = useState('');
  const [region, setRegion] = useState('');
  const [city, setCity] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const nameInputRef = useRef(null);
  const countryInputRef = useRef(null);

  useEffect(() => {
    if (open && user) {
      setName(user.name || '');
      setAccountType(user.accountType || 'individual');
      setCountry(user.location?.country || '');
      setRegion(user.location?.region || '');
      setCity(user.location?.city || '');
      setError('');

      const timer = setTimeout(() => {
        if (initialFocus === 'location') {
          countryInputRef.current?.focus();
          countryInputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        } else {
          nameInputRef.current?.focus();
        }
      }, 60);
      return () => clearTimeout(timer);
    }
    return undefined;
  }, [open, user, initialFocus]);

  useEffect(() => {
    if (!open) return undefined;

    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && !saving) {
        onClose();
      }
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, saving, onClose]);

  const isDirty = useMemo(() => {
    if (!user) return false;
    return (
      name.trim() !== (user.name || '').trim() ||
      accountType !== (user.accountType || 'individual') ||
      country.trim() !== (user.location?.country || '').trim() ||
      region.trim() !== (user.location?.region || '').trim() ||
      city.trim() !== (user.location?.city || '').trim()
    );
  }, [user, name, accountType, country, region, city]);

  if (!open) return null;

  const selectedMeta = getAccountTypeMeta(accountType);
  const canSave = !saving && isDirty && name.trim().length >= 2;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!canSave) return;

    setError('');
    setSaving(true);
    try {
      await onSave({
        name: name.trim(),
        accountType,
        location: {
          country: country.trim(),
          region: region.trim(),
          city: city.trim(),
        },
      });
      toast.success('Profile updated');
      onClose();
    } catch (err) {
      const apiDetails = err.response?.data?.details;
      const detailMessage = Array.isArray(apiDetails)
        ? apiDetails.map((d) => d.message).join('. ')
        : '';
      setError(
        detailMessage ||
          err.response?.data?.message ||
          'Failed to update profile.'
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center p-0 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="edit-profile-modal-title"
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-slate-950/75 backdrop-blur-xs transition-opacity"
        onClick={saving ? undefined : onClose}
      />

      {/* Bottom sheet on mobile, centered modal on tablet/desktop */}
      <div className="relative z-10 flex max-h-[92vh] w-full max-w-xl flex-col overflow-hidden rounded-t-3xl border border-white/15 bg-[#062a16] text-white shadow-2xl shadow-black/60 sm:max-h-[90vh] sm:rounded-3xl">
        {/* Mobile drag handle indicator */}
        <div className="flex justify-center pt-2.5 sm:hidden" aria-hidden="true">
          <span className="h-1 w-10 rounded-full bg-white/25" />
        </div>

        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-white/10 px-5 py-4 sm:px-6">
          <div>
            <h2
              id="edit-profile-modal-title"
              className="text-lg font-bold tracking-tight text-white"
            >
              Edit Profile
            </h2>
            <p className="mt-0.5 text-xs text-emerald-100/75 sm:text-sm">
              Keep your identity and regional emission factor defaults up to date.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label="Close edit profile modal"
            className="rounded-xl p-1.5 text-emerald-200/80 transition hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-emerald-400 disabled:opacity-50"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Body */}
        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
          <div className="space-y-5 overflow-y-auto px-5 py-5 sm:px-6">
            {/* Live Preview Card */}
            <div className="flex items-center gap-3.5 rounded-2xl border border-emerald-400/20 bg-gradient-to-r from-emerald-500/15 to-teal-500/10 p-3.5">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-400 to-emerald-700 text-sm font-extrabold text-white shadow-lg shadow-emerald-950/50 ring-2 ring-emerald-300/30">
                {getInitials(name || user?.name)}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-white">
                  {name.trim() || 'Your Name'}
                </p>
                <p className="truncate text-xs text-emerald-200/75">
                  {user?.email || ''}
                </p>
              </div>
              <Badge variant="emerald" className="shrink-0">
                {selectedMeta.label}
              </Badge>
            </div>

            {error && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-xl border border-rose-400/30 bg-rose-950/75 p-3.5 text-xs text-rose-200 sm:text-sm"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{error}</span>
              </div>
            )}

            {/* Identity */}
            <div className="space-y-4">
              <div>
                <label
                  htmlFor="modal-profile-name"
                  className="block text-sm font-medium text-emerald-100"
                >
                  Full name
                </label>
                <input
                  ref={nameInputRef}
                  id="modal-profile-name"
                  type="text"
                  required
                  minLength={2}
                  maxLength={80}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Enter your full name"
                  className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#031d0f]/75 px-3.5 py-2.5 text-sm text-white placeholder:text-emerald-200/50 focus:border-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-400/25"
                />
                {name.trim().length > 0 && name.trim().length < 2 && (
                  <p className="mt-1 text-[11px] text-amber-300">
                    Name must be at least 2 characters.
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="modal-profile-email"
                  className="flex items-center gap-1.5 text-sm font-medium text-emerald-100"
                >
                  Email address
                  <Lock className="h-3.5 w-3.5 text-emerald-300/60" aria-hidden="true" />
                </label>
                <input
                  id="modal-profile-email"
                  type="email"
                  disabled
                  value={user?.email || ''}
                  className="mt-1.5 w-full cursor-not-allowed rounded-xl border border-white/10 bg-[#031d0f]/50 px-3.5 py-2.5 text-sm text-emerald-200/65"
                />
                <p className="mt-1 text-[11px] text-emerald-200/60">
                  Managed by your sign-in session and cannot be edited here.
                </p>
              </div>

              <div>
                <span className="block text-sm font-medium text-emerald-100">
                  Account type
                </span>
                <div className="mt-2 grid gap-2 sm:grid-cols-3">
                  {ACCOUNT_TYPES.map((item) => {
                    const Icon = item.icon;
                    const active = accountType === item.value;
                    return (
                      <button
                        key={item.value}
                        type="button"
                        onClick={() => setAccountType(item.value)}
                        aria-pressed={active}
                        className={`relative flex items-start gap-2.5 rounded-xl border p-3 text-left transition sm:flex-col sm:gap-0 ${
                          active
                            ? 'border-emerald-400/65 bg-emerald-500/20 text-white shadow-sm shadow-emerald-950/30'
                            : 'border-white/10 bg-white/5 text-emerald-100/80 hover:border-white/25 hover:bg-white/10'
                        }`}
                      >
                        <Icon
                          className={`mt-0.5 h-4 w-4 shrink-0 sm:mt-0 ${
                            active ? 'text-emerald-300' : 'text-emerald-200/60'
                          }`}
                          aria-hidden="true"
                        />
                        <div className="min-w-0 sm:mt-2">
                          <span className="block text-xs font-semibold">
                            {item.label}
                          </span>
                          <span className="mt-0.5 block text-[11px] leading-tight text-emerald-200/65">
                            {item.description}
                          </span>
                        </div>
                        {active && (
                          <CheckCircle2
                            className="ml-auto h-4 w-4 shrink-0 text-emerald-400 sm:absolute sm:right-2.5 sm:top-2.5"
                            aria-hidden="true"
                          />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Location */}
            <div className="border-t border-white/10 pt-4">
              <p className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-emerald-300/85">
                <Globe className="h-3.5 w-3.5" aria-hidden="true" />
                Location &amp; Grid Region
              </p>
              <div className="grid gap-3.5 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label
                    htmlFor="modal-profile-country"
                    className="block text-sm font-medium text-emerald-100"
                  >
                    Country
                  </label>
                  <input
                    ref={countryInputRef}
                    id="modal-profile-country"
                    type="text"
                    maxLength={80}
                    value={country}
                    onChange={(e) => setCountry(e.target.value)}
                    placeholder="e.g. United States, India, United Kingdom"
                    className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#031d0f]/75 px-3.5 py-2.5 text-sm text-white placeholder:text-emerald-200/50 focus:border-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-400/25"
                  />
                </div>

                <div>
                  <label
                    htmlFor="modal-profile-region"
                    className="block text-sm font-medium text-emerald-100"
                  >
                    State / Region
                  </label>
                  <input
                    id="modal-profile-region"
                    type="text"
                    maxLength={80}
                    value={region}
                    onChange={(e) => setRegion(e.target.value)}
                    placeholder="e.g. California, Maharashtra"
                    className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#031d0f]/75 px-3.5 py-2.5 text-sm text-white placeholder:text-emerald-200/50 focus:border-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-400/25"
                  />
                </div>

                <div>
                  <label
                    htmlFor="modal-profile-city"
                    className="block text-sm font-medium text-emerald-100"
                  >
                    City
                  </label>
                  <input
                    id="modal-profile-city"
                    type="text"
                    maxLength={80}
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="e.g. San Francisco"
                    className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#031d0f]/75 px-3.5 py-2.5 text-sm text-white placeholder:text-emerald-200/50 focus:border-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-400/25"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Sticky Footer */}
          <div className="flex flex-col gap-3 border-t border-white/10 bg-slate-950/35 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <div className="flex items-center gap-2 text-xs">
              {isDirty ? (
                <>
                  <span className="h-2 w-2 rounded-full bg-amber-400" />
                  <span className="font-medium text-amber-200">Unsaved changes</span>
                </>
              ) : (
                <>
                  <span className="h-2 w-2 rounded-full bg-emerald-400/60" />
                  <span className="text-emerald-200/65">All changes saved</span>
                </>
              )}
            </div>

            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center">
              <Button
                variant="outline"
                size="sm"
                onClick={onClose}
                disabled={saving}
                className="min-h-[40px] w-full sm:min-h-0 sm:w-auto"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                variant="primary"
                size="sm"
                disabled={!canSave}
                className="min-h-[40px] w-full sm:min-h-0 sm:w-auto"
              >
                <Save className="h-4 w-4" aria-hidden="true" />
                {saving ? 'Saving...' : 'Save changes'}
              </Button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function SettingsPage() {
  const { user, updateProfile, logout } = useAuth();
  const navigate = useNavigate();

  const [editModal, setEditModal] = useState({ open: false, focus: 'name' });
  const [activeTab, setActiveTab] = useState('profile');
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [signOutOpen, setSignOutOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [spotlight, setSpotlight] = useState({ x: 50, y: 50, active: false });

  const accountMeta = getAccountTypeMeta(user?.accountType);
  const AccountIcon = accountMeta.icon;
  const formattedLocation = formatLocation(user?.location);
  const memberSince = formatMemberSince(user?.createdAt);
  const completion = getProfileCompletion(user);

  const ringRadius = 40;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference - (completion.percent / 100) * ringCircumference;

  const handleHeroMouseMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    setSpotlight({ x, y, active: true });
  };

  const handleHeroMouseLeave = () => {
    setSpotlight((prev) => ({ ...prev, active: false }));
  };

  const openEditModal = (focus = 'name') => {
    setEditModal({ open: true, focus });
  };

  const handleCopyEmail = async () => {
    if (!user?.email) return;
    try {
      await navigator.clipboard.writeText(user.email);
      setCopiedEmail(true);
      toast.success('Email copied');
      setTimeout(() => setCopiedEmail(false), 1800);
    } catch {
      toast.error('Unable to copy email');
    }
  };

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      await logout();
      toast.success('Signed out');
      navigate('/login', { replace: true });
    } finally {
      setSigningOut(false);
      setSignOutOpen(false);
    }
  };

  return (
    <div className="min-w-0 space-y-6 sm:space-y-8">
      <PageHeader
        title="Profile & Settings"
        description="Manage your EcoTrack identity, regional grid defaults, and active session security."
        badge={<Badge variant="mint">Active Account</Badge>}
      />

      {/* Stylish Interactive Profile Hero */}
      <section
        onMouseMove={handleHeroMouseMove}
        onMouseLeave={handleHeroMouseLeave}
        className="group/hero relative overflow-hidden rounded-3xl border border-white/15 bg-gradient-to-br from-[#072e19]/90 via-[#041f12]/90 to-[#06181f]/90 shadow-2xl shadow-black/40 backdrop-blur-xl"
      >
        {/* Cursor-following emerald spotlight */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 transition-opacity duration-500"
          style={{
            opacity: spotlight.active ? 1 : 0,
            background: `radial-gradient(520px circle at ${spotlight.x}% ${spotlight.y}%, rgba(16, 185, 129, 0.22), transparent 55%)`,
          }}
        />

        {/* Ambient decorative glows & subtle dot texture */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full bg-emerald-400/15 blur-3xl transition-transform duration-700 group-hover/hero:scale-110"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -left-16 h-64 w-64 rounded-full bg-teal-400/10 blur-3xl transition-transform duration-700 group-hover/hero:scale-110"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-[0.12] [background-image:radial-gradient(rgba(167,243,208,0.8)_1px,transparent_1px)] [background-size:20px_20px]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-emerald-300/60 to-transparent"
        />

        <div className="relative z-10 p-5 sm:p-7">
          {/* Top row: Avatar + Identity + Actions */}
          <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:gap-5">
              {/* Interactive Avatar with SVG Completion Ring */}
              <button
                type="button"
                onClick={() => openEditModal('name')}
                aria-label="Edit profile"
                title="Click to edit profile"
                className="group/avatar relative flex h-24 w-24 shrink-0 items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-emerald-400"
              >
                <svg
                  className="absolute inset-0 h-full w-full -rotate-90 drop-shadow-[0_0_8px_rgba(16,185,129,0.45)]"
                  viewBox="0 0 92 92"
                  aria-hidden="true"
                >
                  <circle
                    cx="46"
                    cy="46"
                    r={ringRadius}
                    fill="none"
                    stroke="rgba(255,255,255,0.12)"
                    strokeWidth="4"
                  />
                  <circle
                    cx="46"
                    cy="46"
                    r={ringRadius}
                    fill="none"
                    stroke="url(#profile-ring-gradient)"
                    strokeWidth="4"
                    strokeLinecap="round"
                    strokeDasharray={ringCircumference}
                    strokeDashoffset={ringOffset}
                    className="transition-all duration-700 ease-out"
                  />
                  <defs>
                    <linearGradient id="profile-ring-gradient" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#6ee7b7" />
                      <stop offset="100%" stopColor="#059669" />
                    </linearGradient>
                  </defs>
                </svg>

                <div className="relative flex h-[70px] w-[70px] items-center justify-center overflow-hidden rounded-full bg-gradient-to-br from-emerald-400 via-emerald-600 to-teal-900 text-2xl font-extrabold tracking-tight text-white shadow-inner shadow-black/30 transition-transform duration-300 group-hover/avatar:scale-105">
                  {getInitials(user?.name)}
                  <span className="absolute inset-0 flex items-center justify-center bg-slate-950/60 opacity-0 backdrop-blur-[2px] transition-opacity duration-200 group-hover/avatar:opacity-100">
                    <Pencil className="h-5 w-5 text-emerald-200" aria-hidden="true" />
                  </span>
                </div>

                {/* Live status dot */}
                <span
                  aria-hidden="true"
                  className="absolute bottom-2 right-2 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-[#041f12] ring-2 ring-[#041f12]"
                >
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.9)]" />
                </span>
              </button>

              {/* Name, role pill & quick chips */}
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2.5">
                  <h2 className="truncate text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
                    {user?.name || 'EcoTrack User'}
                  </h2>
                  <button
                    type="button"
                    onClick={() => openEditModal('name')}
                    className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/35 bg-emerald-400/15 px-3 py-0.5 text-xs font-semibold text-emerald-200 transition hover:border-emerald-300/60 hover:bg-emerald-400/25 hover:text-white"
                  >
                    <AccountIcon className="h-3 w-3" aria-hidden="true" />
                    {accountMeta.label}
                  </button>
                </div>

                {/* Interactive Email & Member-since Row */}
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCopyEmail}
                    title="Click to copy email"
                    className="inline-flex min-w-0 items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-2.5 py-1 text-xs font-medium text-emerald-100/90 transition hover:border-emerald-400/40 hover:bg-emerald-500/15 hover:text-white"
                  >
                    <Mail className="h-3.5 w-3.5 shrink-0 text-emerald-300" aria-hidden="true" />
                    <span className="truncate">{user?.email || '—'}</span>
                    {copiedEmail ? (
                      <Check className="h-3.5 w-3.5 shrink-0 text-emerald-300" aria-hidden="true" />
                    ) : (
                      <Copy className="h-3 w-3 shrink-0 text-emerald-200/60" aria-hidden="true" />
                    )}
                  </button>

                  <span className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-2.5 py-1 text-xs font-medium text-emerald-100/80">
                    <Calendar className="h-3.5 w-3.5 shrink-0 text-emerald-300" aria-hidden="true" />
                    Joined {memberSince}
                  </span>
                </div>

                <p className="mt-2 text-xs text-emerald-200/70">
                  {accountMeta.description}
                  {formattedLocation ? ` · ${formattedLocation}` : ''}
                </p>
              </div>
            </div>

            {/* Right Action Cluster */}
            <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row lg:shrink-0">
              <Button
                variant="primary"
                size="sm"
                onClick={() => openEditModal('name')}
                className="min-h-[42px] w-full shadow-lg shadow-emerald-950/50 transition-transform hover:-translate-y-0.5 sm:w-auto"
              >
                <Pencil className="h-4 w-4" aria-hidden="true" />
                Edit Profile
              </Button>
              <button
                type="button"
                onClick={() => setSignOutOpen(true)}
                aria-label="Sign out"
                title="Sign out"
                className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 px-3.5 text-xs font-semibold text-emerald-100/85 transition hover:border-rose-400/40 hover:bg-rose-500/15 hover:text-rose-200 sm:w-auto"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
                <span className="sm:hidden lg:inline">Sign out</span>
              </button>
            </div>
          </div>

          {/* Interactive Quick-Action Stat Tiles */}
          <div className="mt-6 grid gap-3 border-t border-white/10 pt-5 sm:grid-cols-3">
            {/* Tile 1: Profile Completeness */}
            <button
              type="button"
              onClick={() => openEditModal(completion.percent === 100 ? 'name' : 'location')}
              className="group/tile flex flex-col justify-between rounded-2xl border border-white/10 bg-white/[0.04] p-4 text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-emerald-400/40 hover:bg-emerald-500/10"
            >
              <div className="flex w-full items-center justify-between gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-emerald-200/70">
                  Profile Health
                </span>
                <span className="rounded-full bg-emerald-400/15 px-2 py-0.5 text-xs font-bold text-emerald-300">
                  {completion.percent}%
                </span>
              </div>
              <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#059669] to-emerald-300 transition-all duration-500"
                  style={{ width: `${completion.percent}%` }}
                />
              </div>
              <div className="mt-2 flex items-center justify-between gap-2 text-xs">
                <span className="truncate font-medium text-white">
                  {completion.percent === 100
                    ? 'All details complete'
                    : `${completion.completed}/${completion.total} fields set`}
                </span>
                <ArrowRight
                  className="h-3.5 w-3.5 shrink-0 text-emerald-300/70 transition-transform group-hover/tile:translate-x-0.5 group-hover/tile:text-emerald-200"
                  aria-hidden="true"
                />
              </div>
            </button>

            {/* Tile 2: Grid Region */}
            <button
              type="button"
              onClick={() => openEditModal('location')}
              className="group/tile flex flex-col justify-between rounded-2xl border border-white/10 bg-white/[0.04] p-4 text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-emerald-400/40 hover:bg-emerald-500/10"
            >
              <div className="flex w-full items-center justify-between gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-emerald-200/70">
                  Grid Region
                </span>
                <MapPin className="h-4 w-4 text-emerald-300/80" aria-hidden="true" />
              </div>
              <p className="mt-2 truncate text-sm font-bold text-white">
                {formattedLocation || 'Add location'}
              </p>
              <div className="mt-1 flex items-center justify-between gap-2 text-xs text-emerald-200/70">
                <span className="truncate">
                  {formattedLocation ? 'Update regional factors' : 'For accurate emissions'}
                </span>
                <ArrowRight
                  className="h-3.5 w-3.5 shrink-0 text-emerald-300/70 transition-transform group-hover/tile:translate-x-0.5 group-hover/tile:text-emerald-200"
                  aria-hidden="true"
                />
              </div>
            </button>

            {/* Tile 3: Session Security */}
            <button
              type="button"
              onClick={() => setActiveTab('security')}
              className="group/tile flex flex-col justify-between rounded-2xl border border-white/10 bg-white/[0.04] p-4 text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-emerald-400/40 hover:bg-emerald-500/10"
            >
              <div className="flex w-full items-center justify-between gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-emerald-200/70">
                  Session Security
                </span>
                <ShieldCheck className="h-4 w-4 text-emerald-300/80" aria-hidden="true" />
              </div>
              <p className="mt-2 flex items-center gap-1.5 text-sm font-bold text-white">
                <span className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_6px_rgba(52,211,153,0.9)]" />
                Protected
              </p>
              <div className="mt-1 flex items-center justify-between gap-2 text-xs text-emerald-200/70">
                <span className="truncate">HttpOnly JWT &amp; CSRF</span>
                <ArrowRight
                  className="h-3.5 w-3.5 shrink-0 text-emerald-300/70 transition-transform group-hover/tile:translate-x-0.5 group-hover/tile:text-emerald-200"
                  aria-hidden="true"
                />
              </div>
            </button>
          </div>
        </div>
      </section>

      {/* Modern Tab Switcher */}
      <div
        role="tablist"
        aria-label="Settings sections"
        className="inline-flex w-full rounded-2xl border border-white/15 bg-slate-950/45 p-1 backdrop-blur-md sm:w-auto"
      >
        {[
          { id: 'profile', label: 'Profile & Region', icon: User },
          { id: 'security', label: 'Security & Session', icon: Shield },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(tab.id)}
              className={`flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition sm:flex-initial sm:text-sm ${
                active
                  ? 'bg-gradient-to-r from-[#059669] to-emerald-500 text-white shadow-md shadow-emerald-950/40'
                  : 'text-emerald-100/75 hover:bg-white/10 hover:text-white'
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="truncate">{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      {activeTab === 'profile' ? (
        <div className="grid items-stretch gap-5 sm:gap-6 lg:grid-cols-2">
          <Card className="min-w-0">
            <CardHeader className="flex flex-row items-center justify-between gap-2 px-4 py-4 sm:px-6">
              <div className="min-w-0">
                <CardTitle className="flex items-center gap-2">
                  <User className="h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
                  Identity &amp; Role
                </CardTitle>
                <CardDescription>
                  Your display details and account classification
                </CardDescription>
              </div>
              <button
                type="button"
                onClick={() => openEditModal('name')}
                aria-label="Edit identity and role"
                className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-medium text-emerald-100 transition hover:bg-white/15"
              >
                <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                Edit
              </button>
            </CardHeader>
            <CardContent className="px-4 py-4 sm:px-6 sm:py-5">
              <div className="divide-y divide-white/10">
                <InfoRow
                  icon={User}
                  label="Full name"
                  value={user?.name || 'Not set'}
                  muted={!user?.name}
                />
                <InfoRow
                  icon={Mail}
                  label="Email"
                  value={user?.email || '—'}
                  trailing={
                    <Lock
                      className="h-3.5 w-3.5 shrink-0 text-emerald-300/60"
                      title="Email cannot be changed"
                      aria-hidden="true"
                    />
                  }
                />
                <InfoRow
                  icon={AccountIcon}
                  label="Account type"
                  value={accountMeta.label}
                />
                <InfoRow
                  icon={Calendar}
                  label="Member since"
                  value={memberSince}
                />
              </div>
            </CardContent>
          </Card>

          <Card className="min-w-0">
            <CardHeader className="flex flex-row items-center justify-between gap-2 px-4 py-4 sm:px-6">
              <div className="min-w-0">
                <CardTitle className="flex items-center gap-2">
                  <Globe className="h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
                  Location &amp; Grid Region
                </CardTitle>
                <CardDescription>
                  Selects documented regional emission factor defaults
                </CardDescription>
              </div>
              <button
                type="button"
                onClick={() => openEditModal('location')}
                aria-label="Edit location and grid region"
                className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-medium text-emerald-100 transition hover:bg-white/15"
              >
                <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                Edit
              </button>
            </CardHeader>
            <CardContent className="px-4 py-4 sm:px-6 sm:py-5">
              <div className="divide-y divide-white/10">
                <InfoRow
                  icon={Globe}
                  label="Country"
                  value={user?.location?.country || 'Not set'}
                  muted={!user?.location?.country}
                />
                <InfoRow
                  icon={MapPin}
                  label="State / Region"
                  value={user?.location?.region || 'Not set'}
                  muted={!user?.location?.region}
                />
                <InfoRow
                  icon={MapPin}
                  label="City"
                  value={user?.location?.city || 'Not set'}
                  muted={!user?.location?.city}
                />
                <InfoRow
                  icon={Sparkles}
                  label="Summary"
                  value={formattedLocation || 'Add location to localize factors'}
                  muted={!formattedLocation}
                />
              </div>
            </CardContent>
          </Card>
        </div>
      ) : (
        <div className="grid items-stretch gap-5 sm:gap-6 lg:grid-cols-12">
          <Card className="min-w-0 lg:col-span-7">
            <CardHeader className="px-4 py-4 sm:px-6">
              <CardTitle className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-emerald-400" aria-hidden="true" />
                Protection Status
              </CardTitle>
              <CardDescription>
                Active safeguards protecting your EcoTrack account session
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 px-4 py-4 sm:px-6 sm:py-5">
              <div className="flex items-start justify-between gap-3 rounded-2xl border border-emerald-400/20 bg-emerald-500/10 p-4">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-white">HttpOnly Cookie JWT</p>
                  <p className="mt-0.5 text-xs text-emerald-100/75">
                    Your session token is never exposed to JavaScript or stored in{' '}
                    <code className="rounded bg-white/10 px-1 py-0.5 text-[11px]">
                      localStorage
                    </code>
                    .
                  </p>
                </div>
                <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-emerald-400/35 bg-emerald-500/20 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-200">
                  <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                  Active
                </span>
              </div>

              <div className="flex items-start justify-between gap-3 rounded-2xl border border-emerald-400/20 bg-emerald-500/10 p-4">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-white">CSRF Token Verification</p>
                  <p className="mt-0.5 text-xs text-emerald-100/75">
                    All state-changing API requests are verified against your session CSRF cookie.
                  </p>
                </div>
                <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-emerald-400/35 bg-emerald-500/20 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-200">
                  <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                  Protected
                </span>
              </div>
            </CardContent>
          </Card>

          <Card className="min-w-0 lg:col-span-5">
            <CardHeader className="px-4 py-4 sm:px-6">
              <CardTitle className="flex items-center gap-2">
                <LogOut className="h-4 w-4 text-emerald-400" aria-hidden="true" />
                Current Session
              </CardTitle>
              <CardDescription>
                Signed in as {user?.email || 'your account'}
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col justify-between gap-4 px-4 py-4 sm:px-6 sm:py-5">
              <div className="rounded-2xl border border-white/10 bg-slate-950/35 p-4 text-xs text-emerald-100/80 sm:text-sm">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-emerald-200/70">Status</span>
                  <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-300">
                    <span className="h-2 w-2 rounded-full bg-emerald-400" />
                    Online
                  </span>
                </div>
                <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-white/10 pt-2.5">
                  <span className="text-emerald-200/70">Account created</span>
                  <span className="font-semibold text-white">{memberSince}</span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setSignOutOpen(true)}
                className="inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl border border-rose-400/35 bg-rose-500/15 px-4 py-2.5 text-sm font-semibold text-rose-200 transition hover:bg-rose-500/25 hover:text-white focus-visible:outline-2 focus-visible:outline-rose-400"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
                Sign out of this device
              </button>
            </CardContent>
          </Card>
        </div>
      )}

      <EditProfileModal
        open={editModal.open}
        initialFocus={editModal.focus}
        user={user}
        onClose={() => setEditModal((prev) => ({ ...prev, open: false }))}
        onSave={updateProfile}
      />

      <ConfirmDialog
        open={signOutOpen}
        title="Sign out?"
        description="You will be signed out of EcoTrack on this device and returned to the login page."
        confirmLabel={signingOut ? 'Signing out...' : 'Sign out'}
        onCancel={() => setSignOutOpen(false)}
        onConfirm={handleSignOut}
        loading={signingOut}
      />
    </div>
  );
}
