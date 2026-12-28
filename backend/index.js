import http from 'http';
import express from 'express';
import dotenv from 'dotenv';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import mongoose from 'mongoose';
import { initSocket } from './config/socket.js';

import authRouter from './routes/auth.routers.js';
import categoryRouter from './routes/category.routers.js';
import drinkRouter from './routes/drink.routers.js';
import productRouter from './routes/product.routers.js';
import dealRouter from './routes/deal.routers.js';
import settingsRouter from './routes/settings.routers.js';
import orderRouter from './routes/order.routers.js';
import seoRouter from './routes/seo.routers.js';
import tableRouter from './routes/table.routers.js';

import { connectDB } from './config/db.js';
import { retryPendingKpraSyncs } from './services/kpra.services.js';

dotenv.config({ path: new URL('./.env', import.meta.url) });

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1); // Accurate req.ip & req.secure behind Nginx / reverse proxies

const IS_PROD = process.env.NODE_ENV === 'production';
const BACKEND_PORT = process.env.PORT || process.env.BACKEND_PORT || 9000;

const parseOrigins = (raw) =>
  String(raw || '')
    .split(',')
    .map((u) => u.trim().replace(/\/$/, ''))
    .filter(Boolean);

const expandWithWww = (origin) => {
  try {
    const parsed = new URL(origin);
    const host = parsed.hostname;
    if (host === 'localhost' || /^\d+\.\d+\.\d+\.\d+$/.test(host)) {
      return [origin];
    }
    const altHost = host.startsWith('www.') ? host.slice(4) : `www.${host}`;
    return [origin, `${parsed.protocol}//${altHost}${parsed.port ? `:${parsed.port}` : ''}`];
  } catch {
    return [origin];
  }
};

const allowedOrigins = new Set(
  [
    ...parseOrigins(process.env.FRONTEND_URL).flatMap(expandWithWww),
    ...parseOrigins(process.env.ADMIN_URL),
    ...parseOrigins(process.env.QR_CODE_URL),
    ...parseOrigins(process.env.QR_TABLE_URL),
    'https://table.shinwaritikka.com',
    ...(!IS_PROD
      ? ['http://localhost:5173', 'http://localhost:5174', 'http://localhost:5175']
      : []),
  ]
);

const isAllowedOrigin = (origin) => {
  if (!origin) return true; // Non-browser tools / health checks
  const clean = origin.replace(/\/$/, '');
  if (allowedOrigins.has(clean)) return true;
  if (!IS_PROD) {
    // Allow local dev & private LAN IPs (localhost, 127.0.0.1, 192.168.x.x, 10.x.x.x, 172.16-31.x.x)
    return /^https?:\/\/(localhost|127\.0\.0\.1|192\.168\.\d+\.\d+|10\.\d+\.\d+\.\d+|172\.(1[6-9]|2\d|3[0-1])\.\d+\.\d+)(:\d+)?$/i.test(clean);
  }
  return false;
};

app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

app.use(
  cors({
    origin: (origin, callback) => {
      if (isAllowedOrigin(origin)) return callback(null, true);
      return callback(new Error('Not allowed by CORS'));
    },
    credentials: true,
  })
);

app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));
app.use(cookieParser());

app.get('/', (req, res) => {
  res.json({
    success: true,
    message: "Raees Khan Khyber Shinwari Tikka API is running successfully 🍖"
  });
});

app.get('/health', (req, res) => {
  res.json({
    success: true,
    message: "Raees Khan Khyber Shinwari Tikka API is healthy 🍖"
  });
});

app.use('/api/auth', authRouter);
app.use('/api/categories', categoryRouter);
app.use('/api/drinks', drinkRouter);
app.use('/api/products', productRouter);
app.use('/api/deals', dealRouter);
app.use('/api/settings', settingsRouter);
app.use('/api/orders', orderRouter);
app.use('/api/seo', seoRouter);
app.use('/api/table', tableRouter);

// API 404 handler
app.use('/api', (req, res) => {
  res.status(404).json({ success: false, message: 'API endpoint not found' });
});

// Global error handler (handles JSON syntax errors, CORS errors, Multer errors cleanly)
app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  const status = err.statusCode || err.status || (err.type === 'entity.parse.failed' ? 400 : 500);
  if (status >= 500) {
    console.error('Unhandled Server Error:', err);
  }
  return res.status(status).json({
    success: false,
    message: status >= 500 && IS_PROD ? 'Internal server error' : (err.message || 'Internal server error'),
  });
});

const validateRequiredEnv = () => {
  const required = ['MONGO_URI', 'JWT_SECRET_KEY', 'ADMIN_EMAIL', 'ADMIN_PASSWORD'];
  const missing = required.filter((key) => !process.env[key]);
  if (missing.length > 0) {
    console.error(`Missing required environment variables: ${missing.join(', ')}`);
    process.exit(1);
  }
};

const startServer = async () => {
  try {
    validateRequiredEnv();
    await connectDB(); // 1. Wait for DB connection first

    const server = http.createServer(app);
    initSocket(server, isAllowedOrigin);

    server.listen(BACKEND_PORT, '0.0.0.0', () => { // 2. Start accepting HTTP + Socket.io requests on all interfaces
      console.log(`Server & Socket.io running on port ${BACKEND_PORT} (${process.env.NODE_ENV || 'development'})`);
    });

    // Periodically retry any failed KPRA invoices or credit notes (every 3 minutes)
    const kpraRetryTimer = setInterval(() => {
      retryPendingKpraSyncs().catch(() => {});
    }, 3 * 60 * 1000);
    if (kpraRetryTimer.unref) kpraRetryTimer.unref();

    const shutdown = (signal) => {
      console.log(`${signal} received. Closing server gracefully...`);
      server.close(async () => {
        try {
          await mongoose.connection.close();
        } catch {
          // ignore close errors during shutdown
        }
        process.exit(0);
      });
      setTimeout(() => process.exit(1), 10000).unref();
    };

    process.on('SIGINT', () => shutdown('SIGINT'));
    process.on('SIGTERM', () => shutdown('SIGTERM'));
  } catch (error) {
    console.error('Failed to start server:', error.message);
    process.exit(1);
  }
};

startServer();
