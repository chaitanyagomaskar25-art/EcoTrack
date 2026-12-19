import { z } from 'zod';

const locationSchema = z
  .object({
    country: z.string().trim().max(80).optional().default(''),
    region: z.string().trim().max(80).optional().default(''),
    city: z.string().trim().max(80).optional().default(''),
  })
  .optional();

export const registerSchema = z.object({
  name: z
    .string({ required_error: 'Name is required' })
    .trim()
    .min(2, 'Name must be at least 2 characters')
    .max(80, 'Name cannot exceed 80 characters'),
  email: z
    .string({ required_error: 'Email is required' })
    .trim()
    .toLowerCase()
    .email('Please provide a valid email address'),
  password: z
    .string({ required_error: 'Password is required' })
    .min(8, 'Password must be at least 8 characters')
    .max(128, 'Password cannot exceed 128 characters'),
  accountType: z
    .enum(['individual', 'household', 'business'])
    .optional()
    .default('individual'),
  location: locationSchema,
});

export const loginSchema = z.object({
  email: z
    .string({ required_error: 'Email is required' })
    .trim()
    .toLowerCase()
    .email('Please provide a valid email address'),
  password: z
    .string({ required_error: 'Password is required' })
    .min(1, 'Password is required'),
});

export const updateProfileSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, 'Name must be at least 2 characters')
      .max(80, 'Name cannot exceed 80 characters')
      .optional(),
    accountType: z.enum(['individual', 'household', 'business']).optional(),
    location: locationSchema,
  })
  .refine(
    (data) =>
      data.name !== undefined ||
      data.accountType !== undefined ||
      data.location !== undefined,
    { message: 'At least one profile field must be provided' }
  );
