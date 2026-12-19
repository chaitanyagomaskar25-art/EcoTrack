import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  Bot,
  Calculator,
  ClipboardList,
  LayoutDashboard,
  LogOut,
  Menu,
  Recycle,
  Settings,
  Sliders,
  Sparkles,
  Target,
  Trophy,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import BrandLogo from '../ui/BrandLogo.jsx';
import Badge from '../ui/Badge.jsx';
import ForestBackground from '../ui/ForestBackground.jsx';
import FloatingEcoAssistant from '../ui/FloatingEcoAssistant.jsx';
import { useAuth } from '../../context/AuthContext.jsx';

const NAV_GROUPS = [
  {
    label: 'Overview',
    items: [
      { to: '/app/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    ],
  },
  {
    label: 'Measurement & Logs',
    items: [
      { to: '/app/calculator', label: 'Carbon Calculator', icon: Calculator },
      { to: '/app/activities', label: 'Activity Tracker', icon: ClipboardList },
      { to: '/app/waste', label: 'Waste Management', icon: Recycle },
    ],
  },
  {
    label: 'Intelligence & Habits',
    items: [
      { to: '/app/simulator', label: 'Carbon Simulator', icon: Sliders },
      { to: '/app/coach', label: 'AI Eco Coach', icon: Bot },
      { to: '/app/goals', label: 'Goals', icon: Target },
      { to: '/app/challenges', label: 'Challenges', icon: Trophy },
    ],
  },
  {
    label: 'Account',
    items: [{ to: '/app/settings', label: 'Profile & Settings', icon: Settings }],
  },
];

const MOBILE_BAR_ITEMS = [
  { to: '/app/dashboard', label: 'Home', icon: LayoutDashboard },
  { to: '/app/activities', label: 'Track', icon: ClipboardList },
  { to: '/app/calculator', label: 'Calc', icon: Calculator },
  { to: '/app/coach', label: 'Coach', icon: Bot },
];

/**
 * Seamless 2-period vertical wave extending from the right edge of the sidebar.
 */
const SIDEBAR_WAVE_PRIMARY =
  'M0,0 L0,2000 L45,2000 C110,1917 5,1833 45,1750 C110,1667 5,1583 45,1500 C110,1417 5,1333 45,1250 C110,1167 5,1083 45,1000 C110,917 5,833 45,750 C110,667 5,583 45,500 C110,417 5,333 45,250 C110,167 5,83 45,0 Z';

const SIDEBAR_WAVE_ACCENT =
  'M0,0 L0,2000 L68,2000 C135,1917 20,1833 68,1750 C135,1667 20,1583 68,1500 C135,1417 20,1333 68,1250 C135,1167 20,1083 68,1000 C135,917 20,833 68,750 C135,667 20,583 68,500 C135,417 20,333 68,250 C135,167 20,83 68,0 Z';

function getInitials(name) {
  if (!name) return 'ET';
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');
}

function SidebarNav({ onNavigate }) {
  return (
    <nav
      aria-label="Workspace navigation"
      className="flex-1 space-y-5 overflow-y-auto px-3.5 py-5"
    >
      {NAV_GROUPS.map((group) => (
        <div key={group.label}>
          <p className="mb-1.5 px-3 text-[10px] font-semibold uppercase tracking-widest text-emerald-300/60">
            {group.label}
          </p>
          <div className="space-y-1">
            {group.items.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                onClick={onNavigate}
                className={({ isActive }) =>
                  `group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-150 ${
                    isActive
                      ? 'bg-gradient-to-r from-[#059669] to-emerald-500 text-white shadow-md shadow-emerald-950/30'
                      : 'text-emerald-100/80 hover:bg-white/10 hover:text-white'
                  }`
                }
              >
                <Icon className="h-4 w-4 shrink-0 transition-transform group-hover:scale-105" aria-hidden="true" />
                <span className="truncate">{label}</span>
              </NavLink>
            ))}
          </div>
        </div>
      ))}
    </nav>
  );
}

function SidebarFooter({ user, onLogout }) {
  return (
    <div className="border-t border-white/10 p-3.5">
      <div className="mb-2.5 flex items-center gap-2.5 rounded-2xl border border-white/10 bg-white/5 px-3 py-2.5">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400/30 to-emerald-600/30 text-xs font-bold text-emerald-100 ring-1 ring-emerald-400/40">
          {getInitials(user?.name)}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-xs font-semibold text-white">
            {user?.name || 'Account'}
          </p>
          <p className="truncate text-[11px] capitalize text-emerald-300/80">
            {user?.accountType || 'individual'} role
          </p>
        </div>
      </div>
      <button
        type="button"
        onClick={onLogout}
        className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-emerald-100/80 transition hover:bg-rose-500/20 hover:text-rose-200"
      >
        <LogOut className="h-4 w-4" aria-hidden="true" />
        <span>Sign out</span>
      </button>
    </div>
  );
}

export default function AppShell() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    toast.success('Signed out');
    navigate('/login', { replace: true });
  };

  return (
    <div className="relative min-h-screen text-slate-900">
      <ForestBackground />

      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-[#14532D] focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-white"
      >
        Skip to main content
      </a>

      {/* Desktop Forest Sidebar + Live Wavy Right Edge */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:flex lg:w-64 lg:flex-col lg:bg-[#052e16]/90 lg:text-white lg:backdrop-blur-xl">
        <div className="flex h-16 items-center justify-between border-b border-white/10 px-5">
          <BrandLogo to="/" dark />
          <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/25 bg-emerald-400/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-200">
            <Sparkles className="h-2.5 w-2.5" aria-hidden="true" />
            Live
          </span>
        </div>
        <SidebarNav />
        <SidebarFooter user={user} onLogout={handleLogout} />
      </aside>

      {/* Static Wavy Divider on Right Edge of Sidebar */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-y-0 left-64 z-30 hidden w-8 overflow-hidden lg:block"
      >
        <svg
          viewBox="0 0 140 2000"
          preserveAspectRatio="none"
          className="h-full w-full"
        >
          <path
            d={SIDEBAR_WAVE_ACCENT}
            fill="#34D399"
            fillOpacity="0.22"
          />
          <path
            d={SIDEBAR_WAVE_PRIMARY}
            fill="#052e16"
            fillOpacity="0.9"
          />
        </svg>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Navigation menu"
        >
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="fixed inset-y-0 left-0 z-50 flex w-72 flex-col bg-[#052e16]/95 text-white shadow-2xl backdrop-blur-xl">
            <div className="flex h-16 items-center justify-between border-b border-white/10 px-5">
              <BrandLogo to="/" dark />
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Close navigation menu"
                className="rounded-lg p-1.5 text-emerald-200 hover:bg-white/10"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
            <SidebarNav onNavigate={() => setMobileOpen(false)} />
            <SidebarFooter user={user} onLogout={handleLogout} />
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="relative z-10 flex min-h-screen flex-col pb-20 lg:pb-0 lg:pl-72">
        <main id="main-content" className="flex-1 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
          <div className="mx-auto max-w-6xl">
            <Outlet />
          </div>
        </main>
      </div>

      {/* Always-on Floating AI Eco Assistant (bottom right) */}
      <FloatingEcoAssistant />

      {/* Mobile Bottom Quick-Nav Bar */}
      <nav
        aria-label="Mobile quick navigation"
        className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-around border-t border-emerald-400/25 bg-slate-950/85 px-2 py-2 backdrop-blur-xl lg:hidden"
      >
        {MOBILE_BAR_ITEMS.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              `flex flex-col items-center gap-0.5 rounded-xl px-3 py-1 text-[11px] font-medium transition ${
                isActive ? 'text-emerald-300' : 'text-emerald-100/75 hover:text-white'
              }`
            }
          >
            <Icon className="h-5 w-5" aria-hidden="true" />
            <span>{label}</span>
          </NavLink>
        ))}
        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          className="flex flex-col items-center gap-0.5 rounded-xl px-3 py-1 text-[11px] font-medium text-emerald-100/75 hover:text-white"
        >
          <Menu className="h-5 w-5" aria-hidden="true" />
          <span>More</span>
        </button>
      </nav>
    </div>
  );
}
