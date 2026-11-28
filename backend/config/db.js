import mongoose from 'mongoose';

export const connectDB = async () => {
  try {
    // Log runtime disconnects after initial connection
    mongoose.connection.on('disconnected', () => {
      console.warn('MongoDB disconnected! Attempting to reconnect...');
    });

    const conn = await mongoose.connect(process.env.MONGO_URI);
    console.log(`MongoDB Connected Connected successfully: ${conn.connection.host}`);
  } catch (error) {
    console.error('MongoDB initial connection error:', error.message);
    process.exit(1);
  }
};