import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowDownRight,
  ArrowUpRight,
  BookmarkPlus,
  Info,
  Minus,
  Play,
  Sliders,
  Trash2,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import toast from 'react-hot-toast';
import PageHeader from '../../components/ui/PageHeader.jsx';
import Badge from '../../components/ui/Badge.jsx';
import Button from '../../components/ui/Button.jsx';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '../../components/ui/Card.jsx';
import EmptyState from '../../components/ui/EmptyState.jsx';
import ConfirmDialog from '../../components/ui/ConfirmDialog.jsx';
import {
  deleteSimulationScenario,
  fetchActivities,
  fetchSimulationScenarios,
  runCarbonSimulation,
  saveSimulationScenario,
} from '../../lib/api.js';

const CATEGORY_OPTIONS = {
  transportation: {
    label: 'Transportation',
    activities: [
      { value: 'car', label: 'Car' },
      { value: 'motorcycle', label: 'Motorcycle' },
      { value: 'bus', label: 'Bus' },
      { value: 'train', label: 'Train' },
    ],
    units: ['km'],
  },
  electricity: {
    label: 'Electricity',
    activities: [{ value: 'grid_electricity', label: 'Grid Electricity' }],
    units: ['kWh'],
  },
  fuel: {
    label: 'Fuel (LPG)',
    activities: [{ value: 'lpg', label: 'LPG' }],
    units: ['kg', 'litre'],
  },
  waste: {
    label: 'Waste',
    activities: [{ value: 'municipal_waste', label: 'Municipal Waste' }],
    units: ['kg'],
  },
};

const TREATMENT_METHODS = ['landfill', 'recycling', 'composting', 'incineration'];
const REGIONS = ['GLOBAL', 'US', 'UK', 'IN'];

const DEFAULT_BASELINE = {
  category: 'transportation',
  activityType: 'car',
  treatmentMethod: 'landfill',
  quantity: '20',
  frequency: '20',
  inputUnit: 'km',
  region: 'GLOBAL',
};

const DEFAULT_SIMULATED = {
  category: 'transportation',
  activityType: 'train',
  treatmentMethod: 'recycling',
  quantity: '20',
  frequency: '20',
  inputUnit: 'km',
  region: 'GLOBAL',
};

function LegFields({ title, idPrefix, leg, onChange }) {
  const cfg = CATEGORY_OPTIONS[leg.category];

  const handleCatChange = (nextCat) => {
    const nextCfg = CATEGORY_OPTIONS[nextCat];
    onChange({
      ...leg,
      category: nextCat,
      activityType: nextCfg.activities[0].value,
      inputUnit: nextCfg.units[0],
    });
  };

  return (
    <div className="space-y-3 rounded-2xl border border-white/15 bg-[#031d0f]/55/60 p-4">
      <h3 className="text-sm font-semibold text-emerald-200">{title}</h3>

      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label htmlFor={`${idPrefix}-cat`} className="block text-xs font-medium text-emerald-200/80">
            Category
          </label>
          <select
            id={`${idPrefix}-cat`}
            value={leg.category}
            onChange={(e) => handleCatChange(e.target.value)}
            className="mt-1 w-full rounded-xl border border-white/15 bg-[#031d0f]/60 px-3 py-2 text-sm focus:border-[#059669] focus:outline-none"
          >
            {Object.entries(CATEGORY_OPTIONS).map(([k, v]) => (
              <option key={k} value={k}>
                {v.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor={`${idPrefix}-act`} className="block text-xs font-medium text-emerald-200/80">
            Activity / Mode
          </label>
          <select
            id={`${idPrefix}-act`}
            value={leg.activityType}
            onChange={(e) => onChange({ ...leg, activityType: e.target.value })}
            className="mt-1 w-full rounded-xl border border-white/15 bg-[#031d0f]/60 px-3 py-2 text-sm focus:border-[#059669] focus:outline-none"
          >
            {cfg.activities.map((a) => (
              <option key={a.value} value={a.value}>
                {a.label}
              </option>
            ))}
          </select>
        </div>

        {leg.category === 'waste' && (
          <div className="sm:col-span-2">
            <label htmlFor={`${idPrefix}-treat`} className="block text-xs font-medium text-emerald-200/80">
              Treatment pathway
            </label>
            <select
              id={`${idPrefix}-treat`}
              value={leg.treatmentMethod}
              onChange={(e) => onChange({ ...leg, treatmentMethod: e.target.value })}
              className="mt-1 w-full rounded-xl border border-white/15 bg-[#031d0f]/60 px-3 py-2 text-sm capitalize focus:border-[#059669] focus:outline-none"
            >
              {TREATMENT_METHODS.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>
        )}

        <div>
          <label htmlFor={`${idPrefix}-qty`} className="block text-xs font-medium text-emerald-200/80">
            Quantity ({leg.inputUnit})
          </label>
          <input
            id={`${idPrefix}-qty`}
            type="number"
            min="0.0001"
            step="any"
            required
            value={leg.quantity}
            onChange={(e) => onChange({ ...leg, quantity: e.target.value })}
            className="mt-1 w-full rounded-xl border border-white/15 bg-[#031d0f]/60 px-3 py-2 text-sm focus:border-[#059669] focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor={`${idPrefix}-freq`} className="block text-xs font-medium text-emerald-200/80">
            Frequency (multiplier)
          </label>
          <input
            id={`${idPrefix}-freq`}
            type="number"
            min="0.1"
            step="any"
            required
            value={leg.frequency}
            onChange={(e) => onChange({ ...leg, frequency: e.target.value })}
            className="mt-1 w-full rounded-xl border border-white/15 bg-[#031d0f]/60 px-3 py-2 text-sm focus:border-[#059669] focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor={`${idPrefix}-unit`} className="block text-xs font-medium text-emerald-200/80">
            Unit
          </label>
          <select
            id={`${idPrefix}-unit`}
            value={leg.inputUnit}
            onChange={(e) => onChange({ ...leg, inputUnit: e.target.value })}
            className="mt-1 w-full rounded-xl border border-white/15 bg-[#031d0f]/60 px-3 py-2 text-sm focus:border-[#059669] focus:outline-none"
          >
            {cfg.units.map((u) => (
              <option key={u} value={u}>
                {u}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor={`${idPrefix}-region`} className="block text-xs font-medium text-emerald-200/80">
            Region
          </label>
          <select
            id={`${idPrefix}-region`}
            value={leg.region}
            onChange={(e) => onChange({ ...leg, region: e.target.value })}
            className="mt-1 w-full rounded-xl border border-white/15 bg-[#031d0f]/60 px-3 py-2 text-sm focus:border-[#059669] focus:outline-none"
          >
            {REGIONS.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
        </div>
      </div>
    </div>
  );
}

function serializeLeg(leg) {
  return {
    category: leg.category,
    activityType: leg.activityType,
    quantity: Number(leg.quantity),
    frequency: Number(leg.frequency),
    inputUnit: leg.inputUnit,
    region: leg.region,
    ...(leg.category === 'waste' ? { treatmentMethod: leg.treatmentMethod } : {}),
  };
}

export default function SimulatorPage() {
  const [activities, setActivities] = useState([]);
  const [selectedActivityId, setSelectedActivityId] = useState('');
  const [baseline, setBaseline] = useState(DEFAULT_BASELINE);
  const [simulated, setSimulated] = useState(DEFAULT_SIMULATED);

  const [running, setRunning] = useState(false);
  const [simError, setSimError] = useState('');
  const [simulation, setSimulation] = useState(null);

  const [scenarioName, setScenarioName] = useState('');
  const [saving, setSaving] = useState(false);
  const [scenarios, setScenarios] = useState([]);
  const [loadingScenarios, setLoadingScenarios] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadInitialData = useCallback(async () => {
    setLoadingScenarios(true);
    try {
      const [actRes, scenRes] = await Promise.all([
        fetchActivities({ limit: 50 }),
        fetchSimulationScenarios(),
      ]);
      setActivities(actRes.activities || []);
      setScenarios(scenRes.scenarios || []);
    } catch {
      // Non-fatal: user can still build hypothetical scenarios
    } finally {
      setLoadingScenarios(false);
    }
  }, []);

  useEffect(() => {
    loadInitialData();
  }, [loadInitialData]);

  const handleSelectExistingActivity = (actId) => {
    setSelectedActivityId(actId);
    if (!actId) return;
    const found = activities.find((a) => a.id === actId);
    if (!found) return;

    const baseLeg = {
      category: found.category,
      activityType: found.activityType,
      treatmentMethod: found.treatmentMethod || 'landfill',
      quantity: String(found.quantity),
      frequency: '1',
      inputUnit: found.inputUnit,
      region: found.region || 'GLOBAL',
    };
    setBaseline(baseLeg);
    setSimulated({ ...baseLeg });
    setSimulation(null);
  };

  const handleRunSimulation = async (e) => {
    e.preventDefault();
    setSimError('');
    setRunning(true);
    try {
      const res = await runCarbonSimulation({
        baseline: serializeLeg(baseline),
        simulated: serializeLeg(simulated),
      });
      setSimulation(res.simulation);
    } catch (err) {
      const details = err.response?.data?.details;
      const msg = Array.isArray(details)
        ? details.map((d) => d.message).join('. ')
        : err.response?.data?.message || 'Simulation failed.';
      setSimError(msg);
      setSimulation(null);
    } finally {
      setRunning(false);
    }
  };

  const handleSaveScenario = async (e) => {
    e.preventDefault();
    if (!scenarioName.trim()) {
      toast.error('Please enter a name for this scenario');
      return;
    }
    setSaving(true);
    try {
      await saveSimulationScenario({
        name: scenarioName.trim(),
        sourceActivityId: selectedActivityId || null,
        baseline: serializeLeg(baseline),
        simulated: serializeLeg(simulated),
      });
      toast.success('Scenario saved');
      setScenarioName('');
      const scenRes = await fetchSimulationScenarios();
      setScenarios(scenRes.scenarios || []);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save scenario');
    } finally {
      setSaving(false);
    }
  };

  const handleLoadScenario = (scen) => {
    setSelectedActivityId(scen.sourceActivityId || '');
    setBaseline({
      category: scen.baseline.category,
      activityType: scen.baseline.activityType,
      treatmentMethod: scen.baseline.treatmentMethod || 'landfill',
      quantity: String(scen.baseline.quantity),
      frequency: String(scen.baseline.frequency),
      inputUnit: scen.baseline.inputUnit,
      region: scen.baseline.region,
    });
    setSimulated({
      category: scen.simulated.category,
      activityType: scen.simulated.activityType,
      treatmentMethod: scen.simulated.treatmentMethod || 'recycling',
      quantity: String(scen.simulated.quantity),
      frequency: String(scen.simulated.frequency),
      inputUnit: scen.simulated.inputUnit,
      region: scen.simulated.region,
    });
    toast.success(`Loaded "${scen.name}" into builder`);
  };

  const handleDeleteScenario = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteSimulationScenario(deleteTarget.id);
      toast.success('Scenario deleted');
      setDeleteTarget(null);
      setScenarios((prev) => prev.filter((s) => s.id !== deleteTarget.id));
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete scenario');
    } finally {
      setDeleting(false);
    }
  };

  const chartData = simulation
    ? [
        {
          name: 'Baseline',
          emissionsKgCO2e: simulation.comparison.baselineEmissionsKgCO2e,
        },
        {
          name: 'Simulated',
          emissionsKgCO2e: simulation.comparison.simulatedEmissionsKgCO2e,
        },
      ]
    : [];

  return (
    <div className="space-y-8">
      <PageHeader
        title="Carbon Reduction Simulator"
        description="Model what-if changes using deterministic backend emission factors—never AI arithmetic."
        badge={<Badge variant="emerald">Deterministic Estimates</Badge>}
      />

      <div
        role="note"
        className="flex items-start gap-2.5 rounded-xl border border-emerald-400/25 bg-emerald-500/15 p-3.5 text-xs text-emerald-200"
      >
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#059669]" aria-hidden="true" />
        <span>
          <strong>Estimates only:</strong> Simulated reductions represent
          projected differences if you adopt the modelled change, not realized
          or already-achieved savings.
        </span>
      </div>

      {/* Scenario Builder */}
      <Card>
        <CardHeader>
          <CardTitle>Interactive Scenario Builder</CardTitle>
          <CardDescription>
            Load an existing activity as your baseline or configure a hypothetical comparison
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleRunSimulation} className="space-y-5">
            {activities.length > 0 && (
              <div>
                <label
                  htmlFor="sim-source-activity"
                  className="block text-xs font-medium text-emerald-100"
                >
                  Optional: Load existing activity into Baseline
                </label>
                <select
                  id="sim-source-activity"
                  value={selectedActivityId}
                  onChange={(e) => handleSelectExistingActivity(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-white/15 bg-[#031d0f]/60 px-3 py-2 text-sm focus:border-[#059669] focus:outline-none sm:max-w-md"
                >
                  <option value="">— Custom hypothetical scenario —</option>
                  {activities.map((a) => (
                    <option key={a.id} value={a.id}>
                      {new Date(a.activityDate).toLocaleDateString()} · {a.category} (
                      {a.activityType}) · {a.quantity} {a.inputUnit} ({a.emissionsKgCO2e} kg)
                    </option>
                  ))}
                </select>
              </div>
            )}

            {simError && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-rose-400/30 bg-rose-950/75 p-3 text-xs text-rose-200"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{simError}</span>
              </div>
            )}

            <div className="grid items-start gap-5 lg:grid-cols-2">
              <LegFields
                title="1. Baseline Activity"
                idPrefix="sim-base"
                leg={baseline}
                onChange={setBaseline}
              />
              <LegFields
                title="2. Simulated Change"
                idPrefix="sim-next"
                leg={simulated}
                onChange={setSimulated}
              />
            </div>

            <div className="flex justify-end">
              <Button type="submit" variant="primary" disabled={running}>
                <Play className="h-4 w-4" aria-hidden="true" />
                {running ? 'Simulating...' : 'Run Simulation'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Comparison Results */}
      {simulation && (
        <div className="space-y-6">
          <div className="grid gap-4 md:grid-cols-3">
            <Card>
              <CardContent className="p-5">
                <p className="text-xs font-medium uppercase tracking-wider text-emerald-200/70">
                  Estimated Baseline
                </p>
                <p className="mt-2 text-2xl font-bold text-white">
                  {simulation.comparison.baselineEmissionsKgCO2e}{' '}
                  <span className="text-xs font-medium text-emerald-200/70">kg CO₂e</span>
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-5">
                <p className="text-xs font-medium uppercase tracking-wider text-emerald-200/70">
                  Estimated Simulated
                </p>
                <p className="mt-2 text-2xl font-bold text-emerald-200">
                  {simulation.comparison.simulatedEmissionsKgCO2e}{' '}
                  <span className="text-xs font-medium text-emerald-200/70">kg CO₂e</span>
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-5">
                <p className="text-xs font-medium uppercase tracking-wider text-emerald-200/70">
                  Projected Difference
                </p>
                <div className="mt-2 flex items-center gap-2">
                  {simulation.comparison.outcome === 'reduction' && (
                    <ArrowDownRight className="h-5 w-5 text-[#059669]" aria-hidden="true" />
                  )}
                  {simulation.comparison.outcome === 'increase' && (
                    <ArrowUpRight className="h-5 w-5 text-rose-300" aria-hidden="true" />
                  )}
                  {simulation.comparison.outcome === 'no_change' && (
                    <Minus className="h-5 w-5 text-emerald-200/70" aria-hidden="true" />
                  )}
                  <span
                    className={`text-2xl font-bold ${
                      simulation.comparison.outcome === 'reduction'
                        ? 'text-[#059669]'
                        : simulation.comparison.outcome === 'increase'
                        ? 'text-rose-300'
                        : 'text-emerald-100'
                    }`}
                  >
                    {simulation.comparison.outcome === 'reduction'
                      ? `-${simulation.comparison.estimatedReductionKgCO2e}`
                      : simulation.comparison.outcome === 'increase'
                      ? `+${Math.abs(simulation.comparison.estimatedReductionKgCO2e)}`
                      : '0'}{' '}
                    <span className="text-xs font-medium">kg CO₂e</span>
                  </span>
                </div>
                <p className="mt-1 text-xs text-emerald-200/70">
                  {simulation.comparison.outcome === 'reduction'
                    ? `Estimated ${simulation.comparison.reductionPercent}% reduction`
                    : simulation.comparison.outcome === 'increase'
                    ? `Estimated ${Math.abs(simulation.comparison.reductionPercent)}% increase`
                    : 'No change (0%)'}
                </p>
              </CardContent>
            </Card>
          </div>

          <div className="grid items-start gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Baseline vs Simulated Comparison</CardTitle>
                <CardDescription>Projected kg CO₂e comparison</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="h-64 w-full" role="img" aria-label="Baseline vs simulated emissions bar chart">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
                      <XAxis
                        dataKey="name"
                        tick={{ fontSize: 12, fill: '#a7f3d0' }}
                        axisLine={{ stroke: 'rgba(255,255,255,0.2)' }}
                      />
                      <YAxis
                        tick={{ fontSize: 12, fill: '#a7f3d0' }}
                        axisLine={{ stroke: 'rgba(255,255,255,0.2)' }}
                        unit=" kg"
                      />
                      <Tooltip
                        cursor={{ fill: 'rgba(16, 185, 129, 0.12)' }}
                        formatter={(v) => [`${v} kg CO₂e`, 'Projected']}
                        contentStyle={{
                          backgroundColor: '#031d0f',
                          borderRadius: '12px',
                          borderColor: 'rgba(52, 211, 153, 0.35)',
                          color: '#ecfdf5',
                          fontSize: '12px',
                        }}
                        itemStyle={{ color: '#6ee7b7' }}
                        labelStyle={{ color: '#ffffff', fontWeight: 600 }}
                      />
                      <Bar dataKey="emissionsKgCO2e" radius={[10, 10, 0, 0]}>
                        <Cell fill="#10B981" />
                        <Cell fill="#34D399" />
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Assumptions &amp; Factor Sources</CardTitle>
                <CardDescription>
                  Save this scenario or review calculation provenance
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <ul className="space-y-2 text-xs text-emerald-200/80">
                  {simulation.assumptions.map((note) => (
                    <li key={note} className="rounded-lg bg-[#031d0f]/55 p-2.5">
                      {note}
                    </li>
                  ))}
                </ul>

                <div className="text-xs text-emerald-200/70">
                  <p>
                    <strong>Baseline source:</strong>{' '}
                    {simulation.baseline.calculation.factor.sourceName} (
                    {simulation.baseline.calculation.factor.sourceYear})
                  </p>
                  <p className="mt-1">
                    <strong>Simulated source:</strong>{' '}
                    {simulation.simulated.calculation.factor.sourceName} (
                    {simulation.simulated.calculation.factor.sourceYear})
                  </p>
                </div>

                <form onSubmit={handleSaveScenario} className="flex gap-2 pt-2">
                  <label htmlFor="save-scen-name" className="sr-only">
                    Scenario name
                  </label>
                  <input
                    id="save-scen-name"
                    type="text"
                    required
                    minLength={2}
                    value={scenarioName}
                    onChange={(e) => setScenarioName(e.target.value)}
                    placeholder="Name this scenario (e.g. Car to Rail)"
                    className="flex-1 rounded-xl border border-white/15 bg-[#031d0f]/60 px-3 py-2 text-sm focus:border-[#059669] focus:outline-none"
                  />
                  <Button type="submit" variant="secondary" disabled={saving}>
                    <BookmarkPlus className="h-4 w-4" aria-hidden="true" />
                    {saving ? 'Saving...' : 'Save'}
                  </Button>
                </form>
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      {/* Saved Scenarios */}
      <Card>
        <CardHeader>
          <CardTitle>Saved Scenarios</CardTitle>
          <CardDescription>
            Persisted what-if comparisons stored in MongoDB
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loadingScenarios ? (
            <p className="py-6 text-center text-sm text-emerald-200/70">
              Loading saved scenarios...
            </p>
          ) : scenarios.length === 0 ? (
            <EmptyState
              icon={Sliders}
              title="No saved scenarios yet"
              description="Run a simulation above and save it to compare reduction ideas over time."
              statusLabel="Empty"
            />
          ) : (
            <div className="divide-y divide-white/10">
              {scenarios.map((scen) => (
                <div
                  key={scen.id}
                  className="flex flex-wrap items-center justify-between gap-4 py-3.5 text-sm"
                >
                  <div>
                    <p className="font-semibold text-white">{scen.name}</p>
                    <p className="mt-0.5 text-xs text-emerald-200/70">
                      Baseline: {scen.comparison.baselineEmissionsKgCO2e} kg &rarr;
                      Simulated: {scen.comparison.simulatedEmissionsKgCO2e} kg (
                      {scen.comparison.outcome === 'reduction'
                        ? `-${scen.comparison.estimatedReductionKgCO2e} kg / -${scen.comparison.reductionPercent}%`
                        : scen.comparison.outcome === 'increase'
                        ? `+${Math.abs(scen.comparison.estimatedReductionKgCO2e)} kg / +${Math.abs(scen.comparison.reductionPercent)}%`
                        : '0% change'}
                      )
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleLoadScenario(scen)}
                    >
                      Load
                    </Button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(scen)}
                      aria-label={`Delete scenario ${scen.name}`}
                      className="rounded-lg p-1.5 text-emerald-200/55 hover:bg-rose-950/75 hover:text-rose-300"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete saved scenario?"
        description="This will permanently remove this scenario from your saved list."
        loading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDeleteScenario}
      />
    </div>
  );
}
