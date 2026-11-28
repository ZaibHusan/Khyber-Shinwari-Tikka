import mongoose from 'mongoose';

const dealItemSchema = new mongoose.Schema(
  {
    itemType: {
      type: String,
      enum: ['product', 'drink', 'custom'],
      default: 'custom',
      required: true,
    },
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      default: null,
    },
    drink: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Drink',
      default: null,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    qty: {
      type: String,
      required: true,
      trim: true,
      maxlength: 60,
    },
    unitPrice: {
      type: Number,
      min: 0,
      default: 0,
    },
  },
  { _id: true }
);

const dealSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Deal name is required'],
      trim: true,
      maxlength: 120,
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    badge: {
      type: String,
      trim: true,
      maxlength: 50,
      default: '',
    },
    description: {
      type: String,
      trim: true,
      maxlength: 500,
      default: '',
    },
    image: {
      url: { type: String, default: '' },
      publicId: { type: String, default: '' },
    },
    price: {
      type: Number,
      required: [true, 'Deal price is required'],
      min: 0,
    },
    originalValue: {
      type: Number,
      min: 0,
      default: 0,
    },
    includedItems: {
      type: [dealItemSchema],
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length > 0,
        message: 'A deal must include at least one item',
      },
    },
    optionalChoices: {
      type: String,
      trim: true,
      maxlength: 300,
      default: '',
    },
    startDate: {
      type: String,
      trim: true,
      default: 'Always Active',
    },
    endDate: {
      type: String,
      trim: true,
      default: 'Ongoing',
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    isFeatured: {
      type: Boolean,
      default: false,
    },
    sortOrder: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true }
);

dealSchema.index({ isActive: 1, sortOrder: 1, createdAt: -1 });

const Deal = mongoose.model('Deal', dealSchema);

export default Deal;
