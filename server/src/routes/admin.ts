import { Router, Request, Response, NextFunction } from 'express';
import { getDb } from '../db/schema';

const router = Router();

function adminAuth(req: Request, res: Response, next: NextFunction): void {
  const password = req.headers['x-admin-password'] as string | undefined;
  if (!password || password !== (process.env.ADMIN_PASSWORD || 'qaygi2024')) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }
  next();
}

router.use(adminAuth);

// POST /api/admin/auth — verify admin password
router.post('/auth', (req: Request, res: Response): void => {
  res.json({ ok: true });
});

// GET /api/admin/stats
router.get('/stats', (req: Request, res: Response): void => {
  const db = getDb();

  const totalUsers = (db.prepare('SELECT COUNT(*) as c FROM users').get() as { c: number }).c;
  const todayActive = (db.prepare(
    `SELECT COUNT(DISTINCT user_id) as c FROM events
     WHERE date(created_at) = date('now')`
  ).get() as { c: number }).c;
  const ratingRow = db.prepare(
    'SELECT AVG(stars) as avg, COUNT(*) as cnt FROM app_ratings'
  ).get() as { avg: number | null; cnt: number };
  const avgRating = ratingRow.avg ? Math.round(ratingRow.avg * 10) / 10 : null;

  const adherenceRow = db.prepare(
    `SELECT
       ROUND(100.0 * SUM(CASE WHEN status = 'taken' THEN 1 ELSE 0 END) /
             MAX(COUNT(*), 1), 1) as pct
     FROM dose_log
     WHERE scheduled_time >= datetime('now', '-7 days')`
  ).get() as { pct: number | null };

  const weeklyNewUsers = (db.prepare(
    `SELECT COUNT(*) as c FROM users WHERE created_at >= datetime('now', '-7 days')`
  ).get() as { c: number }).c;

  const yesterdayActive = (db.prepare(
    `SELECT COUNT(DISTINCT user_id) as c FROM events
     WHERE date(created_at) = date('now', '-1 day')`
  ).get() as { c: number }).c;

  res.json({
    totalUsers,
    weeklyNewUsers,
    todayActive,
    yesterdayActive,
    avgRating,
    ratingCount: ratingRow.cnt,
    adherencePct: adherenceRow.pct ?? 0,
  });
});

// GET /api/admin/charts
router.get('/charts', (req: Request, res: Response): void => {
  const db = getDb();

  const registrations = db.prepare(
    `SELECT date(created_at) as day, COUNT(*) as cnt
     FROM users
     WHERE created_at >= datetime('now', '-30 days')
     GROUP BY day ORDER BY day`
  ).all() as Array<{ day: string; cnt: number }>;

  const dau = db.prepare(
    `SELECT date(created_at) as day, COUNT(DISTINCT user_id) as cnt
     FROM events
     WHERE created_at >= datetime('now', '-14 days')
     GROUP BY day ORDER BY day`
  ).all() as Array<{ day: string; cnt: number }>;

  const eventTypes = db.prepare(
    `SELECT event_type, COUNT(*) as cnt
     FROM events
     GROUP BY event_type ORDER BY cnt DESC LIMIT 10`
  ).all() as Array<{ event_type: string; cnt: number }>;

  const languages = db.prepare(
    `SELECT json_extract(metadata, '$.language') as lang, COUNT(*) as cnt
     FROM events
     WHERE event_type = 'user_login' AND json_extract(metadata, '$.language') IS NOT NULL
     GROUP BY lang ORDER BY cnt DESC`
  ).all() as Array<{ lang: string; cnt: number }>;

  res.json({ registrations, dau, eventTypes, languages });
});

// GET /api/admin/ratings
router.get('/ratings', (req: Request, res: Response): void => {
  const db = getDb();
  const page = parseInt(req.query.page as string) || 1;
  const limit = 50;
  const offset = (page - 1) * limit;

  const ratings = db.prepare(
    `SELECT r.*, u.name as user_name
     FROM app_ratings r LEFT JOIN users u ON u.id = r.user_id
     ORDER BY r.created_at DESC LIMIT ? OFFSET ?`
  ).all(limit, offset);

  const distribution = db.prepare(
    `SELECT stars, COUNT(*) as cnt FROM app_ratings GROUP BY stars ORDER BY stars DESC`
  ).all() as Array<{ stars: number; cnt: number }>;

  const total = (db.prepare('SELECT COUNT(*) as c FROM app_ratings').get() as { c: number }).c;

  res.json({ ratings, distribution, total });
});

// GET /api/admin/ratings/export — CSV download
router.get('/ratings/export', (req: Request, res: Response): void => {
  const db = getDb();
  const ratings = db.prepare(
    `SELECT r.stars, r.comment, r.trigger, r.created_at, u.name as user_name
     FROM app_ratings r LEFT JOIN users u ON u.id = r.user_id
     ORDER BY r.created_at DESC`
  ).all() as Array<{ stars: number; comment: string; trigger: string; created_at: string; user_name: string }>;

  const header = 'Stars,Comment,Trigger,Date,User\n';
  const rows = ratings.map(r =>
    `${r.stars},"${(r.comment || '').replace(/"/g, '""')}","${r.trigger || ''}","${r.created_at}","${r.user_name || ''}"`
  ).join('\n');

  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', 'attachment; filename="qaygi-ratings.csv"');
  res.send(header + rows);
});

// GET /api/admin/stories
router.get('/stories', (req: Request, res: Response): void => {
  const db = getDb();
  const stories = db.prepare(
    `SELECT s.*, u.name as user_name
     FROM stories s LEFT JOIN users u ON u.id = s.user_id
     ORDER BY s.created_at DESC`
  ).all();
  res.json({ stories });
});

// GET /api/admin/users
router.get('/users', (req: Request, res: Response): void => {
  const db = getDb();
  const page = parseInt(req.query.page as string) || 1;
  const search = (req.query.search as string) || '';
  const limit = 50;
  const offset = (page - 1) * limit;

  const users = db.prepare(
    `SELECT u.id, u.name, u.created_at,
       (SELECT MAX(created_at) FROM events WHERE user_id = u.id) as last_active,
       (SELECT COUNT(*) FROM medications WHERE user_id = u.id) as med_count,
       (SELECT COUNT(*) FROM dose_log dl JOIN medications m ON m.id = dl.medication_id WHERE m.user_id = u.id) as dose_count,
       (SELECT stars FROM app_ratings WHERE user_id = u.id ORDER BY created_at DESC LIMIT 1) as rating
     FROM users u
     WHERE u.name LIKE ?
     ORDER BY u.created_at DESC LIMIT ? OFFSET ?`
  ).all(`%${search}%`, limit, offset);

  const total = (db.prepare(
    'SELECT COUNT(*) as c FROM users WHERE name LIKE ?'
  ).get(`%${search}%`) as { c: number }).c;

  res.json({ users, total });
});

// GET /api/admin/events
router.get('/events', (req: Request, res: Response): void => {
  const db = getDb();
  const page = parseInt(req.query.page as string) || 1;
  const type = req.query.type as string || '';
  const limit = 100;
  const offset = (page - 1) * limit;

  const events = db.prepare(
    `SELECT e.*, u.name as user_name
     FROM events e LEFT JOIN users u ON u.id = e.user_id
     WHERE (? = '' OR e.event_type = ?)
     ORDER BY e.created_at DESC LIMIT ? OFFSET ?`
  ).all(type, type, limit, offset);

  const total = (db.prepare(
    `SELECT COUNT(*) as c FROM events WHERE (? = '' OR event_type = ?)`
  ).get(type, type) as { c: number }).c;

  res.json({ events, total });
});

export default router;
