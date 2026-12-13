import { z } from 'zod';

const tableItemSchema = z.object({
  itemType: z.enum(['product', 'deal', 'drink', 'custom']),
  itemId: z.string().optional(),
  name: z.string().trim().max(120).optional(),
  unitPrice: z.coerce.number().min(0).optional(),
  variantId: z.string().optional().default(''),
  variantName: z.string().trim().max(80).optional().default(''),
  spiceLevel: z.string().trim().max(40).optional().default(''),
  extras: z.array(z.string().trim().max(60)).optional().default([]),
  qty: z.coerce.number().int().min(1).max(50),
});

export const verifyTableCodeSchema = z.object({
  code: z
    .string()
    .trim()
    .regex(/^\d{4}$/, 'Enter the 4-digit table code provided by staff.'),
});

export const submitTableRequestSchema = z.object({
  code: z
    .string()
    .trim()
    .regex(/^\d{4}$/, 'Enter the 4-digit table code provided by staff.'),
  requestId: z
    .string()
    .trim()
    .min(4, 'Missing request ID')
    .max(80),
  items: z
    .array(tableItemSchema)
    .min(1, 'Please select at least one dish.')
    .max(40, 'Too many items in one request.'),
  note: z.string().trim().max(250).optional().default(''),
});

export const approveTableRequestSchema = z.object({
  items: z.array(tableItemSchema).min(1).max(60).optional(),
  note: z.string().trim().max(250).optional(),
  billQrType: z.string().trim().max(30).optional(),
  billQrAccountId: z.string().trim().max(60).optional(),
});

export const rejectTableRequestSchema = z.object({
  reason: z.string().trim().max(200).optional().default(''),
});
