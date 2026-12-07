import mongoose from 'mongoose';
import {
  placeOrderService,
  trackOrderService,
  getCustomerProfileService,
  getAdminOrdersService,
  updateOrderStatusService,
  verifyOrderPaymentService,
  toggleBlockCustomerService,
} from '../services/order.services.js';

// POST /api/orders (Public)
export const placeOrder = async (req, res) => {
  try {
    const order = await placeOrderService(req.body, req.file);
    return res.status(201).json({
      success: true,
      message: 'Order placed successfully!',
      data: order,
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

// GET /api/orders/customer/:phone (Public)
export const getCustomerProfile = async (req, res) => {
  try {
    const profile = await getCustomerProfileService(req.params.phone);
    return res.status(200).json({ success: true, data: profile });
  } catch (error) {
    console.error('Get Customer Profile Error:', error);
    return res.status(500).json({ success: false, message: 'Server error loading profile' });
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

// PATCH /api/orders/:id/payment (Protected)
export const verifyOrderPayment = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid order ID' });
    }
    const order = await verifyOrderPaymentService(req.params.id, req.body.paymentStatus);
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