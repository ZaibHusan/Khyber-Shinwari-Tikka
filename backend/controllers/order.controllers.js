import mongoose from 'mongoose';
import {
  placeOrderService,
  trackOrderService,
  getCustomerProfileService,
  updateCustomerProfileService,
  setCustomerPinService,
  unlockCustomerWithPinService,
  getAdminOrdersService,
  getAdminCustomersService,
  updateOrderStatusService,
  deleteOrderService,
  markOrderRefundedService,
  verifyOrderPaymentService,
  toggleBlockCustomerService,
  resetCustomerPinService,
  deleteCustomerService,
  createLocalOrderService,
  appendOrderItemsService,
  getAdminDashboardStatsService,
} from '../services/order.services.js';
import {
  getDeviceTokenFromReq,
  setDeviceCookie,
} from '../utils/customerAuth.util.js';
import { syncOrderToKpra, sendCreditNoteForOrder } from '../services/kpra.services.js';

// POST /api/orders (Public)
export const placeOrder = async (req, res) => {
  try {
    const rawDeviceToken = getDeviceTokenFromReq(req);
    const { order, hasPin, issuedDeviceToken } = await placeOrderService(
      req.body,
      req.file,
      rawDeviceToken
    );
    if (issuedDeviceToken) {
      setDeviceCookie(res, req, issuedDeviceToken);
    }
    return res.status(201).json({
      success: true,
      message: 'Order placed successfully!',
      data: order,
      hasPin,
    });
  } catch (error) {
    console.error('Place Order Error:', error);
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || 'Server error placing order',
    });
  }
};

// GET /api/orders/track/:orderCode (Public)
export const trackOrder = async (req, res) => {
  try {
    const order = await trackOrderService(req.params.orderCode);
    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }
    return res.status(200).json({ success: true, data: order });
  } catch (error) {
    console.error('Track Order Error:', error);
    return res.status(500).json({ success: false, message: 'Server error tracking order' });
  }
};

// GET /api/orders/customer/:phone (Public, Device-Locked)
export const getCustomerProfile = async (req, res) => {
  try {
    const rawDeviceToken = getDeviceTokenFromReq(req);
    const profile = await getCustomerProfileService(req.params.phone, rawDeviceToken);
    return res.status(200).json({ success: true, data: profile });
  } catch (error) {
    if (error.statusCode) {
      return res.status(error.statusCode).json({ success: false, message: error.message });
    }
    console.error('Get Customer Profile Error:', error);
    return res.status(500).json({ success: false, message: 'Server error loading profile' });
  }
};

// POST /api/orders/customer/:phone/pin (Set or change 4-digit PIN)
export const setCustomerPin = async (req, res) => {
  try {
    const rawDeviceToken = getDeviceTokenFromReq(req);
    const result = await setCustomerPinService(req.params.phone, req.body, rawDeviceToken);
    if (result.issuedDeviceToken) {
      setDeviceCookie(res, req, result.issuedDeviceToken);
    }
    return res.status(200).json({
      success: true,
      message: '4-digit PIN saved! Your account is now protected.',
      data: { hasPin: result.hasPin, deviceVerified: result.deviceVerified },
    });
  } catch (error) {
    console.error('Set Customer PIN Error:', error);
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || 'Server error saving PIN',
    });
  }
};

// POST /api/orders/customer/:phone/unlock (Unlock profile on new device using 4-digit PIN)
export const unlockCustomerWithPin = async (req, res) => {
  try {
    const rawDeviceToken = getDeviceTokenFromReq(req);
    const result = await unlockCustomerWithPinService(
      req.params.phone,
      req.body.pin,
      rawDeviceToken
    );
    if (result.issuedDeviceToken) {
      setDeviceCookie(res, req, result.issuedDeviceToken);
    }
    const { issuedDeviceToken: _omit, ...profileData } = result;
    return res.status(200).json({
      success: true,
      message: 'Account unlocked on this device!',
      data: profileData,
    });
  } catch (error) {
    console.error('Unlock Customer Error:', error);
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || 'Server error unlocking account',
    });
  }
};

// GET /api/orders/admin (Protected)
export const getAdminOrders = async (req, res) => {
  try {
    const data = await getAdminOrdersService(req.query);
    return res.status(200).json({ success: true, data });
  } catch (error) {
    console.error('Get Admin Orders Error:', error);
    return res.status(500).json({ success: false, message: 'Server error loading orders' });
  }
};

// PATCH /api/orders/:id/status (Protected)
export const updateOrderStatus = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid order ID' });
    }
    const order = await updateOrderStatusService(req.params.id, req.body);
    return res.status(200).json({
      success: true,
      message: `Order marked as ${order.status}`,
      data: order,
    });
  } catch (error) {
    console.error('Update Order Status Error:', error);
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || 'Server error updating order',
    });
  }
};

// DELETE /api/orders/:id (Protected — permanently delete order & recalculate trust/totals)
export const deleteOrder = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid order ID' });
    }
    const order = await deleteOrderService(req.params.id);
    return res.status(200).json({
      success: true,
      message: `Order #${order.orderCode} deleted and totals updated.`,
      data: { _id: order._id, orderCode: order.orderCode },
    });
  } catch (error) {
    console.error('Delete Order Error:', error);
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || 'Server error deleting order',
    });
  }
};

// PATCH /api/orders/:id/refund (Protected — Mark cancelled paid order as refunded)
export const markOrderRefunded = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid order ID' });
    }
    const order = await markOrderRefundedService(req.params.id, req.body?.refundNote);
    return res.status(200).json({
      success: true,
      message: `Order #${order.orderCode} marked as Refunded.`,
      data: order,
    });
  } catch (error) {
    console.error('Mark Refund Error:', error);
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || 'Server error updating refund',
    });
  }
};

// POST /api/orders/:id/kpra-retry (Protected — Manually retry KPRA invoice or credit note)
export const retryOrderKpraSync = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid order ID' });
    }
    let order = await syncOrderToKpra(req.params.id);
    if (!order) {
      order = await sendCreditNoteForOrder(req.params.id, req.body?.reason || 'Order cancelled');
    }
    if (!order) {
      return res.status(400).json({
        success: false,
        message: 'Order is already synced or KPRA sync is not applicable.',
      });
    }
    const synced = order.kpra?.syncStatus === 'synced' || order.kpra?.creditNoteStatus === 'synced';
    return res.status(200).json({
      success: synced,
      message: synced
        ? `KPRA synced for #${order.orderCode}!`
        : order.kpra?.lastError || order.kpra?.creditNoteError || 'KPRA sync failed.',
      data: order,
    });
  } catch (error) {
    console.error('Retry KPRA Error:', error);
    return res.status(500).json({ success: false, message: 'Server error retrying KPRA sync' });
  }
};

// PATCH /api/orders/:id/payment (Protected)
export const verifyOrderPayment = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid order ID' });
    }
    const order = await verifyOrderPaymentService(req.params.id, req.body);
    return res.status(200).json({
      success: true,
      message: `Payment marked as ${order.paymentStatus}`,
      data: order,
    });
  } catch (error) {
    console.error('Verify Payment Error:', error);
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || 'Server error updating payment',
    });
  }
};

// PATCH /api/orders/customer/:phone (Device-Verified)
export const updateCustomerProfile = async (req, res) => {
  try {
    const rawDeviceToken = getDeviceTokenFromReq(req);
    const customer = await updateCustomerProfileService(
      req.params.phone,
      req.body,
      rawDeviceToken
    );
    return res.status(200).json({
      success: true,
      message: 'Profile updated successfully',
      data: customer,
    });
  } catch (error) {
    console.error('Update Customer Profile Error:', error);
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || 'Server error updating profile',
    });
  }
};

// GET /api/orders/admin/customers (Protected)
export const getAdminCustomers = async (req, res) => {
  try {
    const data = await getAdminCustomersService(req.query);
    return res.status(200).json({ success: true, data });
  } catch (error) {
    console.error('Get Admin Customers Error:', error);
    return res.status(500).json({ success: false, message: 'Server error loading customers' });
  }
};

// PATCH /api/orders/customer/:phone/block (Protected)
export const toggleBlockCustomer = async (req, res) => {
  try {
    const customer = await toggleBlockCustomerService(
      req.params.phone,
      req.body.isBlocked
    );
    return res.status(200).json({
      success: true,
      message: customer.isBlocked ? 'Phone number blocked' : 'Phone number unblocked',
      data: customer,
    });
  } catch (error) {
    console.error('Block Customer Error:', error);
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || 'Server error updating block status',
    });
  }
};

// DELETE /api/orders/customer/:phone/pin (Protected — Admin resets forgotten PIN)
export const resetCustomerPin = async (req, res) => {
  try {
    await resetCustomerPinService(req.params.phone);
    return res.status(200).json({
      success: true,
      message: 'Customer PIN cleared. They can set a new 4-digit PIN on their next visit.',
    });
  } catch (error) {
    console.error('Reset Customer PIN Error:', error);
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || 'Server error resetting PIN',
    });
  }
};

// DELETE /api/orders/customer/:phone (Protected — Delete customer & all associated orders/details)
export const deleteCustomer = async (req, res) => {
  try {
    const result = await deleteCustomerService(req.params.phone);
    return res.status(200).json({
      success: true,
      message:
        result.deletedOrdersCount > 0
          ? `Deleted ${result.name} (${result.phone}) and ${result.deletedOrdersCount} order record(s).`
          : `Deleted customer ${result.name} (${result.phone}) permanently.`,
      data: result,
    });
  } catch (error) {
    console.error('Delete Customer Error:', error);
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || 'Server error deleting customer',
    });
  }
};

// GET /api/orders/admin/dashboard-stats?period=today (Protected)
export const getAdminDashboardStats = async (req, res) => {
  try {
    const data = await getAdminDashboardStatsService(req.query?.period);
    return res.status(200).json({ success: true, data });
  } catch (error) {
    console.error('Get Dashboard Stats Error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error loading dashboard statistics',
    });
  }
};

// POST /api/orders/admin/local (Protected)
export const createLocalOrder = async (req, res) => {
  try {
    const order = await createLocalOrderService(req.body);
    return res.status(201).json({
      success: true,
      message: `Counter order #${order.orderCode} created!`,
      data: order,
    });
  } catch (error) {
    console.error('Create Local Order Error:', error);
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || 'Server error creating local order',
    });
  }
};

// PATCH /api/orders/admin/:id/items (Protected)
export const appendOrderItems = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid order ID' });
    }
    const result = await appendOrderItemsService(req.params.id, req.body);
    return res.status(200).json({
      success: true,
      message: `Added items to order #${result.order.orderCode}`,
      data: result,
    });
  } catch (error) {
    console.error('Append Order Items Error:', error);
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || 'Server error adding items to order',
    });
  }
};