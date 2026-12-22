import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { env } from './config/env.js';
import { pool } from './db/pool.js';
import { errorHandler, notFound } from './middleware/error.js';
import { describeLlm } from './agent/llm.js';
import authRoutes from './routes/auth.routes.js';
import agentRoutes from './routes/agent.routes.js';
import escalationRoutes from './routes/escalation.routes.js';
import evalRoutes from './routes/eval.routes.js';
import monitorRoutes from './routes/monitor.routes.js';
import adminRoutes from './routes/admin.routes.js';
import tryRoutes from './routes/try.routes.js';

export function createApp() {
  const app = express();
  app.set('trust proxy', 1); // Render terminates TLS in front of us
  app.use(helmet());
  app.use(cors({ origin: env.corsOrigins, credentials: true }));
  app.use(express.json({ limit: '100kb' }));

  // Health check for Render + UptimeRobot. Does NOT touch the database (pinging Neon every few
  // minutes keeps its compute awake and burns the free quota). Use /api/health/db for a DB check.
  app.get(['/health', '/api/health'], (_req, res) => {
    res.json({ status: 'ok', llm: describeLlm(), uptime: Math.round(process.uptime()), time: new Date().toISOString() });
  });
  app.get('/api/health/db', async (_req, res) => {
    try {
      await pool.query('SELECT 1');
      res.json({ db: 'ok' });
    } catch (err) {
      res.status(503).json({ db: 'down', error: err.message });
    }
  });
  app.get('/', (_req, res) => res.json({ name: 'VeriMind API', docs: '/health' }));

  app.use('/api/auth', authRoutes);
  app.use('/api/agent', agentRoutes);
  app.use('/api/escalations', escalationRoutes);
  app.use('/api/eval', evalRoutes);
  app.use('/api/monitor', monitorRoutes);
  app.use('/api/admin', adminRoutes);
  app.use('/api/try', tryRoutes);

  app.use(notFound);
  app.use(errorHandler);
  return app;
}
