import { z } from 'zod';
import { inspectPaymentQr } from '../utils/paymentQr.util.js';

const VALID_DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const TIME_REGEX = /^([01]\d|2[0-3]):([0-5]\d)$/; // 24-hour format e.g. "12:00", "23:30"

const deliveryZoneSchema = z.object({
  _id: z.string().optional(),
  areaName: z.string().trim().min(2, 'Area name is required').max(80),
  deliveryFee: z.coerce.number().min(0, 'Delivery fee cannot be negative'),
  isActive: z.boolean().optional().default(true),
});

const paymentAccountSchema = z.object({
  _id: z.string().optional(),
  type: z.enum(['easypaisa', 'jazzcash', 'bank']),
  bankName: z.string().trim().max(80).optional().default(''),
  accountTitle: z.string().trim().min(2, 'Account title is required').max(100),
  accountNumber: z.string().trim().min(5, 'Account number is required').max(60),
  qrPayload: z
    .string()
    .trim()
    .max(600, 'QR string must be 600 characters or fewer')
    .optional()
    .default('')
    .refine((val) => !val || inspectPaymentQr(val).valid, {
      message: 'Invalid Easypaisa or Raast QR string (checksum check failed).',
    }),
  qrNote: z
    .string()
    .trim()
    .max(140, 'Payment note must be 140 characters or fewer')
    .optional()
    .default(''),
  isActive: z.boolean().optional().default(true),
});

const diningTableSchema = z.object({
  _id: z.string().optional(),
  name: z.string().trim().min(1, 'Table name is required').max(40),
  seats: z.coerce.number().int().min(1).max(30).optional().default(4),
  isActive: z.boolean().optional().default(true),
});

const kpraCredsSchema = z.object({
  ntn: z.string().trim().max(40).optional().default(''),
  posId: z.string().trim().max(40).optional().default(''),
  key: z.string().trim().max(120).optional().default(''),
});

const kpraSettingsSchema = z.object({
  enabled: z.boolean().optional(),
  enableLocal: z.boolean().optional(),
  enableOnline: z.boolean().optional(),
  mode: z.enum(['sandbox', 'production']).optional(),
  taxMode: z.enum(['exclusive', 'inclusive']).optional(),
  cashTaxRate: z.coerce.number().min(0).max(100).optional(),
  cardTaxRate: z.coerce.number().min(0).max(100).optional(),
  digitalTaxRate: z.coerce.number().min(0).max(100).optional(),
  taxDeliveryFee: z.boolean().optional(),
  showTaxBreakdown: z.boolean().optional(),
  sandbox: kpraCredsSchema.optional(),
  production: kpraCredsSchema.optional(),
});

export const updateSettingsSchema = z.object({
  restaurantName: z.string().trim().max(120).optional(),
  isStoreOpen: z.boolean().optional(),
  closedMessage: z.string().trim().max(250).optional(),

  businessHours: z
    .object({
      enabled: z.boolean().optional(),
      openTime: z.string().regex(TIME_REGEX, 'Use HH:MM format (e.g. 12:00)').optional(),
      closeTime: z.string().regex(TIME_REGEX, 'Use HH:MM format (e.g. 23:59)').optional(),
      openDays: z.array(z.enum(VALID_DAYS)).optional(),
    })
    .optional(),

  deliveryZones: z.array(deliveryZoneSchema).optional(),

  codEnabled: z.boolean().optional(),
  maxCodAmount: z.coerce.number().min(0, 'Max COD amount cannot be negative').optional(),
  paymentAccounts: z.array(paymentAccountSchema).optional(),

  phone: z.string().trim().max(30).optional(),
  whatsapp: z.string().trim().max(30).optional(),
  enableWebsiteOrder: z.boolean().optional(),
  enableWhatsappOrder: z.boolean().optional(),
  emailNotifyEnabled: z.boolean().optional(),
  emailNotifyTo: z
    .string()
    .trim()
    .max(120)
    .refine(
      (val) => !val || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val),
      'Please enter a valid notification email address'
    )
    .optional(),

  tables: z.array(diningTableSchema).optional(),
  kpra: kpraSettingsSchema.optional(),
});

export const addBannerSchema = z.object({
  title: z.string().trim().max(100).optional().default(''),
});