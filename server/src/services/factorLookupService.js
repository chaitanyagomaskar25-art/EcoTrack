import EmissionFactor from '../models/EmissionFactor.js';

/**
 * Look up the applicable active emission factor for a given activity.
 * Prefers an exact regional match and falls back to GLOBAL when needed.
 */
export async function findApplicableFactor({
  category,
  activityType,
  treatmentMethod = null,
  inputUnit,
  region = 'GLOBAL',
  version,
}) {
  const normalizedRegion = (region || 'GLOBAL').toUpperCase();
  const baseQuery = {
    category,
    activityType: activityType.toLowerCase(),
    treatmentMethod: category === 'waste' ? treatmentMethod : null,
    inputUnit,
    'validity.isActive': true,
  };

  if (version) {
    baseQuery.version = version;
  }

  const sortOrder = { sourceYear: -1, version: -1 };

  const regionalFactor = await EmissionFactor.findOne({
    ...baseQuery,
    region: normalizedRegion,
  })
    .sort(sortOrder)
    .lean();

  if (regionalFactor) {
    return {
      factor: regionalFactor,
      regionMatched: normalizedRegion,
      usedGlobalFallback: false,
    };
  }

  if (normalizedRegion !== 'GLOBAL') {
    const globalFactor = await EmissionFactor.findOne({
      ...baseQuery,
      region: 'GLOBAL',
    })
      .sort(sortOrder)
      .lean();

    if (globalFactor) {
      return {
        factor: globalFactor,
        regionMatched: 'GLOBAL',
        usedGlobalFallback: true,
      };
    }
  }

  return null;
}

/**
 * List active emission factors with optional filtering.
 */
export async function listFactors(filters = {}) {
  const query = { 'validity.isActive': true };

  if (filters.category) query.category = filters.category;
  if (filters.activityType) query.activityType = filters.activityType.toLowerCase();
  if (filters.region) query.region = filters.region.toUpperCase();
  if (filters.version) query.version = filters.version;

  return EmissionFactor.find(query)
    .sort({ category: 1, activityType: 1, region: 1, version: -1 })
    .lean();
}
