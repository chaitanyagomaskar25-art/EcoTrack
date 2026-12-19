import { z } from 'zod';
import {
  ALLOWED_ACTIVITY_TYPES,
  ALLOWED_UNITS,
  WASTE_TREATMENT_METHODS,
} from './carbonValidators.js';

const scenarioLegSchema = z
  .object({
    category: z.enum(['transportation', 'electricity', 'fuel', 'waste']),
    activityType: z.string().trim().toLowerCase().min(1),
    treatmentMethod: z
      .enum(['landfill', 'recycling', 'composting', 'incineration'])
      .optional()
      .nullable(),
    quantity: z
      .number({ invalid_type_error: 'Quantity must be a valid number' })
      .finite()
      .positive('Quantity must be greater than 0'),
    frequency: z
      .number({ invalid_type_error: 'Frequency must be a valid number' })
      .finite()
      .positive('Frequency must be greater than 0')
      .optional()
      .default(1),
    inputUnit: z.string().trim().min(1),
    region: z.string().trim().toUpperCase().min(2).max(16).optional().default('GLOBAL'),
  })
  .superRefine((data, ctx) => {
    const allowedActivities = ALLOWED_ACTIVITY_TYPES[data.category] || [];
    if (!allowedActivities.includes(data.activityType)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['activityType'],
        message: `Activity type '${data.activityType}' is not valid for category '${data.category}'.`,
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
          message: `Waste scenarios require a valid treatmentMethod (${WASTE_TREATMENT_METHODS.join(', ')})`,
        });
      }
    }
  });

export const simulateCalculateSchema = z.object({
  baseline: scenarioLegSchema,
  simulated: scenarioLegSchema,
});

export const saveScenarioSchema = z.object({
  name: z
    .string({ required_error: 'Scenario name is required' })
    .trim()
    .min(2, 'Scenario name must be at least 2 characters')
    .max(100, 'Scenario name cannot exceed 100 characters'),
  sourceActivityId: z.string().trim().optional().nullable(),
  baseline: scenarioLegSchema,
  simulated: scenarioLegSchema,
});
