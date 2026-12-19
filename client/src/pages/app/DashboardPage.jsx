import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  AlertCircle,
  ArrowUpRight,
  BarChart3,
  Bot,
  Calculator,
  Car,
  Flame,
  Info,
  Leaf,
  PieChart,
  Plus,
  Recycle,
  Sliders,
  Target,
  Zap,
} from 'lucide-react';
import PageHeader from '../../components/ui/PageHeader.jsx';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '../../components/ui/Card.jsx';
import EmptyState from '../../components/ui/EmptyState.jsx';
import LoadingSpinner from '../../components/ui/LoadingSpinner.jsx';
import Button from '../../components/ui/Button.jsx';
import Badge from '../../components/ui/Badge.jsx';
import {
  CategoryBreakdownChart,
  EmissionsTrendChart,
} from '../../components/charts/EmissionsCharts.jsx';
import {
  fetchAnalyticsCategories,
  fetchAnalyticsSummary,
  fetchAnalyticsTrends,
} from '../../lib/api.js';

const CATEGORY_ICONS = {
  transportation: Car,
  electricity: Zap,
  fuel: Flame,
  waste: Recycle,
};

const QUICK_ACTIONS = [
  {
    to: '/app/calculator',
    label: 'Calculate CO₂e',
    sub: 'Factor-based lookup',
    icon: Calculator,
  },
  {
    to: '/app/activities',
    label: 'Log Activity',
    sub: 'Travel, power, fuel',
    icon: Plus,
  },
  {
    to: '/app/simulator',
    label: 'Run Simulation',
    sub: 'Model what-if shifts',
    icon: Sliders,
  },
  {
    to: '/app/coach',
    label: 'AI Eco Coach',
    sub: 'Weekly habit tips',
    icon: Bot,
  },
];

function getDateRangeParams(rangeKey) {
  if (rangeKey === 'all') return {};
  const days = rangeKey === '7d' ? 7 : rangeKey === '90d' ? 90 : 30;
  const end = new Date();
  const start = new Date();
  start.setDate(end.getDate() - days);
  return {
    startDate: start.toISOString().slice(0, 10),
    endDate: end.toISOString().slice(0, 10),
  };
}

function formatCategoryStat(catData) {
  if (!catData || !catData.hasData) {
    return { value: 'No data', unit: '', hint: 'No activities logged in period' };
  }
  return {
    value: catData.emissionsKgCO2e,
    unit: 'kg CO₂e',
    hint: `${catData.activityCount} ${catData.activityCount === 1 ? 'record' : 'records'} logged`,
  };
}

export default function DashboardPage() {
  const [range, setRange] = useState('30d');
  const [granularity, setGranularity] = useState('daily');

  const [summary, setSummary] = useState(null);
  const [trends, setTrends] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [trendLoading, setTrendLoading] = useState(true);
  const [error, setError] = useState('');

  const loadSummaryAndCategories = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const dateParams = getDateRangeParams(range);
      const [sumRes, catRes] = await Promise.all([
        fetchAnalyticsSummary(dateParams),
        fetchAnalyticsCategories(dateParams),
      ]);
      setSummary(sumRes.summary);
      setCategories(catRes.categories || []);
    } catch (err) {
      setError(
        err.response?.data?.message || 'Unable to load dashboard analytics.'
      );
    } finally {
      setLoading(false);
    }
  }, [range]);

  const loadTrends = useCallback(async () => {
    setTrendLoading(true);
    try {
      const dateParams = getDateRangeParams(range);
      const trendRes = await fetchAnalyticsTrends({ ...dateParams, granularity });
      setTrends(trendRes.trends || []);
    } catch (err) {
      setError(
        err.response?.data?.message || 'Unable to load emissions trend.'
      );
    } finally {
      setTrendLoading(false);
    }
  }, [range, granularity]);

  useEffect(() => {
    loadSummaryAndCategories();
  }, [loadSummaryAndCategories]);

  useEffect(() => {
    loadTrends();
  }, [loadTrends]);

  const transportStat = formatCategoryStat(summary?.byCategory?.transportation);
  const electricityStat = formatCategoryStat(summary?.byCategory?.electricity);
  const fuelStat = formatCategoryStat(summary?.byCategory?.fuel);
  const wasteStat = formatCategoryStat(summary?.byCategory?.waste);

  return (
    <div className="space-y-6 sm:space-y-8">
      <PageHeader
        title="Sustainability Dashboard"
        description="Real-time carbon footprint analytics aggregated from your persisted activity records."
        badge={<Badge variant="emerald">Live MongoDB Analytics</Badge>}
        actions={
          <>
            <label htmlFor="dash-range" className="sr-only">
              Reporting period
            </label>
            <select
              id="dash-range"
              value={range}
              onChange={(e) => setRange(e.target.value)}
              className="rounded-xl border border-white/20 bg-[#052e16]/85 px-3 py-2 text-sm font-medium text-white shadow-sm backdrop-blur-md focus:border-emerald-400 focus:outline-none"
            >
              <option value="7d">Last 7 days</option>
              <option value="30d">Last 30 days</option>
              <option value="90d">Last 90 days</option>
              <option value="all">All recorded time</option>
            </select>
            <Button variant="primary" size="md" to="/app/activities">
              <Plus className="h-4 w-4" aria-hidden="true" />
              Log Activity
            </Button>
          </>
        }
      />

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-2xl border border-rose-400/30 bg-rose-950/75 p-4 text-sm text-rose-200 backdrop-blur-md"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {!loading && summary?.coverage?.isPartialCoverage && (
        <div
          role="note"
          className="flex items-start gap-2.5 rounded-2xl border border-amber-400/30 bg-amber-950/65 p-3.5 text-xs text-amber-100 backdrop-blur-md"
        >
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" aria-hidden="true" />
          <span>
            <strong>Incomplete activity coverage:</strong>{' '}
            {summary.totalActivities === 0
              ? 'No activities have been logged in this period yet.'
              : `No records logged for ${summary.coverage.missingCategories.join(', ')} in this period. Missing categories are shown as "No data" and are not treated as zero actual emissions.`}
          </span>
        </div>
      )}

      {/* Quick Action Pills */}
      <section aria-label="Quick actions" className="flex flex-wrap items-center gap-2.5">
        {QUICK_ACTIONS.map(({ to, label, icon: Icon }) => (
          <Link
            key={to}
            to={to}
            className="group inline-flex items-center gap-2 rounded-full border border-white/15 bg-slate-950/35 px-4 py-2 text-xs font-semibold text-emerald-50 shadow-md shadow-black/20 backdrop-blur-md transition hover:border-emerald-400/50 hover:bg-emerald-500/25 hover:text-white"
          >
            <Icon className="h-3.5 w-3.5 text-emerald-300 transition-transform group-hover:scale-110" aria-hidden="true" />
            <span>{label}</span>
            <ArrowUpRight className="h-3.5 w-3.5 text-emerald-300/60 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-emerald-200" aria-hidden="true" />
          </Link>
        ))}
      </section>

      {/* Unified Emissions Telemetry Strip */}
      <section
        aria-label="Key emissions metrics"
        className="grid divide-y divide-white/10 overflow-hidden rounded-3xl border border-white/15 bg-slate-950/40 shadow-xl shadow-black/30 backdrop-blur-md sm:grid-cols-2 lg:grid-cols-5 lg:divide-x lg:divide-y-0"
      >
        <div className="bg-gradient-to-br from-emerald-500/25 via-emerald-900/20 to-transparent p-5 sm:col-span-2 lg:col-span-1">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-emerald-200">
              Total Recorded CO₂e
            </span>
            <Leaf className="h-4 w-4 text-emerald-300" aria-hidden="true" />
          </div>
          <div className="mt-2.5 flex items-baseline gap-1.5 tabular-nums">
            <span className="text-3xl font-extrabold tracking-tight text-white">
              {loading
                ? '...'
                : summary?.totalEmissionsKgCO2e !== null &&
                  summary?.totalEmissionsKgCO2e !== undefined
                ? summary.totalEmissionsKgCO2e
                : 'No data'}
            </span>
            {summary?.totalEmissionsKgCO2e !== null && !loading && (
              <span className="text-xs font-medium text-emerald-200">kg CO₂e</span>
            )}
          </div>
          <p className="mt-2 text-xs text-emerald-100/75">
            {summary
              ? `${summary.totalActivities} logs · ${summary.activeDaysCount} active days`
              : 'Loading...'}
          </p>
        </div>

        {[
          { label: 'Transportation', stat: transportStat, icon: Car },
          { label: 'Electricity', stat: electricityStat, icon: Zap },
          { label: 'Fuel (LPG)', stat: fuelStat, icon: Flame },
          { label: 'Waste', stat: wasteStat, icon: Recycle },
        ].map(({ label, stat, icon: Icon }) => (
          <div key={label} className="p-5 transition hover:bg-white/5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-emerald-200/80">
                {label}
              </span>
              <Icon className="h-4 w-4 text-emerald-300/80" aria-hidden="true" />
            </div>
            <div className="mt-2.5 flex items-baseline gap-1.5 tabular-nums">
              <span className="text-2xl font-bold tracking-tight text-white">
                {loading ? '...' : stat.value}
              </span>
              {!loading && stat.unit && (
                <span className="text-xs font-medium text-emerald-200/80">
                  {stat.unit}
                </span>
              )}
            </div>
            <p className="mt-2 text-xs text-emerald-100/70">{stat.hint}</p>
          </div>
        ))}
      </section>

      {/* Charts Row */}
      <div className="grid items-start gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <CardTitle>Emissions Trend</CardTitle>
              <CardDescription>
                Recorded kg CO₂e aggregated by {granularity === 'daily' ? 'day' : 'month'}
              </CardDescription>
            </div>
            <div className="inline-flex rounded-xl border border-white/15 bg-[#031d0f]/75 p-1 text-xs font-medium">
              <button
                type="button"
                onClick={() => setGranularity('daily')}
                className={`rounded-lg px-3 py-1 transition ${
                  granularity === 'daily'
                    ? 'bg-[#059669] text-white shadow-xs'
                    : 'text-emerald-200/75 hover:text-white'
                }`}
              >
                Daily
              </button>
              <button
                type="button"
                onClick={() => setGranularity('monthly')}
                className={`rounded-lg px-3 py-1 transition ${
                  granularity === 'monthly'
                    ? 'bg-[#059669] text-white shadow-xs'
                    : 'text-emerald-200/75 hover:text-white'
                }`}
              >
                Monthly
              </button>
            </div>
          </CardHeader>
          <CardContent>
            {trendLoading ? (
              <LoadingSpinner
                size="md"
                label="Loading trend chart..."
                className="py-16"
              />
            ) : trends.length === 0 ? (
              <EmptyState
                icon={BarChart3}
                title="No emission trend data for this period"
                description="Log travel, electricity, fuel, or waste activities to visualize your emissions over time."
                statusLabel="No Data"
              />
            ) : (
              <EmissionsTrendChart data={trends} />
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Category Breakdown</CardTitle>
            <CardDescription>Share of recorded emissions by category</CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <LoadingSpinner
                size="md"
                label="Loading breakdown..."
                className="py-16"
              />
            ) : categories.length === 0 ? (
              <EmptyState
                icon={PieChart}
                title="No category data yet"
                description="Category proportions appear once at least one activity is recorded."
                statusLabel="No Data"
              />
            ) : (
              <CategoryBreakdownChart data={categories} />
            )}
          </CardContent>
        </Card>
      </div>

      {/* Bottom Row: Recent Activities & Goals Summary */}
      <div className="grid items-start gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Recent Activities</CardTitle>
              <CardDescription>Latest recorded entries in this period</CardDescription>
            </div>
            <Button variant="ghost" size="sm" to="/app/activities">
              View all
            </Button>
          </CardHeader>
          <CardContent>
            {loading ? (
              <LoadingSpinner
                size="sm"
                label="Loading recent activities..."
                className="py-10"
              />
            ) : !summary?.recentActivities?.length ? (
              <EmptyState
                icon={Activity}
                title="No activities in this period"
                description="Record your first activity to start building your sustainability baseline."
                statusLabel="Empty"
                action={
                  <Button variant="secondary" size="sm" to="/app/activities">
                    Go to Activity Tracker
                  </Button>
                }
              />
            ) : (
              <ul className="divide-y divide-white/10">
                {summary.recentActivities.map((item) => {
                  const CatIcon = CATEGORY_ICONS[item.category] || Activity;
                  return (
                    <li
                      key={item.id}
                      className="flex items-center justify-between gap-4 py-3 text-sm"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-400/20 text-emerald-200">
                          <CatIcon className="h-4 w-4" aria-hidden="true" />
                        </div>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="truncate font-semibold capitalize text-white">
                              {item.activityType.replace('_', ' ')}
                            </span>
                            <Badge variant="mint" className="capitalize">
                              {item.category}
                            </Badge>
                          </div>
                          <p className="mt-0.5 text-xs text-emerald-200/75">
                            {new Date(item.activityDate).toLocaleDateString()} ·{' '}
                            {item.quantity} {item.inputUnit}
                          </p>
                        </div>
                      </div>
                      <span className="shrink-0 font-bold tabular-nums text-emerald-200">
                        {item.emissionsKgCO2e} kg
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Reduction Goals</CardTitle>
            <CardDescription>Carbon budget &amp; target progress</CardDescription>
          </CardHeader>
          <CardContent>
            {summary?.goalsSummary?.configured ? (
              <div className="space-y-5">
                <div className="grid grid-cols-2 divide-x divide-white/10 border-y border-white/10 py-4">
                  <div className="pr-4">
                    <p className="text-xs font-medium text-emerald-200/75">Active</p>
                    <p className="mt-1 text-3xl font-extrabold tabular-nums text-white">
                      {summary.goalsSummary.activeCount}
                    </p>
                  </div>
                  <div className="pl-5">
                    <p className="text-xs font-medium text-emerald-200">Achieved</p>
                    <p className="mt-1 text-3xl font-extrabold tabular-nums text-emerald-300">
                      {summary.goalsSummary.completedCount}
                    </p>
                  </div>
                </div>
                <Button variant="outline" size="sm" to="/app/goals" className="w-full">
                  Manage Goals
                </Button>
              </div>
            ) : (
              <EmptyState
                icon={Target}
                title="No reduction goals configured"
                description="Create a sustainability goal to track reductions against your recorded baseline."
                statusLabel="Empty"
                action={
                  <Button variant="outline" size="sm" to="/app/goals">
                    Create Goal
                  </Button>
                }
              />
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
