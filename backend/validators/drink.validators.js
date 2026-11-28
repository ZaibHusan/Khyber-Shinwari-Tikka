import { z } from 'zod';

const booleanFromForm = z.preprocess((val) => {
  if (val === 'true' || val === true) return true;
  if (val === 'false' || val === false) return false;
  return val;
}, z.boolean());

const parseJsonArray = (val) => {
  if (typeof val === 'string') {
    try {
      return JSON.parse(val);
    } catch {
      return val;
    }
  }
  return val;
};

const variantItemSchema = z.object({
  size: z.string().trim().min(1, 'Size name is required').max(40),
  price: z.coerce.number().min(0, 'Price must be 0 or greater'),
  isAvailable: booleanFromForm.optional().default(true),
});

const DRINK_TYPES = [
  'soft_drink',
  'mineral_water',
  'traditional_beverage',
  'mocktail_juice',
  'hot_beverage',
];

export const createDrinkSchema = z.object({
  name: z
    .string({ required_error: 'Drink name is required' })
    .trim()
    .min(2, 'Drink name must be at least 2 characters')
    .max(60, 'Drink name cannot exceed 60 characters'),
  type: z.enum(DRINK_TYPES, {
    errorMap: () => ({ message: 'Select a valid drink type' }),
  }),
  description: z.string().trim().max(250).optional().default(''),
  variants: z.preprocess(
    parseJsonArray,
    z.array(variantItemSchema).min(1, 'Add at least one size and price')
  ),
  isAvailable: booleanFromForm.optional().default(true),
});

export const updateDrinkSchema = z.object({
  name: z.string().trim().min(2).max(60).optional(),
  type: z.enum(DRINK_TYPES).optional(),
  description: z.string().trim().max(250).optional(),
  variants: z
    .preprocess(
      parseJsonArray,
      z.array(variantItemSchema).min(1, 'Add at least one size and price')
    )
    .optional(),
  isAvailable: booleanFromForm.optional(),
});