import express from 'express';
import dotenv from 'dotenv';
import cors from 'cors';
import cookieParser from 'cookie-parser';

import authRouter from './routes/auth.routers.js';
import categoryRouter from './routes/category.routers.js';
import drinkRouter from './routes/drink.routers.js';
import productRouter from './routes/product.routers.js';
import dealRouter from './routes/deal.routers.js';
import settingsRouter from './routes/settings.routers.js';
import orderRouter from './routes/order.routers.js';
import seoRouter from './routes/seo.routers.js';

import { connectDB } from './config/db.js';

dotenv.config();

const app = express();

const BACKEND_PORT = process.env.BACKEND_PORT || 9000;

// app.use(cors({
//   origin: [
//     process.env.FRONTEND_URL,
//     process.env.ADMIN_URL,
//     "http://localhost:5173",
//     "http://localhost:5174"
//   ].filter(Boolean),
//   credentials: true
// }));


app.use(cors({
  origin: true,
  credentials: true
}));

app.use(express.json());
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
const startServer = async () => {
  try {
    await connectDB(); // 1. Wait for DB connection first
    
    app.listen(BACKEND_PORT, () => { // 2. Start accepting requests only after DB is ready
      console.log(`Server is running on port ${BACKEND_PORT}`);
    });
  } catch (error) {
    console.error('Failed to start server:', error.message);
    process.exit(1);
  }
};

startServer();
