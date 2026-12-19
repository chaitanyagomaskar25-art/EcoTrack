import { z } from 'zod';
import {
  ALLOWED_ACTIVITY_TYPES,
  ALLOWED_UNITS,
  WASTE_TREATMENT_METHODS,
} from './carbonValidators.js';

export const WASTE_STREAMS = ['wet', 'dry', 'recyclable', 'food'];

function validateCategoryFields(data, ctx) {
  if (data.category && data.activityType) {
    const allowedActivities = ALLOWED_ACTIVITY_TYPES[data.category] || [];
    if (!allowedActivities.includes(data.activityType)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['activityType'],
        message: `Activity type '${data.activityType}' is not valid for category '${data.category}'.`,
      });
    }
  }

  if (data.category && data.inputUnit) {
    const allowedUnits = ALLOWED_UNITS[data.category] || [];
    if (!allowedUnits.includes(data.inputUnit)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['inputUnit'],
        message: `Incompatible unit '${data.inputUnit}' for category '${data.category}'. Allowed: ${allowedUnits.join(', ')}`,
      });
    }
  }

  if (data.category === 'waste') {
    if (!data.treatmentMethod || !WASTE_TREATMENT_METHODS.includes(data.treatmentMethod)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['treatmentMethod'],
        message: `Waste records require a valid treatmentMethod (${WASTE_TREATMENT_METHODS.join(', ')})`,
      });
    }
    if (!data.wasteStream || !WASTE_STREAMS.includes(data.wasteStream)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['wasteStream'],
        message: `Waste records require a valid wasteStream (${WASTE_STREAMS.join(', ')})`,
      });
    }
  }
}

export const createActivitySchema = z
  .object({
    category: z.enum(['transportation', 'electricity', 'fuel', 'waste']),
    activityType: z.string().trim().toLowerCase().min(1),
    wasteStream: z.enum(['wet', 'dry', 'recyclable', 'food']).optional().nullable(),
    treatmentMethod: z
      .enum(['landfill', 'recycling', 'composting', 'incineration'])
      .optional()
      .nullable(),
    quantity: z
      .number({ invalid_type_error: 'Quantity must be a valid number' })
      .finite('Quantity must be finite')
      .positive('Quantity must be greater than 0'),
    inputUnit: z.string().trim().min(1),
    region: z.string().trim().toUpperCase().min(2).max(16).optional().default('GLOBAL'),
    activityDate: z.coerce.date().optional(),
    notes: z.string().trim().max(300).optional().default(''),
  })
  .superRefine(validateCategoryFields);

export const updateActivitySchema = z
  .object({
    category: z.enum(['transportation', 'electricity', 'fuel', 'waste']).optional(),
    activityType: z.string().trim().toLowerCase().min(1).optional(),
    wasteStream: z.enum(['wet', 'dry', 'recyclable', 'food']).optional().nullable(),
    treatmentMethod: z
      .enum(['landfill', 'recycling', 'composting', 'incineration'])
      .optional()
      .nullable(),
    quantity: z
      .number({ invalid_type_error: 'Quantity must be a valid number' })
      .finite('Quantity must be finite')
      .positive('Quantity must be greater than 0')
      .optional(),
    inputUnit: z.string().trim().min(1).optional(),
    region: z.string().trim().toUpperCase().min(2).max(16).optional(),
    activityDate: z.coerce.date().optional(),
    notes: z.string().trim().max(300).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided for update',
  });

export const listActivitiesQuerySchema = z.object({
  category: z.enum(['transportation', 'electricity', 'fuel', 'waste']).optional(),
  startDate: z.coerce.date().optional(),
  endDate: z.coerce.date().optional(),
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(100).optional().default(20),
});
