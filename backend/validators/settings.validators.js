import { z } from 'zod';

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
  isActive: z.boolean().optional().default(true),
});

export const updateSettingsSchema = z.object({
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
});

export const addBannerSchema = z.object({
  title: z.string().trim().max(100).optional().default(''),
});