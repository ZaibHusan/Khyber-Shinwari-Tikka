import express from 'express';
import {
  placeOrder,
  trackOrder,
  getCustomerProfile,
  updateCustomerProfile,
  setCustomerPin,
  unlockCustomerWithPin,
  getAdminOrders,
  getAdminCustomers,
  updateOrderStatus,
  deleteOrder,
  markOrderRefunded,
  retryOrderKpraSync,
  verifyOrderPayment,
  toggleBlockCustomer,
  resetCustomerPin,
  deleteCustomer,
  getAdminDashboardStats,
  createLocalOrder,
  appendOrderItems,
} from '../controllers/order.controllers.js';
import { authenticateAdmin } from '../middlewears/auth.middlewears.js';
import { validateBody } from '../middlewears/middlewear.validator.js';
import { uploadSingleImage } from '../middlewears/upload.middlewear.js';
import { orderRateLimiter, customerPinRateLimiter } from '../middlewears/rateLimit.middlewear.js';
import {
  placeOrderSchema,
  updateOrderStatusSchema,
  verifyPaymentSchema,
  blockCustomerSchema,
  updateCustomerProfileSchema,
  setCustomerPinSchema,
  unlockCustomerPinSchema,
  createLocalOrderSchema,
  appendOrderItemsSchema,
} from '../validators/order.validators.js';

const orderRouter = express.Router();

// LESSON (Route Order): Fixed paths like /admin, /track/:code, /customer/:phone
// must ALWAYS sit ABOVE /:id routes so Express doesn't confuse "admin" with an ID.

// Public Routes
orderRouter.post(
  '/',
  orderRateLimiter,
  uploadSingleImage('paymentScreenshot'),
  validateBody(placeOrderSchema),
  placeOrder
);
orderRouter.get('/track/:orderCode', trackOrder);
orderRouter.get('/customer/:phone', getCustomerProfile);
orderRouter.post(
  '/customer/:phone/pin',
  customerPinRateLimiter,
  validateBody(setCustomerPinSchema),
  setCustomerPin
);
orderRouter.post(
  '/customer/:phone/unlock',
  customerPinRateLimiter,
  validateBody(unlockCustomerPinSchema),
  unlockCustomerWithPin
);
orderRouter.patch(
  '/customer/:phone',
  validateBody(updateCustomerProfileSchema),
  updateCustomerProfile
);

// Admin Protected Routes
orderRouter.get('/admin/dashboard-stats', authenticateAdmin, getAdminDashboardStats);
orderRouter.get('/admin/customers', authenticateAdmin, getAdminCustomers);
orderRouter.post(
  '/admin/local',
  authenticateAdmin,
  validateBody(createLocalOrderSchema),
  createLocalOrder
);
orderRouter.patch(
  '/admin/:id/items',
  authenticateAdmin,
  validateBody(appendOrderItemsSchema),
  appendOrderItems
);
orderRouter.get('/admin', authenticateAdmin, getAdminOrders);
orderRouter.patch(
  '/customer/:phone/block',
  authenticateAdmin,
  validateBody(blockCustomerSchema),
  toggleBlockCustomer
);
orderRouter.delete(
  '/customer/:phone/pin',
  authenticateAdmin,
  resetCustomerPin
);
orderRouter.delete(
  '/customer/:phone',
  authenticateAdmin,
  deleteCustomer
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
orderRouter.delete('/:id', authenticateAdmin, deleteOrder);
orderRouter.patch('/:id/refund', authenticateAdmin, markOrderRefunded);
orderRouter.post('/:id/kpra-retry', authenticateAdmin, retryOrderKpraSync);

export default orderRouter;