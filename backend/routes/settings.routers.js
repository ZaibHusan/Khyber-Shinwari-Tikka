import express from 'express';
import {
  getPublicSettings,
  getAdminSettings,
  updateSettings,
  addBanner,
  deleteBanner,
  testKpraConnection,
  testEmailNotification,
} from '../controllers/settings.controllers.js';
import { authenticateAdmin } from '../middlewears/auth.middlewears.js';
import { validateBody } from '../middlewears/middlewear.validator.js';
import { uploadSingleImage } from '../middlewears/upload.middlewear.js';
import {
  updateSettingsSchema,
  addBannerSchema,
} from '../validators/settings.validators.js';

const settingsRouter = express.Router();

// Public
settingsRouter.get('/', getPublicSettings);

// Admin
settingsRouter.get('/admin', authenticateAdmin, getAdminSettings);
settingsRouter.put('/', authenticateAdmin, validateBody(updateSettingsSchema), updateSettings);
settingsRouter.post('/kpra/test', authenticateAdmin, testKpraConnection);
settingsRouter.post('/email/test', authenticateAdmin, testEmailNotification);

// Hero Banners
settingsRouter.post(
  '/banners',
  authenticateAdmin,
  uploadSingleImage('image'),
  validateBody(addBannerSchema),
  addBanner
);
settingsRouter.delete('/banners/:bannerId', authenticateAdmin, deleteBanner);

export default settingsRouter;