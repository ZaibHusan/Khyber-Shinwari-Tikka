import mongoose from 'mongoose';

const drinkVariantSchema = new mongoose.Schema({
  size: {
    type: String,
    required: [true, 'Size label is required'],
    trim: true, // e.g., "Can (250ml)", "500ml", "1.5 Ltr", "Glass", "Jug"
  },
  price: {
    type: Number,
    required: [true, 'Price is required'],
    min: [0, 'Price cannot be negative'],
  },
  isAvailable: {
    type: Boolean,
    default: true,
  },
});

const drinkSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Drink name is required'],
      trim: true,
      maxlength: [60, 'Drink name cannot exceed 60 characters'],
    },
    type: {
      type: String,
      enum: [
        'soft_drink',
        'mineral_water',
        'traditional_beverage',
        'mocktail_juice',
        'hot_beverage',
      ],
      required: [true, 'Drink type is required'],
    },
    description: {
      type: String,
      default: '',
      trim: true,
      maxlength: [250, 'Description cannot exceed 250 characters'],
    },
    image: {
      url: { type: String, default: '' },
      publicId: { type: String, default: '' },
    },
    variants: {
      type: [drinkVariantSchema],
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length > 0,
        message: 'At least one size variant with price is required',
      },
    },
    startingPrice: {
      type: Number,
      required: true,
      min: 0,
    },
    isAvailable: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

drinkSchema.index({ type: 1, isAvailable: 1 });

export default mongoose.model('Drink', drinkSchema);