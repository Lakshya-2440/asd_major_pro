import cors from 'cors';
import express from 'express';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import morgan from 'morgan';
import { env } from './config/env';
import { errorHandler, notFoundHandler } from './middlewares/error.middleware';
import animalsRouter from './routes/animals';
import authRouter from './routes/auth';
import bpaRouter from './routes/bpa';
import evaluationsRouter from './routes/evaluations';
import exportRouter from './routes/export';
import healthRouter from './routes/health';
import bpaMockRouter from './mock/bpa.mock';

const app = express();
app.set('trust proxy', 1);

const allowedOrigins = env.FRONTEND_ORIGIN === '*'
  ? true
  : env.FRONTEND_ORIGIN.split(',').map((origin) => origin.trim()).filter(Boolean);

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 100,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  skip: (req) => req.path === '/health',
  message: { error: 'Too many requests, please try again later' },
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { error: 'Too many login attempts, please try again later' },
});

app.use(helmet());
app.use(
  cors({
    origin: allowedOrigins,
    credentials: true,
  })
);
app.use('/api', apiLimiter);
app.use('/api/auth/login', authLimiter);
app.use(express.json());
app.use(morgan('dev'));
app.use('/api/health', healthRouter);
app.use('/api/auth', authRouter);
app.use('/api/animals', animalsRouter);
app.use('/api/evaluations/export', exportRouter);
app.use('/api/evaluations', bpaRouter);
app.use('/api/evaluations', evaluationsRouter);
app.use('/mock/bpa', bpaMockRouter);
app.use(notFoundHandler);
app.use(errorHandler);

export default app;
