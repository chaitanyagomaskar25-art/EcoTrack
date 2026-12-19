import { AppError } from '../utils/AppError.js';
import { findApplicableFactor } from './factorLookupService.js';

const UNIT_CONVERSIONS = {
  transportation: {
    km: { baseUnit: 'km', multiplier: 1 },
    mi: { baseUnit: 'km', multiplier: 1.609344 },
    m: { baseUnit: 'km', multiplier: 0.001 },
  },
  electricity: {
    kWh: { baseUnit: 'kWh', multiplier: 1 },
    MWh: { baseUnit: 'kWh', multiplier: 1000 },
    Wh: { baseUnit: 'kWh', multiplier: 0.001 },
  },
  fuel: {
    kg: { baseUnit: 'kg', multiplier: 1 },
    g: { baseUnit: 'kg', multiplier: 0.001 },
    litre: { baseUnit: 'litre', multiplier: 1 },
  },
  waste: {
    kg: { baseUnit: 'kg', multiplier: 1 },
    g: { baseUnit: 'kg', multiplier: 0.001 },
    tonne: { baseUnit: 'kg', multiplier: 1000 },
  },
};

/**
 * Deterministically calculate carbon emissions:
 *   emissionsKgCO2e = normalizedActivityQuantity * applicableEmissionFactor
 */
export async function calculateEmission(input) {
  const conversion = UNIT_CONVERSIONS[input.category]?.[input.inputUnit] || {
    baseUnit: input.inputUnit,
    multiplier: 1,
  };
  const normalizedQuantity = input.quantity * conversion.multiplier;

  const match = await findApplicableFactor({
    category: input.category,
    activityType: input.activityType,
    treatmentMethod: input.treatmentMethod ?? null,
    inputUnit: conversion.baseUnit,
    region: input.region,
    version: input.version,
  });

  if (!match) {
    throw new AppError(
      `No active emission factor found for ${input.category}/${input.activityType} (${input.inputUnit}, region=${input.region}${input.version ? `, version=${input.version}` : ''})`,
      404
    );
  }

  const { factor, regionMatched, usedGlobalFallback } = match;
  const rawEmissions = normalizedQuantity * factor.value;
  const emissionsKgCO2e = Number(rawEmissions.toFixed(6));

  return {
    emissionsKgCO2e,
    quantity: input.quantity,
    inputUnit: input.inputUnit,
    normalizedQuantity: Number(normalizedQuantity.toFixed(6)),
    normalizedUnit: factor.inputUnit,
    outputUnit: factor.outputUnit,
    isIllustrative: Boolean(factor.isDemo),
    regionRequested: input.region,
    regionMatched,
    usedGlobalFallback,
    factor: {
      id: factor._id.toString(),
      category: factor.category,
      activityType: factor.activityType,
      treatmentMethod: factor.treatmentMethod,
      value: factor.value,
      inputUnit: factor.inputUnit,
      outputUnit: factor.outputUnit,
      region: factor.region,
      sourceName: factor.sourceName,
      sourceURL: factor.sourceURL,
      sourceYear: factor.sourceYear,
      version: factor.version,
      isDemo: Boolean(factor.isDemo),
    },
    methodologyNote: factor.validity.methodologyNote,
    boundaries: {
      included: factor.validity.boundariesIncluded,
      excluded: factor.validity.boundariesExcluded,
    },
  };
}
