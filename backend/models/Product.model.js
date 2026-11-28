import mongoose from 'mongoose';

const variantSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 60 },
  portion: { type: String, default: '', trim: true, maxlength: 80 },
  price: { type: Number, required: true, min: 0 },
  isAvailable: { type: Boolean, default: true },
});

const extraSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 60 },
  price: { type: Number, required: true, min: 0 },
  isAvailable: { type: Boolean, default: true },
});

const productSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Product name is required'],
      trim: true,
      maxlength: 80,
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    description: {
      type: String,
      default: '',
      trim: true,
      maxlength: 400,
    },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      required: [true, 'Category is required'],
    },
    meatType: {
      type: String,
      enum: ['mutton', 'chicken', 'beef', 'desi_chicken', 'vegetarian', 'none'],
      default: 'none',
    },
    image: {
      url: { type: String, default: '' },
      publicId: { type: String, default: '' },
    },
    variants: {
      type: [variantSchema],
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length > 0,
        message: 'At least one portion/variant is required',
      },
    },
    // Server-computed from available variants only; null if all variants are unavailable
    startingPrice: {
      type: Number,
      default: null,
      min: 0,
    },
    spiceOptions: {
      type: [String],
      default: [],
    },
    extras: {
      type: [extraSchema],
      default: [],
    },
    suggestedDrinks: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Drink',
      },
    ],
    // Server-controlled counter (never accepted from admin request)
    orderCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    isPopular: {
      type: Boolean,
      default: false,
    },
    isAvailable: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

productSchema.index({ category: 1, isAvailable: 1 });
productSchema.index({ isPopular: -1, orderCount: -1 });

export default mongoose.model('Product', productSchema);