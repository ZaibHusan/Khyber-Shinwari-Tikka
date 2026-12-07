import express from 'express';
import {
  placeOrder,
  trackOrder,
  getCustomerProfile,
  getAdminOrders,
  updateOrderStatus,
  verifyOrderPayment,
  toggleBlockCustomer,
} from '../controllers/order.controllers.js';
import { authenticateAdmin } from '../middlewears/auth.middlewears.js';
import { validateBody } from '../middlewears/middlewear.validator.js';
import { uploadSingleImage } from '../middlewears/upload.middlewear.js';
import {
  placeOrderSchema,
  updateOrderStatusSchema,
  verifyPaymentSchema,
  blockCustomerSchema,
} from '../validators/order.validators.js';

const orderRouter = express.Router();

// LESSON (Route Order): Fixed paths like /admin, /track/:code, /customer/:phone
// must ALWAYS sit ABOVE /:id routes so Express doesn't confuse "admin" with an ID.

// Public Routes
orderRouter.post(
  '/',
  uploadSingleImage('paymentScreenshot'),
  validateBody(placeOrderSchema),
  placeOrder
);
orderRouter.get('/track/:orderCode', trackOrder);
orderRouter.get('/customer/:phone', getCustomerProfile);

// Admin Protected Routes
orderRouter.get('/admin', authenticateAdmin, getAdminOrders);
orderRouter.patch(
  '/customer/:phone/block',
  authenticateAdmin,
  validateBody(blockCustomerSchema),
  toggleBlockCustomer
);
orderRouter.patch(
  '/:id/status',
  authenticateAdmin,
  validateBody(updateOrderStatusSchema),
  updateOrderStatus
);
orderRouter.patch(
  '/:id/payment',
  authenticateAdmin,
  validateBody(verifyPaymentSchema),
  verifyOrderPayment
);

export default orderRouter;