import { calculateEmission } from './calculationService.js';

/**
 * Run a deterministic baseline vs simulated carbon comparison
 * by reusing the backend calculationService.
 */
export async function runSimulation({ baseline, simulated }) {
  const baselineTotalQty = Number((baseline.quantity * baseline.frequency).toFixed(6));
  const simulatedTotalQty = Number((simulated.quantity * simulated.frequency).toFixed(6));

  const [baseCalc, simCalc] = await Promise.all([
    calculateEmission({
      category: baseline.category,
      activityType: baseline.activityType,
      treatmentMethod: baseline.category === 'waste' ? baseline.treatmentMethod : null,
      quantity: baselineTotalQty,
      inputUnit: baseline.inputUnit,
      region: baseline.region,
    }),
    calculateEmission({
      category: simulated.category,
      activityType: simulated.activityType,
      treatmentMethod: simulated.category === 'waste' ? simulated.treatmentMethod : null,
      quantity: simulatedTotalQty,
      inputUnit: simulated.inputUnit,
      region: simulated.region,
    }),
  ]);

  const baselineEmissionsKgCO2e = baseCalc.emissionsKgCO2e;
  const simulatedEmissionsKgCO2e = simCalc.emissionsKgCO2e;
  const estimatedReductionKgCO2e = Number(
    (baselineEmissionsKgCO2e - simulatedEmissionsKgCO2e).toFixed(6)
  );

  const reductionPercent =
    baselineEmissionsKgCO2e > 0
      ? Number(((estimatedReductionKgCO2e / baselineEmissionsKgCO2e) * 100).toFixed(2))
      : 0;

  let outcome = 'no_change';
  if (estimatedReductionKgCO2e > 0) outcome = 'reduction';
  else if (estimatedReductionKgCO2e < 0) outcome = 'increase';

  const assumptions = [
    `Baseline: ${baseline.quantity} ${baseline.inputUnit} × ${baseline.frequency} = ${baselineTotalQty} ${baseline.inputUnit} (${baseCalc.factor.activityType}, ${baseCalc.factor.region}, v${baseCalc.factor.version}).`,
    `Simulated: ${simulated.quantity} ${simulated.inputUnit} × ${simulated.frequency} = ${simulatedTotalQty} ${simulated.inputUnit} (${simCalc.factor.activityType}, ${simCalc.factor.region}, v${simCalc.factor.version}).`,
    'Projected differences are deterministic estimates only and do not represent realized savings.',
  ];

  return {
    isEstimate: true,
    isIllustrative: baseCalc.isIllustrative || simCalc.isIllustrative,
    baseline: {
      ...baseline,
      totalQuantity: baselineTotalQty,
      calculation: baseCalc,
    },
    simulated: {
      ...simulated,
      totalQuantity: simulatedTotalQty,
      calculation: simCalc,
    },
    comparison: {
      baselineEmissionsKgCO2e,
      simulatedEmissionsKgCO2e,
      estimatedReductionKgCO2e,
      reductionPercent,
      outcome,
    },
    assumptions,
  };
}
