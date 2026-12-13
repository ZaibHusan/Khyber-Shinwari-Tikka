import express from 'express';
import {
  getPublicTablesList,
  getPublicTableState,
  verifyTableCode,
  submitTableRequest,
  submitTablePaymentChoice,
  getPendingTableRequests,
  approveTableRequest,
  rejectTableRequest,
  rotateTableCode,
} from '../controllers/table.controllers.js';
import { authenticateAdmin } from '../middlewears/auth.middlewears.js';
import { validateBody } from '../middlewears/middlewear.validator.js';
import { uploadSingleImage } from '../middlewears/upload.middlewear.js';
import {
  tableCodeRateLimiter,
  tableRequestRateLimiter,
} from '../middlewears/rateLimit.middlewear.js';
import {
  verifyTableCodeSchema,
  submitTableRequestSchema,
  approveTableRequestSchema,
  rejectTableRequestSchema,
} from '../validators/table.validators.js';

const tableRouter = express.Router();

// Admin endpoints (placed before /:tableId to avoid param collisions)
tableRouter.get('/admin/pending-requests', authenticateAdmin, getPendingTableRequests);
tableRouter.post(
  '/admin/requests/:requestId/approve',
  authenticateAdmin,
  validateBody(approveTableRequestSchema),
  approveTableRequest
);
tableRouter.post(
  '/admin/requests/:requestId/reject',
  authenticateAdmin,
  validateBody(rejectTableRequestSchema),
  rejectTableRequest
);
tableRouter.post('/admin/:tableId/rotate-code', authenticateAdmin, rotateTableCode);

// Public dining-table QR endpoints
tableRouter.get('/public/list', getPublicTablesList);
tableRouter.get('/:tableId/state', getPublicTableState);
tableRouter.post(
  '/:tableId/verify-code',
  tableCodeRateLimiter,
  validateBody(verifyTableCodeSchema),
  verifyTableCode
);
tableRouter.post(
  '/:tableId/request',
  tableRequestRateLimiter,
  validateBody(submitTableRequestSchema),
  submitTableRequest
);
tableRouter.post(
  '/:tableId/payment-choice',
  tableRequestRateLimiter,
  uploadSingleImage('paymentScreenshot'),
  submitTablePaymentChoice
);

export default tableRouter;
