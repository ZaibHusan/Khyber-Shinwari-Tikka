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
    orderSource: {
      type: String,
      enum: ['website', 'whatsapp', 'pos', 'qr_table'],
      default: 'website',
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

    // True only when returning customer orders from a verified device / PIN
    deviceVerified: {
      type: Boolean,
      default: false,
    },
    // True when a returning customer's unverified device enters a different delivery address
    addressChanged: {
      type: Boolean,
      default: false,
    },

    items: {
      type: [orderItemSchema],
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length > 0,
        message: 'Order must contain at least one item',
      },
    },

    // Server-verified pricing & historical tax snapshot
    subtotal: { type: Number, required: true, min: 0 },
    deliveryFee: { type: Number, default: 0, min: 0 },
    discount: { type: Number, default: 0, min: 0 },
    taxableAmount: { type: Number, default: 0, min: 0 },
    taxRate: { type: Number, default: 0, min: 0, max: 100 },
    taxAmount: { type: Number, default: 0, min: 0 },
    taxMode: { type: String, enum: ['exclusive', 'inclusive', 'none'], default: 'none' },
    totalAmount: { type: Number, required: true, min: 0 },

    // Refund tracking when a paid/confirmed order is cancelled
    refundStatus: {
      type: String,
      enum: ['none', 'refund_pending', 'refunded'],
      default: 'none',
    },
    refundAmount: { type: Number, default: 0, min: 0 },
    refundNote: { type: String, trim: true, default: '' },
    refundedAt: { type: Date, default: null },

    // KPRA RIMS Invoice & Credit Note Tracking
    kpra: {
      applicable: { type: Boolean, default: false },
      mode: { type: String, enum: ['sandbox', 'production', ''], default: '' },
      paymentMode: { type: Number, enum: [1, 2], default: 1 },
      syncStatus: {
        type: String,
        enum: ['not_applicable', 'pending', 'syncing', 'synced', 'failed'],
        default: 'not_applicable',
      },
      invoiceNo: { type: String, trim: true, default: '' },
      posId: { type: String, trim: true, default: '' },
      transactionId: { type: String, trim: true, default: '' },
      qrUrl: { type: String, trim: true, default: '' },
      attempts: { type: Number, default: 0 },
      lastError: { type: String, trim: true, default: '' },
      syncedAt: { type: Date, default: null },
      creditNoteStatus: {
        type: String,
        enum: ['none', 'pending', 'synced', 'failed'],
        default: 'none',
      },
      creditNoteNo: { type: String, trim: true, default: '' },
      creditNoteTransactionId: { type: String, trim: true, default: '' },
      creditNoteError: { type: String, trim: true, default: '' },
      creditNoteSyncedAt: { type: Date, default: null },
    },

    // Payment & Proof
    paymentMethod: {
      type: String,
      enum: ['cod', 'card', 'easypaisa', 'jazzcash', 'bank'],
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
      enum: ['easypaisa', 'jazzcash', 'bank', 'card', ''],
      default: 'easypaisa',
    },
    billQrAccountId: {
      type: String,
      trim: true,
      default: '',
    },
    qrPaymentChoice: {
      method: {
        type: String,
        enum: ['', 'cash', 'card', 'online'],
        default: '',
      },
      accountType: { type: String, trim: true, default: '' },
      accountLabel: { type: String, trim: true, default: '' },
      transactionId: { type: String, trim: true, default: '' },
      proofUrl: { type: String, default: '' },
      proofPublicId: { type: String, default: '' },
      submittedAt: { type: Date, default: null },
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