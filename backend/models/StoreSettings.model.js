import mongoose from 'mongoose';

const deliveryZoneSchema = new mongoose.Schema(
  {
    areaName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80, // e.g., "Hayatabad Phase 1", "University Road", "Saddar"
    },
    deliveryFee: {
      type: Number,
      required: true,
      min: 0,
      default: 0, // Set 0 for free delivery offers
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { _id: true }
);

const paymentAccountSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: ['easypaisa', 'jazzcash', 'bank'],
      required: true,
    },
    bankName: {
      type: String,
      trim: true,
      maxlength: 80,
      default: '', // e.g., "Easypaisa" or "Meezan Bank" / "HBL"
    },
    accountTitle: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100, // Account holder name
    },
    accountNumber: {
      type: String,
      required: true,
      trim: true,
      maxlength: 60, // Mobile number or IBAN / Account No.
    },
    qrPayload: {
      type: String,
      trim: true,
      maxlength: 600,
      default: '', // Validated EMVCo/Raast (000201...) or Easypaisa P2P (000202...) string
    },
    qrNote: {
      type: String,
      trim: true,
      maxlength: 140,
      default: '', // Personal / counter note shown to customers with payment QR
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { _id: true }
);

const bannerSchema = new mongoose.Schema(
  {
    url: {
      type: String,
      required: true,
    },
    publicId: {
      type: String,
      required: true,
    },
    title: {
      type: String,
      trim: true,
      maxlength: 100,
      default: '',
    },
  },
  { _id: true }
);

const diningTableSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 40,
    },
    seats: {
      type: Number,
      min: 1,
      max: 30,
      default: 4,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    visitCode: {
      type: String,
      trim: true,
      default: '',
    },
    visitVersion: {
      type: Number,
      default: 1,
    },
  },
  { _id: true }
);

const storeSettingsSchema = new mongoose.Schema(
  {
    // Singleton key ensures only 1 settings document ever exists
    singletonKey: {
      type: String,
      default: 'MAIN_STORE',
      unique: true,
    },

    // Official Restaurant Brand Name
    restaurantName: {
      type: String,
      trim: true,
      maxlength: 120,
      default: 'Raees Khan Khyber Shinwari Tikka',
    },

    // 1. Master Store Gate & Business Hours
    isStoreOpen: {
      type: Boolean,
      default: true, // Master switch ("main gate")
    },
    closedMessage: {
      type: String,
      trim: true,
      maxlength: 250,
      default: 'We are currently closed. Please check back during business hours.',
    },
    businessHours: {
      enabled: { type: Boolean, default: false }, // Optional auto-schedule
      openTime: { type: String, default: '12:00' }, // 24h format: "12:00"
      closeTime: { type: String, default: '23:59' }, // 24h format: "23:59"
      openDays: {
        type: [String],
        default: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
      },
      timezone: { type: String, default: 'Asia/Karachi' },
    },

    // 2. Peshawar Delivery Zones
    deliveryZones: {
      type: [deliveryZoneSchema],
      default: [],
    },

    // 3. Payments (COD + Easypaisa / Bank Accounts)
    codEnabled: {
      type: Boolean,
      default: true,
    },
    maxCodAmount: {
      type: Number,
      min: 0,
      default: 5000, // Orders above this require Easypaisa / Bank transfer
    },
    paymentAccounts: {
      type: [paymentAccountSchema],
      default: [],
    },

    // 4. Hotel Contact Numbers
    phone: {
      type: String,
      trim: true,
      maxlength: 30,
      default: '',
    },
    whatsapp: {
      type: String,
      trim: true,
      maxlength: 30,
      default: '',
    },
    enableWebsiteOrder: {
      type: Boolean,
      default: true,
    },
    enableWhatsappOrder: {
      type: Boolean,
      default: true,
    },

    // 4b. Admin Order Email Notifications (Gmail)
    emailNotifyEnabled: {
      type: Boolean,
      default: false,
    },
    emailNotifyTo: {
      type: String,
      trim: true,
      maxlength: 120,
      default: '',
    },

    // 5. Website Hero Banners
    banners: {
      type: [bannerSchema],
      default: [],
    },

    // 6. Local Hotel Dining Tables (QR + Counter POS)
    tables: {
      type: [diningTableSchema],
      default: [],
    },

    // 7. KPRA RIMS Tax & Invoice Integration
    kpra: {
      enabled: { type: Boolean, default: false },
      verified: { type: Boolean, default: false },
      enableLocal: { type: Boolean, default: true },
      enableOnline: { type: Boolean, default: true },
      mode: { type: String, enum: ['sandbox', 'production'], default: 'production' },
      taxMode: { type: String, enum: ['exclusive', 'inclusive'], default: 'exclusive' },
      cashTaxRate: { type: Number, min: 0, max: 100, default: 15 },
      cardTaxRate: { type: Number, min: 0, max: 100, default: 5 },
      digitalTaxRate: { type: Number, min: 0, max: 100, default: 5 },
      taxDeliveryFee: { type: Boolean, default: false },
      showTaxBreakdown: { type: Boolean, default: true },
      sandbox: {
        ntn: { type: String, trim: true, default: '' },
        posId: { type: String, trim: true, default: '' },
        keyEncrypted: { type: String, default: '' },
      },
      production: {
        ntn: { type: String, trim: true, default: '' },
        posId: { type: String, trim: true, default: '' },
        keyEncrypted: { type: String, default: '' },
      },
      auditLog: [
        {
          at: { type: Date, default: Date.now },
          summary: { type: String, trim: true, maxlength: 240 },
        },
      ],
    },
  },
  { timestamps: true }
);

const StoreSettings = mongoose.model('StoreSettings', storeSettingsSchema);

export default StoreSettings;