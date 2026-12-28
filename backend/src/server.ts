import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import compression from 'compression';
import rateLimit from 'express-rate-limit';
import dotenv from 'dotenv';

import { connectDB } from './config/database';
import { errorHandler } from './middleware/errorHandler';
import authRoutes from './routes/auth.routes';
import itemRoutes from './routes/item.routes';
import categoryRoutes from './routes/category.routes';
import userRoutes from './routes/user.routes';
import dashboardRoutes from './routes/dashboard.routes';
import stockEntryRoutes from './routes/stockEntry.routes';
import stockExitRoutes from './routes/stockExit.routes';
import settingsRoutes from './routes/settings.routes';

// Load environment variables
dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Trust the first proxy hop (for example, Render) so rate limits and logging
// use the original client IP from X-Forwarded-For.
app.set('trust proxy', 1);

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 500, // limit each IP to 100 requests per windowMs
  message: 'Too many requests from this IP, please try again later.',
  skip: (req) => req.method === 'OPTIONS' // no contar preflights de CORS
});

// Middleware
app.use(helmet());
app.use(compression());

// Enable rate limiting in production only (helps local development and testing)
if (process.env.NODE_ENV === 'production' || process.env.ENABLE_RATE_LIMIT === 'true') {
  app.use(limiter);
  console.log('[RateLimiter] Enabled');
} else {
  console.log('[RateLimiter] Disabled (not in production)');
}

app.use(morgan('combined'));

// CORS Configuration
const allowedOrigins = [
  process.env.FRONTEND_URL,
  'http://localhost:3000',
  'http://localhost:3001'
].filter((origin): origin is string => Boolean(origin));
app.use(cors({
  origin: (origin, callback) => {
    // Allow requests with no origin (non-browser clients like curl, mobile apps)
    if (!origin) return callback(null, true);

    const isDevLocalhost = process.env.NODE_ENV !== 'production'
      && /^https?:\/\/localhost(:\d+)?$/.test(origin);

    if (allowedOrigins.includes(origin) || isDevLocalhost) {
      return callback(null, true);
    }

    console.warn('[CORS] Blocked origin:', origin);
    return callback(null, false);
  },
  credentials: true,
  optionsSuccessStatus: 200,
}));

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Health check
app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'OK',
    message: 'Inventory System API is running',
    timestamp: new Date().toISOString()
  });
});

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/items', itemRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/users', userRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/stock-entries', stockEntryRoutes);
app.use('/api/stock-exits', stockExitRoutes);
app.use('/api/settings', settingsRoutes);

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({
    success: false,
    message: 'Route not found'
  });
});

// Error handling middleware
app.use(errorHandler);

// Start server
const startServer = async () => {
  try {
    await connectDB();
    app.listen(PORT, () => {
      console.log(`🚀 Server running on port ${PORT}`);
      console.log(`📊 Environment: ${process.env.NODE_ENV}`);
      console.log(`🔗 Health check: http://localhost:${PORT}/health`);
    });
  } catch (error) {
    console.error('❌ Failed to start server:', error);
    process.exit(1);
  }
};

startServer();

export default app;