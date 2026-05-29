import { Router, Response } from 'express';
import { getDb } from '../db/schema';
import { authenticate, AuthRequest } from '../middleware/auth';

const router = Router();
router.use(authenticate);

// Generate a 6-digit join code (valid 24h)
router.post('/generate-code', (req: AuthRequest, res: Response): void => {
  const db = getDb();
  const code = Math.floor(100000 + Math.random() * 900000).toString();
  const expires = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();

  // Upsert: one pending code per user
  db.prepare('DELETE FROM care_partners WHERE user_id = ? AND partner_user_id IS NULL').run(req.userId);
  db.prepare(
    'INSERT INTO care_partners (user_id, share_code, code_expires_at) VALUES (?, ?, ?)'
  ).run(req.userId, code, expires);

  res.json({ code, expires });
});

// Join as care partner using code
router.post('/join', (req: AuthRequest, res: Response): void => {
  const db = getDb();
  const { code } = req.body;
  if (!code) { res.status(400).json({ error: 'code required' }); return; }

  const row = db.prepare(
    `SELECT * FROM care_partners
     WHERE share_code = ? AND partner_user_id IS NULL
     AND code_expires_at > datetime('now')`
  ).get(code) as { id: number; user_id: number } | undefined;

  if (!row) { res.status(404).json({ error: 'Invalid or expired code' }); return; }
  if (row.user_id === req.userId) { res.status(400).json({ error: 'Cannot watch yourself' }); return; }

  db.prepare('UPDATE care_partners SET partner_user_id = ?, share_code = NULL WHERE id = ?')
    .run(req.userId, row.id);

  const watched = db.prepare('SELECT id, name FROM users WHERE id = ?').get(row.user_id) as { id: number; name: string };
  res.json({ ok: true, watching: watched });
});

// Get list of people this user is watching
router.get('/watching', (req: AuthRequest, res: Response): void => {
  const db = getDb();
  const partners = db.prepare(
    `SELECT cp.id, u.id as user_id, u.name
     FROM care_partners cp JOIN users u ON u.id = cp.user_id
     WHERE cp.partner_user_id = ?`
  ).all(req.userId);
  res.json(partners);
});

// Get list of people watching this user
router.get('/watchers', (req: AuthRequest, res: Response): void => {
  const db = getDb();
  const watchers = db.prepare(
    `SELECT cp.id, u.id as partner_id, u.name
     FROM care_partners cp JOIN users u ON u.id = cp.partner_user_id
     WHERE cp.user_id = ?`
  ).all(req.userId);
  res.json(watchers);
});

// Read-only today's schedule for a watched user
router.get('/watch/:userId', (req: AuthRequest, res: Response): void => {
  const db = getDb();
  const targetId = parseInt(req.params.userId);

  // Verify permission
  const link = db.prepare(
    'SELECT id FROM care_partners WHERE user_id = ? AND partner_user_id = ?'
  ).get(targetId, req.userId);
  if (!link) { res.status(403).json({ error: 'Not authorized to watch this user' }); return; }

  const today = new Date().toISOString().split('T')[0];
  const dow = new Date().getDay() === 0 ? 7 : new Date().getDay();

  const schedule = db.prepare(`
    SELECT s.time_of_day, m.name as medication_name, m.dosage,
           COALESCE(dl.status, 'pending') as status
    FROM schedules s
    JOIN medications m ON m.id = s.medication_id
    LEFT JOIN dose_log dl ON dl.schedule_id = s.id AND DATE(dl.scheduled_time) = ?
    WHERE m.user_id = ? AND m.is_active = 1 AND s.is_active = 1
    AND (',' || s.days_of_week || ',') LIKE ('%,' || ? || ',%')
    ORDER BY s.time_of_day
  `).all(today, targetId, dow);

  const user = db.prepare('SELECT name FROM users WHERE id = ?').get(targetId) as { name: string };

  const total = schedule.length;
  const taken = (schedule as Array<{ status: string }>).filter(s => s.status === 'taken').length;

  const streakRow = db.prepare(`
    SELECT COUNT(DISTINCT DATE(dl.scheduled_time)) as streak
    FROM dose_log dl
    JOIN medications m ON m.id = dl.medication_id
    WHERE m.user_id = ? AND dl.status = 'taken'
    AND dl.scheduled_time >= datetime('now', '-30 days')
  `).get(targetId) as { streak: number };

  res.json({
    user: user?.name,
    today: { total, taken, adherencePct: total > 0 ? Math.round((taken / total) * 100) : 0 },
    streak: streakRow?.streak || 0,
    schedule,
  });
});

// Remove a care partner link
router.delete('/:id', (req: AuthRequest, res: Response): void => {
  const db = getDb();
  db.prepare(
    'DELETE FROM care_partners WHERE id = ? AND (user_id = ? OR partner_user_id = ?)'
  ).run(req.params.id, req.userId, req.userId);
  res.json({ ok: true });
});

export default router;
