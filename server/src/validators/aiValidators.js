import { z } from 'zod';

export const aiChatSchema = z.object({
  chatId: z.string().trim().min(1).optional(),
  message: z
    .string({ required_error: 'Message is required' })
    .trim()
    .min(1, 'Message cannot be empty')
    .max(1000, 'Message cannot exceed 1000 characters'),
  history: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        content: z.string().trim().min(1).max(1000),
      })
    )
    .max(10)
    .optional()
    .default([]),
});

export const createCoachChatSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, 'Chat name cannot be empty')
    .max(100, 'Chat name cannot exceed 100 characters')
    .optional()
    .default('New Eco Chat'),
});

export const renameCoachChatSchema = z.object({
  title: z
    .string({ required_error: 'Chat name is required' })
    .trim()
    .min(1, 'Chat name cannot be empty')
    .max(100, 'Chat name cannot exceed 100 characters'),
});
