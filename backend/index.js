import http from 'http';
import express from 'express';
import dotenv from 'dotenv';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import { initSocket } from './config/socket.js';

import authRouter from './routes/auth.routers.js';
import categoryRouter from './routes/category.routers.js';
import drinkRouter from './routes/drink.routers.js';
import productRouter from './routes/product.routers.js';
import dealRouter from './routes/deal.routers.js';
import settingsRouter from './routes/settings.routers.js';
import orderRouter from './routes/order.routers.js';
import seoRouter from './routes/seo.routers.js';

import { connectDB } from './config/db.js';

dotenv.config({ path: new URL('./.env', import.meta.url) });

const app = express();
app.disable('x-powered-by');

const BACKEND_PORT = process.env.BACKEND_PORT || 9000;

const allowedOrigins = new Set(
  [
    process.env.FRONTEND_URL,
    process.env.ADMIN_URL,
    'http://localhost:5173',
    'http://localhost:5174',
  ]
    .filter(Boolean)
    .map((u) => u.replace(/\/$/, ''))
);

const isAllowedOrigin = (origin) => {
  if (!origin) return true; // Non-browser tools / health checks
  const clean = origin.replace(/\/$/, '');
  if (allowedOrigins.has(clean)) return true;
  // Allow local dev & private LAN IPs (localhost, 127.0.0.1, 192.168.x.x, 10.x.x.x, 172.16-31.x.x)
  return /^https?:\/\/(localhost|127\.0\.0\.1|192\.168\.\d+\.\d+|10\.\d+\.\d+\.\d+|172\.(1[6-9]|2\d|3[0-1])\.\d+\.\d+)(:\d+)?$/i.test(clean);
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
    message: "Khyber Shinwari Tikka API is running successfully 🍖"
  });
});

app.get('/health', (req, res) => {
  res.json({
    success: true,
    message: "Khyber Shinwari Tikka API is healthy 🍖"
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

// API 404 handler
app.use('/api', (req, res) => {
  res.status(404).json({ success: false, message: 'API endpoint not found' });
});

// Global error handler (handles JSON syntax errors, CORS errors, Multer errors cleanly)
app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  const status = err.statusCode || err.status || (err.type === 'entity.parse.failed' ? 400 : 500);
  return res.status(status).json({
    success: false,
    message: err.message || 'Internal server error',
  });
});

const startServer = async () => {
  try {
    await connectDB(); // 1. Wait for DB connection first

    const server = http.createServer(app);
    initSocket(server, isAllowedOrigin);

    server.listen(BACKEND_PORT, '0.0.0.0', () => { // 2. Start accepting HTTP + Socket.io requests on all interfaces
      console.log(`Server & Socket.io running on port ${BACKEND_PORT}`);
    });
  } catch (error) {
    console.error('Failed to start server:', error.message);
    process.exit(1);
  }
};

startServer();
