import express from 'express';
import {
  getDeals,
  getAdminDeals,
  getDealById,
  createDeal,
  updateDeal,
  deleteDeal,
} from '../controllers/deal.controllers.js';
import { authenticateAdmin } from '../middlewears/auth.middlewears.js';
import { validateBody } from '../middlewears/middlewear.validator.js';
import { uploadSingleImage } from '../middlewears/upload.middlewear.js';
import {
  createDealSchema,
  updateDealSchema,
} from '../validators/deal.validators.js';

const dealRouter = express.Router();

// Public routes
dealRouter.get('/', getDeals);
dealRouter.get('/admin', authenticateAdmin, getAdminDeals); // Must stay above /:id
dealRouter.get('/:id', getDealById);

// Admin CRUD routes
dealRouter.post(
  '/',
  authenticateAdmin,
  uploadSingleImage('image'),
  validateBody(createDealSchema),
  createDeal
);

dealRouter.put(
  '/:id',
  authenticateAdmin,
  uploadSingleImage('image'),
  validateBody(updateDealSchema),
  updateDeal
);

dealRouter.delete('/:id', authenticateAdmin, deleteDeal);

export default dealRouter;
