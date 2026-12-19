import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Pencil,
  Plus,
  Target,
  Trash2,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import PageHeader from '../../components/ui/PageHeader.jsx';
import StatCard from '../../components/ui/StatCard.jsx';
import Button from '../../components/ui/Button.jsx';
import Badge from '../../components/ui/Badge.jsx';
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
  createGoal,
  deleteGoal,
  fetchGoals,
  updateGoal,
} from '../../lib/api.js';

function daysAgoIso(days) {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d.toISOString().slice(0, 10);
}

export default function GoalsPage() {
  const [goals, setGoals] = useState([]);
  const [summary, setSummary] = useState({ totalCount: 0, activeCount: 0, completedCount: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('all');
  const [baselineStartDate, setBaselineStartDate] = useState(daysAgoIso(60));
  const [baselineEndDate, setBaselineEndDate] = useState(daysAgoIso(31));
  const [targetStartDate, setTargetStartDate] = useState(daysAgoIso(30));
  const [targetEndDate, setTargetEndDate] = useState(daysAgoIso(0));
  const [targetType, setTargetType] = useState('percentage');
  const [targetValue, setTargetValue] = useState('15');
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadGoals = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchGoals();
      setGoals(data.goals || []);
      if (data.summary) setSummary(data.summary);
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load sustainability goals.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadGoals();
  }, [loadGoals]);

  const resetForm = () => {
    setEditingId(null);
    setTitle('');
    setCategory('all');
    setBaselineStartDate(daysAgoIso(60));
    setBaselineEndDate(daysAgoIso(31));
    setTargetStartDate(daysAgoIso(30));
    setTargetEndDate(daysAgoIso(0));
    setTargetType('percentage');
    setTargetValue('15');
  };

  const openEditForm = (g) => {
    setEditingId(g.id);
    setTitle(g.title);
    setCategory(g.category);
    setBaselineStartDate(g.baselineStartDate.slice(0, 10));
    setBaselineEndDate(g.baselineEndDate.slice(0, 10));
    setTargetStartDate(g.targetStartDate.slice(0, 10));
    setTargetEndDate(g.targetEndDate.slice(0, 10));
    setTargetType(g.targetType);
    setTargetValue(String(g.targetValue));
    setShowForm(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const numVal = Number(targetValue);
    if (!Number.isFinite(numVal) || numVal <= 0) {
      toast.error('Target value must be greater than 0');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        title: title.trim(),
        category,
        baselineStartDate,
        baselineEndDate,
        targetStartDate,
        targetEndDate,
        targetType,
        targetValue: numVal,
      };
      if (editingId) {
        await updateGoal(editingId, payload);
        toast.success('Goal updated');
      } else {
        await createGoal(payload);
        toast.success('Goal created');
      }
      setShowForm(false);
      resetForm();
      await loadGoals();
    } catch (err) {
      const details = err.response?.data?.details;
      const msg = Array.isArray(details)
        ? details.map((d) => d.message).join('. ')
        : err.response?.data?.message || 'Failed to save goal';
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteGoal(deleteTarget.id);
      toast.success('Goal deleted');
      setDeleteTarget(null);
      await loadGoals();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete goal');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-8">
      <PageHeader
        title="Sustainability Goals"
        description="Set measurable carbon reduction targets tracked against your recorded activities."
        badge={<Badge variant="emerald">Activity-Backed</Badge>}
        actions={
          <Button
            variant="primary"
            onClick={() => {
              resetForm();
              setShowForm(true);
            }}
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            New Goal
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2">
        <StatCard
          label="Active Goals"
          value={summary.activeCount}
          hint="In-progress reduction targets"
          icon={Target}
        />
        <StatCard
          label="Achieved Goals"
          value={summary.completedCount}
          hint="Targets met based on recorded activity data"
          icon={CheckCircle2}
        />
      </div>

      {showForm && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="goal-modal-title"
        >
          <div
            className="fixed inset-0 bg-slate-950/40 backdrop-blur-xs"
            onClick={() => {
              setShowForm(false);
              resetForm();
            }}
          />
          <Card className="relative z-10 max-h-[90vh] w-full max-w-2xl overflow-y-auto border-white/20 bg-slate-950/55 shadow-2xl shadow-black/50 backdrop-blur-xl">
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle id="goal-modal-title">
                  {editingId ? 'Edit Goal' : 'Create Reduction Goal'}
                </CardTitle>
                <CardDescription>
                  Compare a baseline period against your target period using persisted activities
                </CardDescription>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowForm(false);
                  resetForm();
                }}
                aria-label="Close goal form"
                className="rounded-lg p-1.5 text-emerald-200/70 hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label htmlFor="goal-title" className="block text-xs font-medium text-emerald-100">
                  Goal title
                </label>
                <input
                  id="goal-title"
                  type="text"
                  required
                  minLength={2}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Cut monthly commute emissions by 20%"
                  className="mt-1 w-full rounded-xl border border-white/15 bg-[#031d0f]/60 px-3 py-2 text-sm focus:border-[#059669] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="goal-cat" className="block text-xs font-medium text-emerald-100">
                  Scope category
                </label>
                <select
                  id="goal-cat"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-white/15 bg-[#031d0f]/60 px-3 py-2 text-sm focus:border-[#059669] focus:outline-none"
                >
                  <option value="all">All Categories</option>
                  <option value="transportation">Transportation</option>
                  <option value="electricity">Electricity</option>
                  <option value="fuel">Fuel (LPG)</option>
                  <option value="waste">Waste</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label htmlFor="goal-type" className="block text-xs font-medium text-emerald-100">
                    Target type
                  </label>
                  <select
                    id="goal-type"
                    value={targetType}
                    onChange={(e) => setTargetType(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-white/15 bg-[#031d0f]/60 px-2.5 py-2 text-sm focus:border-[#059669] focus:outline-none"
                  >
                    <option value="percentage">% cut</option>
                    <option value="kgCO2e">kg CO₂e</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="goal-val" className="block text-xs font-medium text-emerald-100">
                    Value
                  </label>
                  <input
                    id="goal-val"
                    type="number"
                    min="0.01"
                    step="any"
                    required
                    value={targetValue}
                    onChange={(e) => setTargetValue(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-white/15 bg-[#031d0f]/60 px-2.5 py-2 text-sm focus:border-[#059669] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="goal-b-start" className="block text-xs font-medium text-emerald-100">
                  Baseline start
                </label>
                <input
                  id="goal-b-start"
                  type="date"
                  required
                  value={baselineStartDate}
                  onChange={(e) => setBaselineStartDate(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-white/15 bg-[#031d0f]/60 px-3 py-2 text-sm focus:border-[#059669] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="goal-b-end" className="block text-xs font-medium text-emerald-100">
                  Baseline end
                </label>
                <input
                  id="goal-b-end"
                  type="date"
                  required
                  value={baselineEndDate}
                  onChange={(e) => setBaselineEndDate(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-white/15 bg-[#031d0f]/60 px-3 py-2 text-sm focus:border-[#059669] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="goal-t-start" className="block text-xs font-medium text-emerald-100">
                  Target start
                </label>
                <input
                  id="goal-t-start"
                  type="date"
                  required
                  value={targetStartDate}
                  onChange={(e) => setTargetStartDate(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-white/15 bg-[#031d0f]/60 px-3 py-2 text-sm focus:border-[#059669] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="goal-t-end" className="block text-xs font-medium text-emerald-100">
                  Target end
                </label>
                <input
                  id="goal-t-end"
                  type="date"
                  required
                  value={targetEndDate}
                  onChange={(e) => setTargetEndDate(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-white/15 bg-[#031d0f]/60 px-3 py-2 text-sm focus:border-[#059669] focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 sm:col-span-2">
                <Button
                  variant="outline"
                  onClick={() => {
                    setShowForm(false);
                    resetForm();
                  }}
                >
                  Cancel
                </Button>
                <Button type="submit" variant="primary" disabled={saving}>
                  {saving ? 'Saving...' : editingId ? 'Update Goal' : 'Create Goal'}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
        </div>
      )}

      {loading ? (
        <Card>
          <CardContent className="py-10 text-center text-sm text-emerald-200/70">
            Loading sustainability goals...
          </CardContent>
        </Card>
      ) : error ? (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-rose-400/30 bg-rose-950/75 p-4 text-sm text-rose-200"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      ) : goals.length === 0 ? (
        <EmptyState
          icon={Target}
          title="No sustainability goals created"
          description="Create a percentage or kg CO₂e reduction goal to track your progress against recorded activities."
          statusLabel="Empty"
          action={
            <Button
              variant="primary"
              size="sm"
              onClick={() => {
                resetForm();
                setShowForm(true);
              }}
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Create First Goal
            </Button>
          }
        />
      ) : (
        <div className="grid items-start gap-4 md:grid-cols-2">
          {goals.map((g) => (
            <Card key={g.id}>
              <CardContent className="space-y-4 p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="mint" className="capitalize">
                        {g.category}
                      </Badge>
                      <Badge
                        variant={
                          g.progress.isAchieved
                            ? 'emerald'
                            : g.progress.hasSufficientData
                            ? 'neutral'
                            : 'amber'
                        }
                      >
                        {g.progress.isAchieved
                          ? 'Target Met'
                          : g.progress.hasSufficientData
                          ? 'In Progress'
                          : 'Insufficient Activity Data'}
                      </Badge>
                    </div>
                    <h2 className="mt-2 text-base font-semibold text-white">
                      {g.title}
                    </h2>
                    <p className="mt-0.5 text-xs text-emerald-200/70">
                      Target: Reduce by {g.targetValue}
                      {g.targetType === 'percentage' ? '%' : ' kg CO₂e'}
                    </p>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openEditForm(g)}
                      aria-label={`Edit goal ${g.title}`}
                      className="rounded-lg p-1.5 text-emerald-200/55 hover:bg-emerald-500/15 hover:text-white"
                    >
                      <Pencil className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(g)}
                      aria-label={`Delete goal ${g.title}`}
                      className="rounded-lg p-1.5 text-emerald-200/55 hover:bg-rose-950/75 hover:text-rose-300"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                <div>
                  <div className="mb-1.5 flex items-center justify-between text-xs font-medium text-emerald-200/80">
                    <span>Progress</span>
                    <span>{g.progress.progressPercent}%</span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-white/10">
                    <div
                      className="h-full rounded-full bg-[#059669] transition-all"
                      style={{ width: `${g.progress.progressPercent}%` }}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 rounded-xl bg-[#031d0f]/55 p-3 text-xs">
                  <div>
                    <p className="text-emerald-200/70">Baseline ({g.progress.baselineActivityCount} logs)</p>
                    <p className="mt-0.5 font-semibold text-white">
                      {g.progress.baselineKgCO2e} kg CO₂e
                    </p>
                  </div>
                  <div>
                    <p className="text-emerald-200/70">Target Period ({g.progress.targetActivityCount} logs)</p>
                    <p className="mt-0.5 font-semibold text-emerald-200">
                      {g.progress.targetPeriodKgCO2e} kg CO₂e
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete sustainability goal?"
        description="This will remove the goal from your tracker. Your recorded activities will not be affected."
        loading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
}
