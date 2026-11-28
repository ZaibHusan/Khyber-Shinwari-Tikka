import express from 'express';
import {
  getProducts,
  getAdminProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
} from '../controllers/product.controllers.js';
import { authenticateAdmin } from '../middlewears/auth.middlewears.js';
import { validateBody } from '../middlewears/middlewear.validator.js';
import { uploadSingleImage } from '../middlewears/upload.middlewear.js';
import {
  createProductSchema,
  updateProductSchema,
} from '../validators/product.validators.js';

const productRouter = express.Router();

// Public routes
productRouter.get('/', getProducts);
productRouter.get('/admin', authenticateAdmin, getAdminProducts); // Must stay above /:id
productRouter.get('/:id', getProductById);

// Admin CRUD routes
productRouter.post(
  '/',
  authenticateAdmin,
  uploadSingleImage('image'),
  validateBody(createProductSchema),
  createProduct
);

productRouter.put(
  '/:id',
  authenticateAdmin,
  uploadSingleImage('image'),
  validateBody(updateProductSchema),
  updateProduct
);

productRouter.delete('/:id', authenticateAdmin, deleteProduct);

export default productRouter;