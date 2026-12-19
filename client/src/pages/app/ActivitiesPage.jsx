import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import PageHeader from '../../components/ui/PageHeader.jsx';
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
  createActivity,
  deleteActivity,
  fetchActivities,
  updateActivity,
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
    units: ['km', 'mi', 'm'],
  },
  electricity: {
    label: 'Electricity',
    activities: [{ value: 'grid_electricity', label: 'Grid Electricity' }],
    units: ['kWh', 'MWh', 'Wh'],
  },
  fuel: {
    label: 'Fuel (LPG)',
    activities: [{ value: 'lpg', label: 'LPG' }],
    units: ['kg', 'g', 'litre'],
  },
  waste: {
    label: 'Waste',
    activities: [{ value: 'municipal_waste', label: 'Municipal Waste' }],
    units: ['kg', 'g', 'tonne'],
  },
};

const WASTE_STREAMS = ['wet', 'dry', 'recyclable', 'food'];
const TREATMENT_METHODS = ['landfill', 'recycling', 'composting', 'incineration'];
const REGIONS = ['GLOBAL', 'US', 'UK', 'IN'];

function todayInputValue() {
  return new Date().toISOString().slice(0, 10);
}

export default function ActivitiesPage() {
  const [activities, setActivities] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [totalEmissions, setTotalEmissions] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Filters
  const [filterCategory, setFilterCategory] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [page, setPage] = useState(1);

  // Form state
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [category, setCategory] = useState('transportation');
  const [activityType, setActivityType] = useState('car');
  const [wasteStream, setWasteStream] = useState('recyclable');
  const [treatmentMethod, setTreatmentMethod] = useState('recycling');
  const [quantity, setQuantity] = useState('');
  const [inputUnit, setInputUnit] = useState('km');
  const [region, setRegion] = useState('GLOBAL');
  const [activityDate, setActivityDate] = useState(todayInputValue());
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  // Delete confirmation
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadActivities = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = { page, limit: 10 };
      if (filterCategory) params.category = filterCategory;
      if (startDate) params.startDate = startDate;
      if (endDate) params.endDate = endDate;

      const data = await fetchActivities(params);
      setActivities(data.activities || []);
      setPagination(data.pagination || { page: 1, totalPages: 1, total: 0 });
      setTotalEmissions(data.summary?.totalEmissionsKgCO2e ?? 0);
    } catch (err) {
      setError(
        err.response?.data?.message || 'Unable to load activity history.'
      );
    } finally {
      setLoading(false);
    }
  }, [page, filterCategory, startDate, endDate]);

  useEffect(() => {
    loadActivities();
  }, [loadActivities]);

  const resetForm = () => {
    setEditingId(null);
    setCategory('transportation');
    setActivityType('car');
    setWasteStream('recyclable');
    setTreatmentMethod('recycling');
    setQuantity('');
    setInputUnit('km');
    setRegion('GLOBAL');
    setActivityDate(todayInputValue());
    setNotes('');
  };

  const openAddForm = () => {
    resetForm();
    setShowForm(true);
  };

  const openEditForm = (item) => {
    setEditingId(item.id);
    setCategory(item.category);
    setActivityType(item.activityType);
    setWasteStream(item.wasteStream || 'recyclable');
    setTreatmentMethod(item.treatmentMethod || 'recycling');
    setQuantity(String(item.quantity));
    setInputUnit(item.inputUnit);
    setRegion(item.region || 'GLOBAL');
    setActivityDate(
      item.activityDate ? item.activityDate.slice(0, 10) : todayInputValue()
    );
    setNotes(item.notes || '');
    setShowForm(true);
  };

  const handleCategoryChange = (nextCat) => {
    setCategory(nextCat);
    const cfg = CATEGORY_OPTIONS[nextCat];
    setActivityType(cfg.activities[0].value);
    setInputUnit(cfg.units[0]);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const numQty = Number(quantity);
    if (!Number.isFinite(numQty) || numQty <= 0) {
      toast.error('Quantity must be greater than 0');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        category,
        activityType,
        quantity: numQty,
        inputUnit,
        region,
        activityDate,
        notes,
        ...(category === 'waste' ? { wasteStream, treatmentMethod } : {}),
      };

      if (editingId) {
        await updateActivity(editingId, payload);
        toast.success('Activity updated and emissions recalculated');
      } else {
        await createActivity(payload);
        toast.success('Activity recorded');
      }

      setShowForm(false);
      resetForm();
      await loadActivities();
    } catch (err) {
      const details = err.response?.data?.details;
      const msg = Array.isArray(details)
        ? details.map((d) => d.message).join('. ')
        : err.response?.data?.message || 'Failed to save activity';
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteActivity(deleteTarget.id);
      toast.success('Activity deleted');
      setDeleteTarget(null);
      await loadActivities();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete activity');
    } finally {
      setDeleting(false);
    }
  };

  const currentCatConfig = CATEGORY_OPTIONS[category];

  return (
    <div className="space-y-8">
      <PageHeader
        title="Daily Activity Tracker"
        description="Log travel, electricity, fuel, and waste activities with deterministic CO₂e calculations."
        badge={<Badge variant="emerald">Total: {totalEmissions} kg CO₂e</Badge>}
        actions={
          <Button variant="primary" onClick={openAddForm}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            Log Activity
          </Button>
        }
      />

      {/* Add / Edit Activity Modal */}
      {showForm && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="activity-modal-title"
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
                <CardTitle id="activity-modal-title">
                  {editingId ? 'Edit Activity' : 'Record New Activity'}
                </CardTitle>
                <CardDescription>
                  Emissions are calculated deterministically on save using stored factors
                </CardDescription>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowForm(false);
                  resetForm();
                }}
                aria-label="Close form"
                className="rounded-lg p-1.5 text-emerald-200/70 hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </CardHeader>
            <CardContent>
            <form onSubmit={handleSubmit} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <div>
                <label htmlFor="act-cat" className="block text-xs font-medium text-emerald-100">
                  Category
                </label>
                <select
                  id="act-cat"
                  value={category}
                  onChange={(e) => handleCategoryChange(e.target.value)}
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
                <label htmlFor="act-type" className="block text-xs font-medium text-emerald-100">
                  Activity type
                </label>
                <select
                  id="act-type"
                  value={activityType}
                  onChange={(e) => setActivityType(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-white/15 bg-[#031d0f]/60 px-3 py-2 text-sm focus:border-[#059669] focus:outline-none"
                >
                  {currentCatConfig.activities.map((a) => (
                    <option key={a.value} value={a.value}>
                      {a.label}
                    </option>
                  ))}
                </select>
              </div>

              {category === 'waste' && (
                <>
                  <div>
                    <label htmlFor="act-stream" className="block text-xs font-medium text-emerald-100">
                      Waste stream
                    </label>
                    <select
                      id="act-stream"
                      value={wasteStream}
                      onChange={(e) => setWasteStream(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-white/15 bg-[#031d0f]/60 px-3 py-2 text-sm capitalize focus:border-[#059669] focus:outline-none"
                    >
                      {WASTE_STREAMS.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="act-treatment" className="block text-xs font-medium text-emerald-100">
                      Treatment method
                    </label>
                    <select
                      id="act-treatment"
                      value={treatmentMethod}
                      onChange={(e) => setTreatmentMethod(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-white/15 bg-[#031d0f]/60 px-3 py-2 text-sm capitalize focus:border-[#059669] focus:outline-none"
                    >
                      {TREATMENT_METHODS.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </select>
                  </div>
                </>
              )}

              <div>
                <label htmlFor="act-qty" className="block text-xs font-medium text-emerald-100">
                  Quantity ({inputUnit})
                </label>
                <input
                  id="act-qty"
                  type="number"
                  min="0.0001"
                  step="any"
                  required
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  placeholder="0.00"
                  className="mt-1 w-full rounded-xl border border-white/15 bg-[#031d0f]/60 px-3 py-2 text-sm focus:border-[#059669] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="act-unit" className="block text-xs font-medium text-emerald-100">
                  Unit
                </label>
                <select
                  id="act-unit"
                  value={inputUnit}
                  onChange={(e) => setInputUnit(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-white/15 bg-[#031d0f]/60 px-3 py-2 text-sm focus:border-[#059669] focus:outline-none"
                >
                  {currentCatConfig.units.map((u) => (
                    <option key={u} value={u}>
                      {u}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="act-region" className="block text-xs font-medium text-emerald-100">
                  Region
                </label>
                <select
                  id="act-region"
                  value={region}
                  onChange={(e) => setRegion(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-white/15 bg-[#031d0f]/60 px-3 py-2 text-sm focus:border-[#059669] focus:outline-none"
                >
                  {REGIONS.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="act-date" className="block text-xs font-medium text-emerald-100">
                  Date
                </label>
                <input
                  id="act-date"
                  type="date"
                  required
                  value={activityDate}
                  onChange={(e) => setActivityDate(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-white/15 bg-[#031d0f]/60 px-3 py-2 text-sm focus:border-[#059669] focus:outline-none"
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="act-notes" className="block text-xs font-medium text-emerald-100">
                  Notes (optional)
                </label>
                <input
                  id="act-notes"
                  type="text"
                  maxLength={300}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="e.g. Morning commute, monthly bill"
                  className="mt-1 w-full rounded-xl border border-white/15 bg-[#031d0f]/60 px-3 py-2 text-sm focus:border-[#059669] focus:outline-none"
                />
              </div>

              <div className="flex items-end justify-end gap-2 sm:col-span-2 lg:col-span-3">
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
                  {saving
                    ? 'Saving...'
                    : editingId
                    ? 'Save & Recalculate'
                    : 'Save Activity'}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
        </div>
      )}

      {/* Filters */}
      <Card>
        <CardContent className="flex flex-wrap items-end gap-4 p-4">
          <div>
            <label htmlFor="filter-cat" className="block text-xs font-medium text-emerald-200/80">
              Category
            </label>
            <select
              id="filter-cat"
              value={filterCategory}
              onChange={(e) => {
                setFilterCategory(e.target.value);
                setPage(1);
              }}
              className="mt-1 rounded-xl border border-white/15 bg-[#031d0f]/60 px-3 py-2 text-sm focus:border-[#059669] focus:outline-none"
            >
              <option value="">All categories</option>
              {Object.entries(CATEGORY_OPTIONS).map(([k, v]) => (
                <option key={k} value={k}>
                  {v.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="filter-start" className="block text-xs font-medium text-emerald-200/80">
              From date
            </label>
            <input
              id="filter-start"
              type="date"
              value={startDate}
              onChange={(e) => {
                setStartDate(e.target.value);
                setPage(1);
              }}
              className="mt-1 rounded-xl border border-white/15 bg-[#031d0f]/60 px-3 py-2 text-sm focus:border-[#059669] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="filter-end" className="block text-xs font-medium text-emerald-200/80">
              To date
            </label>
            <input
              id="filter-end"
              type="date"
              value={endDate}
              onChange={(e) => {
                setEndDate(e.target.value);
                setPage(1);
              }}
              className="mt-1 rounded-xl border border-white/15 bg-[#031d0f]/60 px-3 py-2 text-sm focus:border-[#059669] focus:outline-none"
            />
          </div>

          {(filterCategory || startDate || endDate) && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setFilterCategory('');
                setStartDate('');
                setEndDate('');
                setPage(1);
              }}
            >
              Clear filters
            </Button>
          )}
        </CardContent>
      </Card>

      {/* History Table */}
      <Card>
        <CardHeader>
          <CardTitle>Activity History</CardTitle>
          <CardDescription>
            Persisted records with preserved emission factor snapshots ({pagination.total} total)
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <p className="py-8 text-center text-sm text-emerald-200/70">
              Loading activity history...
            </p>
          ) : error ? (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-rose-400/30 bg-rose-950/75 p-4 text-sm text-rose-200"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{error}</span>
            </div>
          ) : activities.length === 0 ? (
            <EmptyState
              icon={ClipboardList}
              title="No activities recorded yet"
              description="Click 'Log Activity' to record your first commute, utility usage, fuel consumption, or waste entry."
              statusLabel="Empty"
              action={
                <Button variant="primary" size="sm" onClick={openAddForm}>
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  Log First Activity
                </Button>
              }
            />
          ) : (
            <>
              {/* Mobile Card View */}
              <div className="space-y-3 md:hidden">
                {activities.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-2xl border border-white/15 bg-[#031d0f]/55/50 p-4"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Badge variant="mint" className="capitalize">
                            {item.category}
                          </Badge>
                          <span className="text-sm font-semibold capitalize text-white">
                            {item.activityType.replace('_', ' ')}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-emerald-200/70">
                          {new Date(item.activityDate).toLocaleDateString()} · {item.quantity}{' '}
                          {item.inputUnit}
                        </p>
                      </div>
                      <span className="text-sm font-bold tabular-nums text-emerald-200">
                        {item.emissionsKgCO2e} kg
                      </span>
                    </div>
                    {item.notes && (
                      <p className="mt-2 text-xs text-emerald-200/80">{item.notes}</p>
                    )}
                    <div className="mt-3 flex items-center justify-between border-t border-white/15/60 pt-2.5 text-[11px] text-emerald-200/70">
                      <span>
                        v{item.factorSnapshot?.version} · {item.factorSnapshot?.region}
                        {item.isIllustrative ? ' · DEMO' : ''}
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEditForm(item)}
                          aria-label={`Edit ${item.activityType}`}
                          className="rounded-lg p-1.5 text-emerald-200/70 hover:bg-emerald-500/15 hover:text-white"
                        >
                          <Pencil className="h-4 w-4" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(item)}
                          aria-label={`Delete ${item.activityType}`}
                          className="rounded-lg p-1.5 text-emerald-200/70 hover:bg-rose-950/75 hover:text-rose-300"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Desktop Table View */}
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full min-w-[680px] text-left text-sm">
                  <thead>
                    <tr className="border-b border-white/15 text-xs uppercase tracking-wider text-emerald-200/70">
                      <th className="py-3 pr-4 font-medium">Date</th>
                      <th className="py-3 pr-4 font-medium">Activity</th>
                      <th className="py-3 pr-4 font-medium">Quantity</th>
                      <th className="py-3 pr-4 font-medium">CO₂e</th>
                      <th className="py-3 pr-4 font-medium">Factor Snapshot</th>
                      <th className="py-3 text-right font-medium">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/10">
                    {activities.map((item) => (
                      <tr key={item.id} className="hover:bg-[#031d0f]/55">
                        <td className="py-3.5 pr-4 whitespace-nowrap text-emerald-200/80">
                          {new Date(item.activityDate).toLocaleDateString()}
                        </td>
                        <td className="py-3.5 pr-4">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <Badge variant="mint" className="capitalize">
                              {item.category}
                            </Badge>
                            <span className="font-medium capitalize text-white">
                              {item.activityType.replace('_', ' ')}
                            </span>
                            {item.wasteStream && (
                              <span className="text-xs capitalize text-emerald-200/70">
                                ({item.wasteStream} · {item.treatmentMethod})
                              </span>
                            )}
                          </div>
                          {item.notes && (
                            <p className="mt-1 text-xs text-emerald-200/70">{item.notes}</p>
                          )}
                        </td>
                        <td className="py-3.5 pr-4 whitespace-nowrap text-emerald-100">
                          {item.quantity} {item.inputUnit}
                        </td>
                        <td className="py-3.5 pr-4 whitespace-nowrap font-semibold text-emerald-200">
                          {item.emissionsKgCO2e} kg
                        </td>
                        <td className="py-3.5 pr-4 text-xs text-emerald-200/80">
                          <div>
                            {item.factorSnapshot?.value} {item.factorSnapshot?.outputUnit}/
                            {item.factorSnapshot?.inputUnit} ({item.factorSnapshot?.region})
                          </div>
                          <div className="mt-0.5 text-emerald-200/55">
                            v{item.factorSnapshot?.version} · {item.factorSnapshot?.sourceYear}
                            {item.isIllustrative ? ' · DEMO' : ''}
                          </div>
                        </td>
                        <td className="py-3.5 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => openEditForm(item)}
                              aria-label={`Edit ${item.activityType}`}
                              className="rounded-lg p-1.5 text-emerald-200/70 hover:bg-emerald-500/15 hover:text-white"
                            >
                              <Pencil className="h-4 w-4" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(item)}
                              aria-label={`Delete ${item.activityType}`}
                              className="rounded-lg p-1.5 text-emerald-200/70 hover:bg-rose-950/75 hover:text-rose-300"
                            >
                              <Trash2 className="h-4 w-4" aria-hidden="true" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {pagination.totalPages > 1 && (
                <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-4 text-xs text-emerald-200/80">
                  <span>
                    Page {pagination.page} of {pagination.totalPages}
                  </span>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={page <= 1}
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                    >
                      <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                      Prev
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={page >= pagination.totalPages}
                      onClick={() => setPage((p) => p + 1)}
                    >
                      Next
                      <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Button>
                  </div>
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete activity?"
        description="This will permanently remove the activity and its emission record from your history."
        loading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
