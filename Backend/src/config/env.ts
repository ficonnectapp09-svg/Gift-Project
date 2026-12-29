import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const isTest = process.env.NODE_ENV === 'test' || Boolean(process.env.VITEST);

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(5000),
  CLIENT_ORIGIN: z.string().default('http://localhost:5173'),
  PUBLIC_WEB_URL: z.string().default('http://localhost:5176'),
  FAMILY_WEB_URL: z.string().optional().default(''),
  ORGANIZER_WEB_URL: z.string().optional().default(''),
  SUPER_ADMIN_WEB_URL: z.string().optional().default(''),
  API_BASE_URL: z.string().default('http://localhost:5000/api/v1'),
  DEMO_LOGIN_ENABLED: z
    .string()
    .optional()
    .default('true')
    .transform((v) => v === 'true'),
  DEMO_USER_EMAIL: z.string().email().default('demo.user@giftproject.local'),
  MONGODB_URI: z.string().optional().default(''),
  JWT_ACCESS_SECRET: isTest
    ? z.string().optional().default('')
    : z.string().min(16, 'JWT_ACCESS_SECRET must be configured with at least 16 characters'),
  JWT_REFRESH_SECRET: isTest
    ? z.string().optional().default('')
    : z.string().min(16, 'JWT_REFRESH_SECRET must be configured with at least 16 characters'),
  JWT_ACCESS_EXPIRES_IN: z.string().default('15m'),
  JWT_REFRESH_EXPIRES_IN: z.string().default('7d'),
  QR_HMAC_SECRET: isTest
    ? z.string().optional().default('')
    : z.string().min(16, 'QR_HMAC_SECRET must be configured with at least 16 characters'),
  RATE_LIMIT_WINDOW_MS: z.coerce.number().int().positive().default(900000),
  RATE_LIMIT_MAX_REQUESTS: z.coerce.number().int().positive().default(300),
  UPLOAD_MAX_FILE_SIZE_MB: z.coerce.number().positive().default(5),
  UPLOAD_DIR: z.string().default('uploads'),
  PAYMENT_PROVIDER: z.enum(['razorpay', 'stripe']).default('razorpay'),
  RAZORPAY_KEY_ID: z.string().optional().default(''),
  RAZORPAY_KEY_SECRET: z.string().optional().default(''),
  RAZORPAY_WEBHOOK_SECRET: z.string().optional().default(''),
  STRIPE_SECRET_KEY: z.string().optional().default(''),
  STRIPE_WEBHOOK_SECRET: z.string().optional().default(''),
  SMTP_HOST: z.string().optional().default(''),
  SMTP_PORT: z.coerce.number().int().positive().default(587),
  SMTP_SECURE: z
    .string()
    .optional()
    .default('false')
    .transform((v) => v === 'true'),
  SMTP_USER: z.string().optional().default(''),
  SMTP_PASS: z.string().optional().default(''),
  SMTP_FROM: z.string().optional().default(''),
  SMS_PROVIDER: z.string().optional().default(''),
  SMS_API_URL: z.string().optional().default(''),
  SMS_API_KEY: z.string().optional().default(''),
  SMS_SENDER_ID: z.string().optional().default(''),
  WHATSAPP_PROVIDER: z.string().optional().default(''),
  WHATSAPP_API_URL: z.string().optional().default(''),
  WHATSAPP_ACCESS_TOKEN: z.string().optional().default(''),
  WHATSAPP_PHONE_NUMBER_ID: z.string().optional().default(''),
});

export type AppEnv = z.infer<typeof envSchema>;

let cachedEnv: AppEnv | null = null;

export function getEnv(): AppEnv {
  if (cachedEnv && !isTest) {
    return cachedEnv;
  }
  const parsed = envSchema.safeParse(process.env);
  if (!parsed.success) {
    const details = parsed.error.issues
      .map((i) => `${i.path.join('.')}: ${i.message}`)
      .join('; ');
    throw new Error(`Invalid environment configuration: ${details}`);
  }
  cachedEnv = parsed.data;
  return cachedEnv;
}

export function clearEnvCache(): void {
  cachedEnv = null;
}
