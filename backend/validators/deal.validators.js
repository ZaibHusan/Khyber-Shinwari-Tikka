import { z } from 'zod';

const OBJECT_ID_REGEX = /^[0-9a-fA-F]{24}$/;
const ITEM_TYPES = ['product', 'drink', 'custom'];

// Convert "true"/"false" strings from multipart/form-data
const booleanFromForm = z.preprocess((val) => {
  if (val === 'true' || val === true) return true;
  if (val === 'false' || val === false) return false;
  return val;
}, z.boolean());

// Parse JSON strings from multipart/form-data safely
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

// Strict number validation for prices
const strictPriceSchema = z.preprocess(
  (val) => {
    if (val === '' || val === null || val === undefined) return NaN;
    if (typeof val === 'string' && val.trim() === '') return NaN;
    return Number(val);
  },
  z
    .number({ invalid_type_error: 'Price must be a valid number' })
    .finite('Price must be a valid number')
    .min(0, 'Price cannot be negative')
);

const optionalNumberSchema = z.preprocess((val) => {
  if (val === '' || val === null || val === undefined) return 0;
  return Number(val);
}, z.number().finite().min(0));

const optionalObjectIdSchema = z
  .string()
  .trim()
  .regex(OBJECT_ID_REGEX, 'Invalid ID format')
  .nullable()
  .optional();

const dealItemSchema = z.object({
  _id: optionalObjectIdSchema,
  itemType: z.enum(ITEM_TYPES).optional().default('custom'),
  product: optionalObjectIdSchema.default(null),
  drink: optionalObjectIdSchema.default(null),
  name: z.string().trim().min(1, 'Item name is required').max(120),
  qty: z.string().trim().min(1, 'Quantity / portion is required').max(60),
  unitPrice: optionalNumberSchema.optional().default(0),
});

const includedItemsArraySchema = z.preprocess(
  parseJsonField,
  z.array(dealItemSchema).min(1, 'A deal must include at least one item')
);

export const createDealSchema = z.object({
  name: z.string().trim().min(2, 'Deal name is required').max(120),
  badge: z.string().trim().max(50).optional().default(''),
  description: z.string().trim().max(500).optional().default(''),
  price: strictPriceSchema,
  originalValue: optionalNumberSchema.optional().default(0),
  includedItems: includedItemsArraySchema,
  optionalChoices: z.string().trim().max(300).optional().default(''),
  startDate: z.string().trim().max(60).optional().default('Always Active'),
  endDate: z.string().trim().max(60).optional().default('Ongoing'),
  isActive: booleanFromForm.optional().default(true),
  isFeatured: booleanFromForm.optional().default(false),
  sortOrder: optionalNumberSchema.optional().default(0),
});

export const updateDealSchema = z.object({
  name: z.string().trim().min(2, 'Deal name is required').max(120).optional(),
  badge: z.string().trim().max(50).optional(),
  description: z.string().trim().max(500).optional(),
  price: strictPriceSchema.optional(),
  originalValue: optionalNumberSchema.optional(),
  includedItems: includedItemsArraySchema.optional(),
  optionalChoices: z.string().trim().max(300).optional(),
  startDate: z.string().trim().max(60).optional(),
  endDate: z.string().trim().max(60).optional(),
  isActive: booleanFromForm.optional(),
  isFeatured: booleanFromForm.optional(),
  sortOrder: optionalNumberSchema.optional(),
});