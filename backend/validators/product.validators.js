import { z } from 'zod';

const OBJECT_ID_REGEX = /^[0-9a-fA-F]{24}$/;
const MEAT_TYPES = ['mutton', 'chicken', 'beef', 'desi_chicken', 'vegetarian', 'none'];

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

// Reject blank strings before number conversion; allow max 2 decimal places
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
    .refine(
      (num) => Math.round(num * 100) === num * 100,
      'Price can have at most 2 decimal places'
    )
);

const objectIdSchema = z
  .string()
  .trim()
  .regex(OBJECT_ID_REGEX, 'Invalid ID format');

const hasNoDuplicateNames = (items) => {
  const seen = new Set();
  for (const item of items) {
    const key = item.name.trim().toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
  }
  return true;
};

const hasNoDuplicateStrings = (arr) => {
  const seen = new Set();
  for (const val of arr) {
    const key = val.trim().toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
  }
  return true;
};

const variantItemSchema = z.object({
  _id: objectIdSchema.optional(), // Preserved on edit so cart items keep matching
  name: z.string().trim().min(1, 'Variant name is required').max(60),
  portion: z.string().trim().max(80).optional().default(''),
  price: strictPriceSchema,
  isAvailable: booleanFromForm.optional().default(true),
});

const extraItemSchema = z.object({
  _id: objectIdSchema.optional(), // Preserved on edit
  name: z.string().trim().min(1, 'Extra name is required').max(60),
  price: strictPriceSchema,
  isAvailable: booleanFromForm.optional().default(true),
});

const variantsArraySchema = z.preprocess(
  parseJsonField,
  z
    .array(variantItemSchema)
    .min(1, 'At least one portion/variant is required')
    .refine(hasNoDuplicateNames, 'Duplicate variant names are not allowed')
);

const extrasArraySchema = z.preprocess(
  parseJsonField,
  z
    .array(extraItemSchema)
    .refine(hasNoDuplicateNames, 'Duplicate extra names are not allowed')
);

const spiceOptionsSchema = z.preprocess(
  parseJsonField,
  z
    .array(z.string().trim().min(1, 'Spice option cannot be empty').max(30))
    .refine(hasNoDuplicateStrings, 'Duplicate spice options are not allowed')
);

const suggestedDrinksSchema = z.preprocess(
  parseJsonField,
  z
    .array(objectIdSchema)
    .refine(hasNoDuplicateStrings, 'Duplicate suggested drinks are not allowed')
);

export const createProductSchema = z.object({
  name: z.string().trim().min(2, 'Product name must be at least 2 characters').max(80),
  description: z.string().trim().max(400).optional().default(''),
  category: objectIdSchema,
  meatType: z.enum(MEAT_TYPES).optional().default('none'),
  variants: variantsArraySchema,
  spiceOptions: spiceOptionsSchema.optional().default([]),
  extras: extrasArraySchema.optional().default([]),
  suggestedDrinks: suggestedDrinksSchema.optional().default([]),
  isPopular: booleanFromForm.optional().default(false),
  isAvailable: booleanFromForm.optional().default(true),
});

export const updateProductSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  description: z.string().trim().max(400).optional(),
  category: objectIdSchema.optional(),
  meatType: z.enum(MEAT_TYPES).optional(),
  variants: variantsArraySchema.optional(),
  spiceOptions: spiceOptionsSchema.optional(),
  extras: extrasArraySchema.optional(),
  suggestedDrinks: suggestedDrinksSchema.optional(),
  isPopular: booleanFromForm.optional(),
  isAvailable: booleanFromForm.optional(),
});