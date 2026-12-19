import { Building2, Check, Home, User, Zap } from 'lucide-react';

const ROLE_PRESETS = [
  {
    accountType: 'individual',
    label: 'Individual',
    sub: 'Personal',
    name: 'Alex Rivera',
    email: 'individual@ecotrack.app',
    password: 'DemoEcoTrack123!',
    icon: User,
  },
  {
    accountType: 'household',
    label: 'Household',
    sub: 'Family',
    name: 'Maya Patel',
    email: 'household@ecotrack.app',
    password: 'DemoEcoTrack123!',
    icon: Home,
  },
  {
    accountType: 'business',
    label: 'Business',
    sub: 'Team',
    name: 'GreenLeaf Studio',
    email: 'business@ecotrack.app',
    password: 'DemoEcoTrack123!',
    icon: Building2,
  },
];

/**
 * Modern 1-click role quick-fill bar shared by LoginPage and RegisterPage.
 */
export default function RoleQuickFill({
  title = 'Quick Fill Demo Role',
  selectedEmail,
  onSelect,
}) {
  return (
    <div className="mt-4">
      <div className="mb-2 flex items-center justify-between">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-emerald-200/85">
          <Zap className="h-3 w-3 text-emerald-400" aria-hidden="true" />
          {title}
        </span>
        <span className="text-[10px] font-medium text-emerald-300/70">
          1-click fill
        </span>
      </div>

      <div className="grid grid-cols-3 gap-2">
        {ROLE_PRESETS.map((preset) => {
          const Icon = preset.icon;
          const isSelected = selectedEmail === preset.email;

          return (
            <button
              key={preset.accountType}
              type="button"
              onClick={() => onSelect(preset)}
              className={`group relative flex flex-col items-center rounded-2xl border px-2 py-2.5 text-center transition-all duration-200 hover:-translate-y-0.5 ${
                isSelected
                  ? 'border-emerald-400/60 bg-emerald-500/25 text-white shadow-sm ring-2 ring-emerald-400/20'
                  : 'border-white/15 bg-white/5 text-emerald-100 hover:border-emerald-400/40 hover:bg-white/10'
              }`}
            >
              <div
                className={`flex h-7 w-7 items-center justify-center rounded-xl transition-colors ${
                  isSelected
                    ? 'bg-emerald-500 text-white'
                    : 'bg-emerald-400/20 text-emerald-200 group-hover:bg-emerald-500 group-hover:text-white'
                }`}
              >
                {isSelected ? (
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                )}
              </div>
              <span className="mt-1.5 text-xs font-semibold leading-none">
                {preset.label}
              </span>
              <span className="mt-0.5 text-[10px] text-emerald-200/70">
                {preset.sub}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
