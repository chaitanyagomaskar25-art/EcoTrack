import { z } from 'zod';

export const analyticsDateQuerySchema = z.object({
  startDate: z.coerce.date().optional(),
  endDate: z.coerce.date().optional(),
});

export const analyticsTrendsQuerySchema = analyticsDateQuerySchema.extend({
  granularity: z.enum(['daily', 'monthly']).optional().default('daily'),
});
