import express from 'express';
import {
  getDrinks,
  getAdminDrinks,
  createDrink,
  updateDrink,
  deleteDrink,
} from '../controllers/drink.controllers.js';
import { authenticateAdmin } from '../middlewears/auth.middlewears.js';
import { validateBody } from '../middlewears/middlewear.validator.js';
import { uploadSingleImage } from '../middlewears/upload.middlewear.js';
import {
  createDrinkSchema,
  updateDrinkSchema,
} from '../validators/drink.validators.js';

const drinkRouter = express.Router();

// Public
drinkRouter.get('/', getDrinks);

// Protected Admin Routes
drinkRouter.get('/admin', authenticateAdmin, getAdminDrinks);

drinkRouter.post(
  '/',
  authenticateAdmin,
  uploadSingleImage('image'),
  validateBody(createDrinkSchema),
  createDrink
);

drinkRouter.put(
  '/:id',
  authenticateAdmin,
  uploadSingleImage('image'),
  validateBody(updateDrinkSchema),
  updateDrink
);

drinkRouter.delete('/:id', authenticateAdmin, deleteDrink);

export default drinkRouter;