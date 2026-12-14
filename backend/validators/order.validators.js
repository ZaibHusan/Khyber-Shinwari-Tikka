import { z } from 'zod';

const OBJECT_ID_REGEX = /^[0-9a-fA-F]{24}$/;
// Validates Pakistani mobile numbers like 03001234567 or 0300-1234567
const PK_PHONE_REGEX = /^03\d{2}-?\d{7}$/;

// Safely converts JSON strings from multipart/form-data back into JS arrays/objects
const parseJsonField = (val) => {
  if (typeof val === 'string') {
    try {
      return JSON.parse(val);
    } catch {
      return val;
    }
  }
  return val;
};

const cartItemSchema = z.object({
  itemType: z.enum(['product', 'deal', 'drink']),
  itemId: z.string().regex(OBJECT_ID_REGEX, 'Invalid item ID'),
  variantId: z.string().regex(OBJECT_ID_REGEX).optional(),
  variantName: z.string().trim().max(80).optional().default(''),
  spiceLevel: z.string().trim().max(40).optional().default(''),
  extras: z.array(z.string().trim().max(60)).optional().default([]),
  qty: z.coerce.number().int().min(1, 'Quantity must be at least 1').max(50),
});

const localCartItemSchema = z
  .object({
    itemType: z.enum(['product', 'deal', 'drink', 'custom']),
    itemId: z.string().regex(OBJECT_ID_REGEX, 'Invalid item ID').nullable().optional(),
    name: z.string().trim().max(120).optional().default(''),
    unitPrice: z.coerce.number().min(0).optional(),
    variantId: z.string().regex(OBJECT_ID_REGEX).optional(),
    variantName: z.string().trim().max(80).optional().default(''),
    spiceLevel: z.string().trim().max(40).optional().default(''),
    extras: z.array(z.string().trim().max(60)).optional().default([]),
    qty: z.coerce.number().int().min(1, 'Quantity must be at least 1').max(50),
  })
  .superRefine((item, ctx) => {
    if (item.itemType === 'custom') {
      if (!item.name || item.name.trim().length < 1) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Custom item name is required',
        });
      }
      if (item.unitPrice === undefined || Number.isNaN(item.unitPrice) || item.unitPrice < 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Custom item price must be 0 or more',
        });
      }
    } else if (!item.itemId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Invalid item ID',
      });
    }
  });

export const placeOrderSchema = z.object({
  orderType: z.enum(['delivery', 'takeaway', 'dine_in']).default('delivery'),
  tableNumber: z.string().trim().max(30).optional().default(''),

  customer: z.preprocess(
    parseJsonField,
    z.object({
      name: z.string().trim().min(2, 'Your name is required').max(80),
      phone: z
        .string()
        .trim()
        .regex(PK_PHONE_REGEX, 'Enter a valid Pakistani phone number (e.g. 03001234567)'),
      area: z.string().trim().max(80).optional().default(''),
      address: z.string().trim().max(250).optional().default(''),
      notes: z.string().trim().max(300).optional().default(''),
    })
  ),

  items: z.preprocess(
    parseJsonField,
    z.array(cartItemSchema).min(1, 'Your cart is empty')
  ),

  paymentMethod: z.enum(['cod', 'easypaisa', 'jazzcash', 'bank']).default('cod'),
  transactionId: z.string().trim().max(80).optional().default(''),
  orderSource: z.enum(['website', 'whatsapp']).optional().default('website'),

  // Anti-bot honeypot field
  website: z.string().max(0, 'Spam detected').optional(),
});

export const updateOrderStatusSchema = z.object({
  status: z.enum([
    'pending',
    'confirmed',
    'preparing',
    'out_for_delivery',
    'delivered',
    'cancelled',
  ]),
  cancelReason: z.string().trim().max(200).optional().default(''),
  markPaid: z.boolean().optional().default(false),
  paymentMethod: z.enum(['cod', 'card', 'easypaisa', 'jazzcash', 'bank']).optional(),
  transactionId: z.string().trim().max(80).optional(),
});

export const createLocalOrderSchema = z.object({
  orderType: z.enum(['dine_in', 'takeaway']).default('dine_in'),
  tableNumber: z.string().trim().max(40).optional().default(''),
  customer: z
    .object({
      name: z.string().trim().max(80).optional().default(''),
      phone: z
        .string()
        .trim()
        .max(20)
        .refine((val) => !val || PK_PHONE_REGEX.test(val), {
          message: 'Enter a valid Pakistani phone number or leave blank',
        })
        .optional()
        .default(''),
      notes: z.string().trim().max(300).optional().default(''),
    })
    .optional()
    .default({}),
  items: z.array(localCartItemSchema).min(1, 'Select at least one item'),
  paymentMethod: z.enum(['cod', 'card', 'easypaisa', 'jazzcash', 'bank']).default('cod'),
  paymentStatus: z.enum(['unpaid', 'paid']).default('unpaid'),
  billQrType: z.enum(['easypaisa', 'jazzcash', 'bank', 'card', '']).optional().default('easypaisa'),
  billQrAccountId: z.string().trim().max(40).optional().default(''),
  transactionId: z.string().trim().max(80).optional().default(''),
  status: z.enum(['confirmed', 'preparing', 'delivered']).default('preparing'),
  discount: z.coerce.number().min(0).optional().default(0),
});

export const appendOrderItemsSchema = z.object({
  items: z.array(localCartItemSchema).min(1, 'Select at least one item to add'),
  notes: z.string().trim().max(300).optional(),
});

export const verifyPaymentSchema = z.object({
  paymentStatus: z.enum(['unpaid', 'pending_verification', 'paid', 'rejected']),
  paymentMethod: z.enum(['cod', 'card', 'easypaisa', 'jazzcash', 'bank']).optional(),
  transactionId: z.string().trim().max(80).optional(),
});

export const blockCustomerSchema = z.object({
  isBlocked: z.boolean(),
});

export const updateCustomerProfileSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Name must be at least 2 characters')
    .max(80)
    .optional(),
  lastArea: z.string().trim().max(80).optional().default(''),
  lastAddress: z.string().trim().max(250).optional().default(''),
});

const PIN_REGEX = /^\d{4}$/;

export const setCustomerPinSchema = z.object({
  pin: z.string().trim().regex(PIN_REGEX, 'PIN must be exactly 4 digits'),
  currentPin: z.string().trim().regex(PIN_REGEX).optional(),
  orderCode: z.string().trim().max(30).optional(),
});

export const unlockCustomerPinSchema = z.object({
  pin: z.string().trim().regex(PIN_REGEX, 'Enter your 4-digit PIN'),
});
