import express from 'express';
import cors from 'cors';
import path from 'path';
import { getDb } from './db/schema';
import authRouter from './routes/auth';
import medicationsRouter from './routes/medications';
import scheduleRouter from './routes/schedule';
import interactionsRouter from './routes/interactions';
import prescriptionsRouter from './routes/prescriptions';
import analyticsRouter from './routes/analytics';
import notificationsRouter from './routes/notifications';
import leylaRouter from './routes/leyla';
import feedbackRouter from './routes/feedback';
import adminRouter from './routes/admin';
import careRouter from './routes/care';
import { startReminderCron } from './services/reminderCron';

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors({
  origin: (origin, callback) => {
    if (!origin) return callback(null, true);
    const allowed = (process.env.CLIENT_URL || '')
      .split(',').map(s => s.trim()).filter(Boolean);
    allowed.push('http://localhost:5173', 'http://localhost:3000');
    if (allowed.includes(origin) || /\.vercel\.app$/.test(origin)) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true,
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// Initialize DB
getDb();

app.use('/api/auth', authRouter);
app.use('/api/medications', medicationsRouter);
app.use('/api/schedule', scheduleRouter);
app.use('/api/interactions', interactionsRouter);
app.use('/api/prescriptions', prescriptionsRouter);
app.use('/api/analytics', analyticsRouter);
app.use('/api/notifications', notificationsRouter);
app.use('/api/leyla', leylaRouter);
app.use('/api', feedbackRouter);
app.use('/api/admin', adminRouter);
app.use('/api/care', careRouter);

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.get('/api/debug-paths', (_req, res) => {
  const fs2 = require('fs');
  const pub = path.join(__dirname, '../public');
  const files = fs2.existsSync(pub) ? fs2.readdirSync(pub) : [];
  res.json({
    __dirname,
    publicPath: pub,
    publicExists: fs2.existsSync(pub),
    publicFiles: files,
    cwd: process.cwd(),
  });
});

// ── Serve client build (Railway hosting) ──────────────────────────────────────
// When SERVE_CLIENT=true or client build exists, serve the React SPA + landing page.
// This makes the Railway URL fully self-contained (no Vercel needed).
const clientBuildPath = path.join(__dirname, '../public');
const fs = require('fs');
if (fs.existsSync(clientBuildPath)) {
  // Static assets (JS/CSS/icons/fonts/etc.)
  app.use(express.static(clientBuildPath, { index: false }));

  // React SPA — serve app.html for all /app routes
  app.get('/app', (_req, res) => {
    res.sendFile(path.join(clientBuildPath, 'app.html'));
  });
  app.get('/app/*', (_req, res) => {
    res.sendFile(path.join(clientBuildPath, 'app.html'));
  });

  // Landing page at root (and /landing alias)
  app.get('/landing', (_req, res) => {
    res.sendFile(path.join(clientBuildPath, 'index.html'));
  });
  app.get('/', (_req, res) => {
    res.sendFile(path.join(clientBuildPath, 'index.html'));
  });

  console.log('Serving client build from', clientBuildPath);
}

app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Internal server error' });
});

app.listen(PORT, () => {
  console.log(`Qayğı API running on port ${PORT}`);
  startReminderCron();
});

export default app;
