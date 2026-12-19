import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  Flame,
  Info,
  Leaf,
  Pencil,
  Plus,
  Recycle,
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
  createActivity,
  deleteActivity,
  fetchActivities,
  updateActivity,
} from '../../lib/api.js';

const WASTE_STREAMS = [
  { value: 'wet', label: 'Wet Waste' },
  { value: 'dry', label: 'Dry Waste' },
  { value: 'recyclable', label: 'Recyclable' },
  { value: 'food', label: 'Food Waste' },
];

const TREATMENT_METHODS = [
  { value: 'landfill', label: 'Landfill' },
  { value: 'recycling', label: 'Recycling' },
  { value: 'composting', label: 'Composting' },
  { value: 'incineration', label: 'Incineration' },
];

function todayInputValue() {
  return new Date().toISOString().slice(0, 10);
}

export default function WastePage() {
  const [records, setRecords] = useState([]);
  const [summary, setSummary] = useState({
    totalEmissionsKgCO2e: 0,
    wasteKgByTreatment: { recycling: 0, composting: 0, landfill: 0, incineration: 0 },
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Form state
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [wasteStream, setWasteStream] = useState('recyclable');
  const [treatmentMethod, setTreatmentMethod] = useState('recycling');
  const [quantity, setQuantity] = useState('');
  const [activityDate, setActivityDate] = useState(todayInputValue());
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  // Delete confirmation
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadWasteRecords = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchActivities({ category: 'waste', limit: 50 });
      setRecords(data.activities || []);
      if (data.summary) {
        setSummary(data.summary);
      }
    } catch (err) {
      setError(
        err.response?.data?.message || 'Unable to load waste records.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadWasteRecords();
  }, [loadWasteRecords]);

  const resetForm = () => {
    setEditingId(null);
    setWasteStream('recyclable');
    setTreatmentMethod('recycling');
    setQuantity('');
    setActivityDate(todayInputValue());
    setNotes('');
  };

  const openEditForm = (item) => {
    setEditingId(item.id);
    setWasteStream(item.wasteStream || 'recyclable');
    setTreatmentMethod(item.treatmentMethod || 'recycling');
    setQuantity(String(item.quantity));
    setActivityDate(
      item.activityDate ? item.activityDate.slice(0, 10) : todayInputValue()
    );
    setNotes(item.notes || '');
    setShowForm(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const numQty = Number(quantity);
    if (!Number.isFinite(numQty) || numQty <= 0) {
      toast.error('Quantity must be greater than 0 kg');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        category: 'waste',
        activityType: 'municipal_waste',
        wasteStream,
        treatmentMethod,
        quantity: numQty,
        inputUnit: 'kg',
        region: 'GLOBAL',
        activityDate,
        notes,
      };

      if (editingId) {
        await updateActivity(editingId, payload);
        toast.success('Waste entry updated');
      } else {
        await createActivity(payload);
        toast.success('Waste entry recorded');
      }
      setShowForm(false);
      resetForm();
      await loadWasteRecords();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save waste entry');
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteActivity(deleteTarget.id);
      toast.success('Waste entry deleted');
      setDeleteTarget(null);
      await loadWasteRecords();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete waste entry');
    } finally {
      setDeleting(false);
    }
  };

  const { recycling, composting, landfill } = summary.wasteKgByTreatment;

  return (
    <div className="space-y-8">
      <PageHeader
        title="Waste Management"
        description="Track wet, dry, recyclable, and food waste by treatment pathway."
        badge={<Badge variant="emerald">Persisted in MongoDB</Badge>}
        actions={
          <Button
            variant="primary"
            onClick={() => {
              resetForm();
              setShowForm(true);
            }}
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Log Waste Entry
          </Button>
        }
      />

      <div
        role="note"
        className="flex items-start gap-2.5 rounded-xl border border-emerald-400/25 bg-emerald-500/15 p-3.5 text-xs text-emerald-200"
      >
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#059669]" aria-hidden="true" />
        <span>
          Methodology note: Recycling and composting factors reflect direct
          processing emissions only. Avoided virgin production credits are not
          assumed or subtracted to prevent double counting.
        </span>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Recycled"
          value={recycling}
          unit="kg"
          hint="Diverted via recycling"
          icon={Recycle}
        />
        <StatCard
          label="Composted"
          value={composting}
          unit="kg"
          hint="Organic waste composted"
          icon={Leaf}
        />
        <StatCard
          label="Landfill"
          value={landfill}
          unit="kg"
          hint="Sent to landfill"
          icon={Trash2}
        />
        <StatCard
          label="Waste Emissions"
          value={summary.totalEmissionsKgCO2e}
          unit="kg CO₂e"
          hint="Treatment pathway total"
          icon={Flame}
        />
      </div>

      {showForm && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="waste-modal-title"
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
                <CardTitle id="waste-modal-title">
                  {editingId ? 'Edit Waste Entry' : 'Record Waste Entry'}
                </CardTitle>
                <CardDescription>
                  Specify both waste stream and treatment pathway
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
              <form onSubmit={handleSubmit} className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="waste-stream" className="block text-xs font-medium text-emerald-100">
                  Waste stream
                </label>
                <select
                  id="waste-stream"
                  value={wasteStream}
                  onChange={(e) => setWasteStream(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-white/15 bg-[#031d0f]/60 px-3 py-2 text-sm focus:border-[#059669] focus:outline-none"
                >
                  {WASTE_STREAMS.map((s) => (
                    <option key={s.value} value={s.value}>
                      {s.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="waste-treatment" className="block text-xs font-medium text-emerald-100">
                  Treatment method
                </label>
                <select
                  id="waste-treatment"
                  value={treatmentMethod}
                  onChange={(e) => setTreatmentMethod(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-white/15 bg-[#031d0f]/60 px-3 py-2 text-sm focus:border-[#059669] focus:outline-none"
                >
                  {TREATMENT_METHODS.map((t) => (
                    <option key={t.value} value={t.value}>
                      {t.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="waste-qty" className="block text-xs font-medium text-emerald-100">
                  Quantity (kg)
                </label>
                <input
                  id="waste-qty"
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
                <label htmlFor="waste-date" className="block text-xs font-medium text-emerald-100">
                  Date
                </label>
                <input
                  id="waste-date"
                  type="date"
                  required
                  value={activityDate}
                  onChange={(e) => setActivityDate(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-white/15 bg-[#031d0f]/60 px-3 py-2 text-sm focus:border-[#059669] focus:outline-none"
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="waste-notes" className="block text-xs font-medium text-emerald-100">
                  Notes (optional)
                </label>
                <input
                  id="waste-notes"
                  type="text"
                  maxLength={300}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="e.g. Weekly household recycling bin"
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
                  {saving ? 'Saving...' : editingId ? 'Update Entry' : 'Save Entry'}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Waste Stream Logs</CardTitle>
          <CardDescription>
            Recorded waste entries with treatment pathway emissions
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <p className="py-8 text-center text-sm text-emerald-200/70">
              Loading waste records...
            </p>
          ) : error ? (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-rose-400/30 bg-rose-950/75 p-4 text-sm text-rose-200"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{error}</span>
            </div>
          ) : records.length === 0 ? (
            <EmptyState
              icon={Recycle}
              title="No waste logs yet"
              description="Click 'Log Waste Entry' to record wet, dry, recyclable, or food waste and track its treatment pathway."
              statusLabel="Empty"
            />
          ) : (
            <>
              {/* Mobile Card View */}
              <div className="space-y-3 md:hidden">
                {records.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-2xl border border-white/15 bg-[#031d0f]/55/50 p-4"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-sm font-semibold capitalize text-white">
                            {item.wasteStream}
                          </span>
                          <Badge variant="mint" className="capitalize">
                            {item.treatmentMethod}
                          </Badge>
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
                    <div className="mt-3 flex justify-end gap-1 border-t border-white/15/60 pt-2">
                      <button
                        type="button"
                        onClick={() => openEditForm(item)}
                        aria-label="Edit waste entry"
                        className="rounded-lg p-1.5 text-emerald-200/70 hover:bg-emerald-500/15 hover:text-white"
                      >
                        <Pencil className="h-4 w-4" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(item)}
                        aria-label="Delete waste entry"
                        className="rounded-lg p-1.5 text-emerald-200/70 hover:bg-rose-950/75 hover:text-rose-300"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Desktop Table View */}
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full min-w-[600px] text-left text-sm">
                <thead>
                  <tr className="border-b border-white/15 text-xs uppercase tracking-wider text-emerald-200/70">
                    <th className="py-3 pr-4 font-medium">Date</th>
                    <th className="py-3 pr-4 font-medium">Stream</th>
                    <th className="py-3 pr-4 font-medium">Treatment</th>
                    <th className="py-3 pr-4 font-medium">Quantity</th>
                    <th className="py-3 pr-4 font-medium">CO₂e</th>
                    <th className="py-3 text-right font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10">
                  {records.map((item) => (
                    <tr key={item.id} className="hover:bg-[#031d0f]/55">
                      <td className="py-3.5 pr-4 whitespace-nowrap text-emerald-200/80">
                        {new Date(item.activityDate).toLocaleDateString()}
                      </td>
                      <td className="py-3.5 pr-4 capitalize font-medium text-white">
                        {item.wasteStream}
                      </td>
                      <td className="py-3.5 pr-4">
                        <Badge variant="mint" className="capitalize">
                          {item.treatmentMethod}
                        </Badge>
                      </td>
                      <td className="py-3.5 pr-4 whitespace-nowrap text-emerald-100">
                        {item.quantity} {item.inputUnit}
                      </td>
                      <td className="py-3.5 pr-4 whitespace-nowrap font-semibold text-emerald-200">
                        {item.emissionsKgCO2e} kg
                      </td>
                      <td className="py-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEditForm(item)}
                            aria-label="Edit waste entry"
                            className="rounded-lg p-1.5 text-emerald-200/70 hover:bg-emerald-500/15 hover:text-white"
                          >
                            <Pencil className="h-4 w-4" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(item)}
                            aria-label="Delete waste entry"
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
            </>
          )}
        </CardContent>
      </Card>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete waste entry?"
        description="This will permanently remove the waste record and update your waste stream totals."
        loading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
