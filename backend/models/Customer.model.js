import mongoose from 'mongoose';

const customerSchema = new mongoose.Schema(
  {
    phone: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    name: {
      type: String,
      trim: true,
      default: '',
    },
    lastArea: {
      type: String,
      trim: true,
      default: '',
    },
    lastAddress: {
      type: String,
      trim: true,
      default: '',
    },
    completedOrders: {
      type: Number,
      default: 0,
    },
    isBlocked: {
      type: Boolean,
      default: false,
    },
    pinHash: {
      type: String,
      default: '',
    },
    pinResetPending: {
      type: Boolean,
      default: false,
    },
    deviceTokens: {
      type: [String],
      default: [],
    },
  },
  { timestamps: true }
);

const Customer = mongoose.model('Customer', customerSchema);

export default Customer;
