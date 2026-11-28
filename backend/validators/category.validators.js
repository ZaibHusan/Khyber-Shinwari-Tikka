import { z } from 'zod';

const booleanFromForm = z.preprocess((val) => {
  if (val === 'true' || val === true) return true;
  if (val === 'false' || val === false) return false;
  return val;
}, z.boolean());

export const createCategorySchema = z.object({
  name: z
    .string({ required_error: 'Category name is required' })
    .trim()
    .min(2, 'Category name must be at least 2 characters')
    .max(60, 'Category name cannot exceed 60 characters'),
  description: z.string().trim().max(300).optional().default(''),
  displayOrder: z.coerce.number().int().min(1).optional(),
  isActive: booleanFromForm.optional().default(true),
});

export const updateCategorySchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Category name must be at least 2 characters')
    .max(60, 'Category name cannot exceed 60 characters')
    .optional(),
  description: z.string().trim().max(300).optional(),
  displayOrder: z.coerce.number().int().min(1).optional(),
  isActive: booleanFromForm.optional(),
});

export const reorderCategoriesSchema = z.object({
  orderedIds: z
    .array(z.string().min(1, 'Category ID cannot be empty'))
    .min(1, 'Provide at least one category ID to reorder'),
});