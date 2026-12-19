import { z } from 'zod';

export const createGoalSchema = z
  .object({
    title: z.string().trim().min(2, 'Title must be at least 2 characters').max(100),
    category: z
      .enum(['all', 'transportation', 'electricity', 'fuel', 'waste'])
      .optional()
      .default('all'),
    baselineStartDate: z.coerce.date(),
    baselineEndDate: z.coerce.date(),
    targetStartDate: z.coerce.date(),
    targetEndDate: z.coerce.date(),
    targetType: z.enum(['percentage', 'kgCO2e']),
    targetValue: z.number().finite().positive('Target value must be greater than 0'),
  })
  .superRefine((data, ctx) => {
    if (data.baselineEndDate < data.baselineStartDate) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['baselineEndDate'],
        message: 'Baseline end date must be on or after baseline start date',
      });
    }
    if (data.targetEndDate < data.targetStartDate) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['targetEndDate'],
        message: 'Target end date must be on or after target start date',
      });
    }
    if (data.targetType === 'percentage' && data.targetValue > 100) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['targetValue'],
        message: 'Percentage target cannot exceed 100%',
      });
    }
  });

export const updateGoalSchema = z
  .object({
    title: z.string().trim().min(2).max(100).optional(),
    category: z
      .enum(['all', 'transportation', 'electricity', 'fuel', 'waste'])
      .optional(),
    baselineStartDate: z.coerce.date().optional(),
    baselineEndDate: z.coerce.date().optional(),
    targetStartDate: z.coerce.date().optional(),
    targetEndDate: z.coerce.date().optional(),
    targetType: z.enum(['percentage', 'kgCO2e']).optional(),
    targetValue: z.number().finite().positive().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided for update',
  });

export const createChallengeSchema = z.object({
  title: z.string().trim().min(2).max(100),
  description: z.string().trim().min(4).max(300),
  category: z
    .enum([
      'public_transport',
      'electricity_saving',
      'waste_segregation',
      'walking_cycling',
      'custom',
    ])
    .optional()
    .default('custom'),
  targetCount: z.number().int().min(1).max(365),
  unitLabel: z.string().trim().min(1).max(30).optional().default('days'),
  pointsReward: z.number().int().min(5).max(1000).optional().default(50),
  badgeName: z.string().trim().min(2).max(60).optional().default('Eco Finisher'),
});

export const logChallengeProgressSchema = z.object({
  increment: z.number().int().min(1).max(30).optional().default(1),
  note: z.string().trim().max(200).optional().default(''),
});
