import mongoose from 'mongoose';

const tableRequestItemSchema = new mongoose.Schema(
  {
    itemType: {
      type: String,
      enum: ['product', 'deal', 'drink'],
      required: true,
    },
    itemId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    variantId: {
      type: String,
      default: '',
    },
    variantName: {
      type: String,
      trim: true,
      default: '',
    },
    spiceLevel: {
      type: String,
      trim: true,
      default: '',
    },
    extras: [
      {
        name: { type: String, trim: true },
        price: { type: Number, default: 0 },
      },
    ],
    unitPrice: {
      type: Number,
      required: true,
      min: 0,
    },
    qty: {
      type: Number,
      required: true,
      min: 1,
      max: 50,
    },
    lineTotal: {
      type: Number,
      required: true,
      min: 0,
    },
  },
  { _id: false }
);

const tableRequestSchema = new mongoose.Schema(
  {
    tableId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      index: true,
    },
    tableName: {
      type: String,
      required: true,
      trim: true,
    },
    visitVersion: {
      type: Number,
      required: true,
      default: 1,
    },
    requestId: {
      type: String,
      required: true,
      trim: true,
    },
    items: {
      type: [tableRequestItemSchema],
      validate: [(arr) => arr.length > 0, 'At least one item is required'],
    },
    note: {
      type: String,
      trim: true,
      maxlength: 250,
      default: '',
    },
    estimatedTotal: {
      type: Number,
      default: 0,
    },
    status: {
      type: String,
      enum: ['pending', 'approved', 'rejected', 'expired'],
      default: 'pending',
      index: true,
    },
    linkedOrderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Order',
      default: null,
    },
    resolvedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

tableRequestSchema.index({ tableId: 1, requestId: 1 }, { unique: true });

const TableRequest = mongoose.model('TableRequest', tableRequestSchema);

export default TableRequest;
