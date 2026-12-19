import { useEffect, useState } from 'react';
import {
  AlertCircle,
  Calculator,
  Car,
  CheckCircle2,
  ExternalLink,
  Flame,
  Info,
  Recycle,
  Zap,
} from 'lucide-react';
import toast from 'react-hot-toast';
import PageHeader from '../../components/ui/PageHeader.jsx';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '../../components/ui/Card.jsx';
import Button from '../../components/ui/Button.jsx';
import Badge from '../../components/ui/Badge.jsx';
import {
  calculateCarbonFootprint,
  fetchEmissionFactors,
} from '../../lib/api.js';

const CATEGORY_CONFIG = {
  transportation: {
    label: 'Transportation',
    icon: Car,
    activities: [
      { value: 'car', label: 'Car (Passenger Vehicle)' },
      { value: 'motorcycle', label: 'Motorcycle' },
      { value: 'bus', label: 'Bus' },
      { value: 'train', label: 'Train / Rail' },
    ],
    units: ['km', 'mi', 'm'],
  },
  electricity: {
    label: 'Electricity',
    icon: Zap,
    activities: [
      { value: 'grid_electricity', label: 'Grid Electricity' },
      { value: 'solar_electricity', label: 'On-Site Solar PV' },
      { value: 'renewable_tariff', label: 'Certified Renewable Tariff' },
      { value: 'diesel_generator', label: 'Backup Diesel Generator' },
    ],
    units: ['kWh', 'MWh', 'Wh'],
  },
  fuel: {
    label: 'Fuel',
    icon: Flame,
    activities: [
      { value: 'lpg', label: 'LPG (Liquefied Petroleum Gas)' },
      { value: 'petrol', label: 'Petrol / Gasoline' },
      { value: 'diesel', label: 'Diesel' },
      { value: 'natural_gas', label: 'Natural Gas / CNG' },
    ],
    units: ['kg', 'g', 'litre'],
  },
  waste: {
    label: 'Waste',
    icon: Recycle,
    activities: [
      { value: 'municipal_waste', label: 'Municipal / Household Waste' },
      { value: 'food_waste', label: 'Food & Organic Waste' },
      { value: 'plastic_waste', label: 'Plastic & Packaging Waste' },
      { value: 'paper_waste', label: 'Paper & Cardboard Waste' },
    ],
    units: ['kg', 'g', 'tonne'],
  },
};

const TREATMENT_METHODS = [
  { value: 'landfill', label: 'Landfill' },
  { value: 'recycling', label: 'Recycling' },
  { value: 'composting', label: 'Composting' },
  { value: 'incineration', label: 'Incineration' },
];

const REGIONS = [
  { value: 'GLOBAL', label: 'Global Average (GLOBAL)' },
  { value: 'US', label: 'United States (US)' },
  { value: 'UK', label: 'United Kingdom (UK)' },
  { value: 'IN', label: 'India (IN)' },
];

export default function CalculatorPage() {
  const [category, setCategory] = useState('transportation');
  const [activityType, setActivityType] = useState('car');
  const [treatmentMethod, setTreatmentMethod] = useState('landfill');
  const [quantity, setQuantity] = useState('10');
  const [inputUnit, setInputUnit] = useState('km');
  const [region, setRegion] = useState('GLOBAL');

  const [factorsCount, setFactorsCount] = useState(null);
  const [factorsError, setFactorsError] = useState('');
  const [calculating, setCalculating] = useState(false);
  const [calcError, setCalcError] = useState('');
  const [result, setResult] = useState(null);

  useEffect(() => {
    let mounted = true;
    fetchEmissionFactors()
      .then((data) => {
        if (mounted) {
          setFactorsCount(data.count ?? 0);
        }
      })
      .catch((err) => {
        if (mounted) {
          setFactorsError(
            err.response?.data?.message || 'Unable to load emission factors.'
          );
        }
      });
    return () => {
      mounted = false;
    };
  }, []);

  const handleCategoryChange = (nextCategory) => {
    setCategory(nextCategory);
    const cfg = CATEGORY_CONFIG[nextCategory];
    setActivityType(cfg.activities[0].value);
    setInputUnit(cfg.units[0]);
    setResult(null);
    setCalcError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setCalcError('');
    const numericQuantity = Number(quantity);

    if (!Number.isFinite(numericQuantity) || numericQuantity <= 0) {
      setCalcError('Please enter a valid positive quantity greater than 0.');
      return;
    }

    setCalculating(true);
    try {
      const payload = {
        category,
        activityType,
        quantity: numericQuantity,
        inputUnit,
        region,
        ...(category === 'waste' ? { treatmentMethod } : {}),
      };
      const data = await calculateCarbonFootprint(payload);
      setResult(data.result);
      toast.success('Calculation complete');
    } catch (err) {
      const apiDetails = err.response?.data?.details;
      const detailMessage = Array.isArray(apiDetails)
        ? apiDetails.map((d) => d.message).join('. ')
        : '';
      setCalcError(
        detailMessage ||
          err.response?.data?.message ||
          'Calculation failed. Please check your inputs.'
      );
      setResult(null);
    } finally {
      setCalculating(false);
    }
  };

  const currentConfig = CATEGORY_CONFIG[category];

  return (
    <div className="space-y-8">
      <PageHeader
        title="Carbon Footprint Calculator"
        description="Deterministic backend calculation using documented emission factors (activityQuantity × applicableEmissionFactor)."
        badge={<Badge variant="emerald">Deterministic Engine</Badge>}
      />

      {factorsError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-rose-400/30 bg-rose-950/75 p-4 text-sm text-rose-200"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{factorsError}</span>
        </div>
      )}

      {factorsCount === 0 && !factorsError && (
        <div
          role="note"
          className="flex items-start gap-2.5 rounded-xl border border-amber-400/30 bg-amber-950/65 p-4 text-sm text-amber-200"
        >
          <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>
            No emission factors are currently seeded in MongoDB. Run{' '}
            <code className="rounded bg-amber-100 px-1.5 py-0.5 text-xs">
              npm --prefix server run seed:factors
            </code>{' '}
            to load the DEMO factor dataset.
          </span>
        </div>
      )}

      {/* Category Selector */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {Object.entries(CATEGORY_CONFIG).map(([key, cfg]) => {
          const Icon = cfg.icon;
          const active = category === key;
          return (
            <button
              key={key}
              type="button"
              onClick={() => handleCategoryChange(key)}
              className={`flex items-center gap-3 rounded-2xl border p-4 text-left transition ${
                active
                  ? 'border-[#059669] bg-emerald-500/20 text-emerald-200 shadow-sm'
                  : 'border-white/15 bg-[#031d0f]/60 text-emerald-100 hover:border-emerald-400/25 hover:bg-white/10'
              }`}
            >
              <div
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                  active
                    ? 'bg-[#059669] text-white'
                    : 'bg-emerald-400/20 text-emerald-200'
                }`}
              >
                <Icon className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <p className="text-sm font-semibold">{cfg.label}</p>
                <p className="text-xs text-emerald-200/70">
                  Units: {cfg.units.join(', ')}
                </p>
              </div>
            </button>
          );
        })}
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-5">
        {/* Input Form */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Activity Parameters</CardTitle>
            <CardDescription>
              All inputs are validated with Zod before calculation
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              {calcError && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-xl border border-rose-400/30 bg-rose-950/75 p-3 text-xs text-rose-200"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{calcError}</span>
                </div>
              )}

              <div>
                <label
                  htmlFor="calc-activity"
                  className="block text-sm font-medium text-emerald-100"
                >
                  Activity type
                </label>
                <select
                  id="calc-activity"
                  value={activityType}
                  onChange={(e) => setActivityType(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#031d0f]/60 px-3.5 py-2.5 text-sm text-white focus:border-[#059669] focus:outline-none focus:ring-2 focus:ring-[#059669]/20"
                >
                  {currentConfig.activities.map((act) => (
                    <option key={act.value} value={act.value}>
                      {act.label}
                    </option>
                  ))}
                </select>
              </div>

              {category === 'waste' && (
                <div>
                  <label
                    htmlFor="calc-treatment"
                    className="block text-sm font-medium text-emerald-100"
                  >
                    Treatment pathway (required)
                  </label>
                  <select
                    id="calc-treatment"
                    value={treatmentMethod}
                    onChange={(e) => setTreatmentMethod(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#031d0f]/60 px-3.5 py-2.5 text-sm text-white focus:border-[#059669] focus:outline-none focus:ring-2 focus:ring-[#059669]/20"
                  >
                    {TREATMENT_METHODS.map((m) => (
                      <option key={m.value} value={m.value}>
                        {m.label}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="calc-quantity"
                    className="block text-sm font-medium text-emerald-100"
                  >
                    Quantity
                  </label>
                  <input
                    id="calc-quantity"
                    type="number"
                    min="0.0001"
                    step="any"
                    required
                    value={quantity}
                    onChange={(e) => setQuantity(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#031d0f]/60 px-3.5 py-2.5 text-sm text-white focus:border-[#059669] focus:outline-none focus:ring-2 focus:ring-[#059669]/20"
                  />
                </div>

                <div>
                  <label
                    htmlFor="calc-unit"
                    className="block text-sm font-medium text-emerald-100"
                  >
                    Unit
                  </label>
                  <select
                    id="calc-unit"
                    value={inputUnit}
                    onChange={(e) => setInputUnit(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#031d0f]/60 px-3.5 py-2.5 text-sm text-white focus:border-[#059669] focus:outline-none focus:ring-2 focus:ring-[#059669]/20"
                  >
                    {currentConfig.units.map((u) => (
                      <option key={u} value={u}>
                        {u}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label
                  htmlFor="calc-region"
                  className="block text-sm font-medium text-emerald-100"
                >
                  Region
                </label>
                <select
                  id="calc-region"
                  value={region}
                  onChange={(e) => setRegion(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#031d0f]/60 px-3.5 py-2.5 text-sm text-white focus:border-[#059669] focus:outline-none focus:ring-2 focus:ring-[#059669]/20"
                >
                  {REGIONS.map((r) => (
                    <option key={r.value} value={r.value}>
                      {r.label}
                    </option>
                  ))}
                </select>
              </div>

              <Button
                type="submit"
                variant="primary"
                disabled={calculating}
                className="w-full"
              >
                <Calculator className="h-4 w-4" aria-hidden="true" />
                {calculating ? 'Calculating...' : 'Calculate Emissions'}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Calculation Result */}
        <Card className="lg:col-span-3">
          <CardHeader>
            <CardTitle>Calculation Result &amp; Methodology</CardTitle>
            <CardDescription>
              Transparent emission factor provenance and boundary documentation
            </CardDescription>
          </CardHeader>
          <CardContent>
            {!result ? (
              <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-emerald-400/25 bg-[#031d0f]/45 px-6 py-14 text-center">
                <Calculator className="h-8 w-8 text-[#059669]" aria-hidden="true" />
                <p className="mt-3 text-sm font-semibold text-white">
                  Enter activity parameters and click Calculate
                </p>
                <p className="mt-1 max-w-sm text-xs text-emerald-200/80">
                  Your result will display the exact kg CO₂e, applied emission
                  factor, source metadata, and included/excluded boundaries.
                </p>
              </div>
            ) : (
              <div className="space-y-6">
                <div className="flex flex-wrap items-start justify-between gap-4 rounded-2xl border border-emerald-400/25 bg-emerald-500/20 p-5">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-emerald-200">
                      Calculated Footprint
                    </p>
                    <p className="mt-1 text-3xl font-extrabold text-emerald-200">
                      {result.emissionsKgCO2e}{' '}
                      <span className="text-base font-semibold">
                        {result.outputUnit}
                      </span>
                    </p>
                    <p className="mt-1 text-xs text-emerald-200/80">
                      {result.quantity} {result.inputUnit} × {result.factor.value}{' '}
                      {result.outputUnit}/{result.inputUnit}
                    </p>
                  </div>
                  <div className="flex flex-col items-end gap-1.5">
                    {result.isIllustrative && (
                      <Badge variant="amber">DEMO / Illustrative Factor</Badge>
                    )}
                    <Badge variant="mint">
                      <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                      Region: {result.regionMatched}
                      {result.usedGlobalFallback ? ' (fallback)' : ''}
                    </Badge>
                  </div>
                </div>

                <dl className="grid gap-4 text-sm sm:grid-cols-2">
                  <div className="rounded-xl border border-white/10 bg-[#031d0f]/55 p-3.5">
                    <dt className="text-xs font-medium text-emerald-200/70">
                      Factor Source
                    </dt>
                    <dd className="mt-1 font-medium text-white">
                      {result.factor.sourceName}
                    </dd>
                    <a
                      href={result.factor.sourceURL}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-[#059669] hover:underline"
                    >
                      Reference link
                      <ExternalLink className="h-3 w-3" aria-hidden="true" />
                    </a>
                  </div>

                  <div className="rounded-xl border border-white/10 bg-[#031d0f]/55 p-3.5">
                    <dt className="text-xs font-medium text-emerald-200/70">
                      Year &amp; Version
                    </dt>
                    <dd className="mt-1 font-medium text-white">
                      {result.factor.sourceYear} · v{result.factor.version}
                    </dd>
                    {result.factor.treatmentMethod && (
                      <dd className="mt-1 text-xs capitalize text-emerald-200/80">
                        Treatment: {result.factor.treatmentMethod}
                      </dd>
                    )}
                  </div>
                </dl>

                <div className="space-y-3 rounded-xl border border-white/15 bg-[#031d0f]/60 p-4 text-xs leading-relaxed text-emerald-200/80">
                  <div>
                    <p className="font-semibold text-white">Methodology</p>
                    <p className="mt-0.5">{result.methodologyNote}</p>
                  </div>
                  <div>
                    <p className="font-semibold text-white">
                      Included Boundaries
                    </p>
                    <p className="mt-0.5">{result.boundaries.included}</p>
                  </div>
                  <div>
                    <p className="font-semibold text-white">
                      Excluded Boundaries
                    </p>
                    <p className="mt-0.5">{result.boundaries.excluded}</p>
                  </div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
