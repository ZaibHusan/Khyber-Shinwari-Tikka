import express from 'express';
import {
  getCategories,
  getAdminCategories,
  createCategory,
  updateCategory,
  reorderCategories,
  deleteCategory,
} from '../controllers/category.controllers.js';
import { authenticateAdmin } from '../middlewears/auth.middlewears.js';
import { validateBody } from '../middlewears/middlewear.validator.js';
import { uploadSingleImage } from '../middlewears/upload.middlewear.js';
import {
  createCategorySchema,
  updateCategorySchema,
  reorderCategoriesSchema,
} from '../validators/category.validators.js';

const categoryRouter = express.Router();

// Public
categoryRouter.get('/', getCategories);

// Protected Admin Routes
categoryRouter.get('/admin', authenticateAdmin, getAdminCategories);
categoryRouter.patch('/reorder', authenticateAdmin, validateBody(reorderCategoriesSchema), reorderCategories);

categoryRouter.post(
  '/',
  authenticateAdmin,
  uploadSingleImage('image'),
  validateBody(createCategorySchema),
  createCategory
);

categoryRouter.put(
  '/:id',
  authenticateAdmin,
  uploadSingleImage('image'),
  validateBody(updateCategorySchema),
  updateCategory
);

categoryRouter.delete('/:id', authenticateAdmin, deleteCategory);

export default categoryRouter;