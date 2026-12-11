import mongoose from 'mongoose';

const orderItemSchema = new mongoose.Schema(
  {
    itemType: {
      type: String,
      enum: ['product', 'deal', 'drink', 'custom'],
      required: true,
    },
    itemId: {
      type: mongoose.Schema.Types.ObjectId,
      required: false,
      default: null,
    },
    // Snapshot fields keep old bills accurate even if menu prices change later
    name: { type: String, required: true, trim: true },
    variantName: { type: String, default: '', trim: true },
    spiceLevel: { type: String, default: '', trim: true },
    extras: [
      {
        name: { type: String, required: true },
        price: { type: Number, required: true, min: 0 },
      },
    ],
    qty: { type: Number, required: true, min: 1 },
    unitPrice: { type: Number, required: true, min: 0 },
    lineTotal: { type: Number, required: true, min: 0 },
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    // Human-friendly tracking code (e.g., "KST-1042")
    orderCode: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
    },

    // Supports Online Website and Local Hotel Counter / POS channels
    orderChannel: {
      type: String,
      enum: ['web', 'local'],
      default: 'web',
    },

    // Supports Online Delivery, Takeaway, and Dine-In / Table QR
    orderType: {
      type: String,
      enum: ['delivery', 'takeaway', 'dine_in'],
      default: 'delivery',
    },
    tableNumber: {
      type: String,
      trim: true,
      default: '',
    },

    // Customer Info (Phone optional for Local walk-in/table counter orders)
    customer: {
      name: { type: String, required: true, trim: true, maxlength: 80 },
      phone: { type: String, trim: true, maxlength: 20, default: '' },
      area: { type: String, trim: true, default: '' },
      address: { type: String, trim: true, default: '' },
      notes: { type: String, trim: true, maxlength: 300, default: '' },
    },

    // True if this phone number has 0 completed orders yet
    isNewCustomer: {
      type: Boolean,
      default: true,
    },

    items: {
      type: [orderItemSchema],
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length > 0,
        message: 'Order must contain at least one item',
      },
    },

    // Server-verified pricing
    subtotal: { type: Number, required: true, min: 0 },
    deliveryFee: { type: Number, default: 0, min: 0 },
    discount: { type: Number, default: 0, min: 0 },
    totalAmount: { type: Number, required: true, min: 0 },

    // Payment & Proof
    paymentMethod: {
      type: String,
      enum: ['cod', 'easypaisa', 'jazzcash', 'bank'],
      default: 'cod',
    },
    paymentStatus: {
      type: String,
      enum: ['unpaid', 'pending_verification', 'paid', 'rejected'],
      default: 'unpaid',
    },
    paymentProof: {
      url: { type: String, default: '' },
      publicId: { type: String, default: '' },
      transactionId: { type: String, trim: true, default: '' },
    },
    // Which QR payment option the counterman selected to show on the customer's bill
    billQrType: {
      type: String,
      enum: ['easypaisa', 'jazzcash', 'bank', ''],
      default: 'easypaisa',
    },
    billQrAccountId: {
      type: String,
      trim: true,
      default: '',
    },

    // Live Order Tracking
    status: {
      type: String,
      enum: [
        'pending',
        'confirmed',
        'preparing',
        'out_for_delivery',
        'delivered',
        'cancelled',
      ],
      default: 'pending',
    },
    statusHistory: [
      {
        status: { type: String, required: true },
        at: { type: Date, default: Date.now },
      },
    ],
    cancelReason: {
      type: String,
      trim: true,
      default: '',
    },
  },
  { timestamps: true }
);

orderSchema.index({ status: 1, createdAt: -1 });
orderSchema.index({ orderChannel: 1, createdAt: -1 });
orderSchema.index({ 'customer.phone': 1, createdAt: -1 });

const Order = mongoose.model('Order', orderSchema);

export default Order;