import { z } from 'zod';

export const ALLOWED_ACTIVITY_TYPES = {
  transportation: ['car', 'motorcycle', 'bus', 'train'],
  electricity: ['grid_electricity', 'solar_electricity', 'renewable_tariff', 'diesel_generator'],
  fuel: ['lpg', 'petrol', 'diesel', 'natural_gas'],
  waste: ['municipal_waste', 'food_waste', 'plastic_waste', 'paper_waste'],
};

export const ALLOWED_UNITS = {
  transportation: ['km', 'mi', 'm'],
  electricity: ['kWh', 'MWh', 'Wh'],
  fuel: ['kg', 'g', 'litre'],
  waste: ['kg', 'g', 'tonne'],
};

export const WASTE_TREATMENT_METHODS = [
  'landfill',
  'recycling',
  'composting',
  'incineration',
];

export const calculateCarbonSchema = z
  .object({
    category: z.enum(['transportation', 'electricity', 'fuel', 'waste']),
    activityType: z.string().trim().toLowerCase().min(1, 'Activity type is required'),
    treatmentMethod: z
      .string()
      .trim()
      .toLowerCase()
      .optional()
      .nullable(),
    quantity: z
      .number({ invalid_type_error: 'Quantity must be a valid number' })
      .finite('Quantity must be finite')
      .positive('Quantity must be greater than 0'),
    inputUnit: z.string().trim().min(1, 'Input unit is required'),
    region: z.string().trim().toUpperCase().min(2).max(16).optional().default('GLOBAL'),
    version: z.string().trim().min(1).optional(),
  })
  .superRefine((data, ctx) => {
    const allowedActivities = ALLOWED_ACTIVITY_TYPES[data.category] || [];
    if (!allowedActivities.includes(data.activityType)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['activityType'],
        message: `Activity type '${data.activityType}' is not valid for category '${data.category}'. Allowed: ${allowedActivities.join(', ')}`,
      });
    }

    const allowedUnits = ALLOWED_UNITS[data.category] || [];
    if (!allowedUnits.includes(data.inputUnit)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['inputUnit'],
        message: `Incompatible unit '${data.inputUnit}' for category '${data.category}'. Allowed: ${allowedUnits.join(', ')}`,
      });
    }

    if (data.category === 'waste') {
      if (!data.treatmentMethod || !WASTE_TREATMENT_METHODS.includes(data.treatmentMethod)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['treatmentMethod'],
          message: `Waste calculations require a valid treatmentMethod (${WASTE_TREATMENT_METHODS.join(', ')})`,
        });
      }
    }
  });

export const listFactorsQuerySchema = z.object({
  category: z.enum(['transportation', 'electricity', 'fuel', 'waste']).optional(),
  activityType: z.string().trim().toLowerCase().optional(),
  region: z.string().trim().toUpperCase().optional(),
  version: z.string().trim().optional(),
});
