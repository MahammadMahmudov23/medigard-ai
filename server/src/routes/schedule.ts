import { Router, Response } from 'express';
import { getDb } from '../db/schema';
import { authenticate, AuthRequest } from '../middleware/auth';
import { getMissedDoseAdvice } from '../services/missedDoseAdvice';

const router = Router();
router.use(authenticate);

// Baku is UTC+4. Derive "today" using the UTC offset so the date is always
// correct even when Railway runs in UTC.
function getBakuDateStr(): string {
  const BAKU_OFFSET_MS = 4 * 60 * 60 * 1000;
  return new Date(Date.now() + BAKU_OFFSET_MS).toISOString().split('T')[0];
}

function getBakuDayOfWeek(): number {
  const BAKU_OFFSET_MS = 4 * 60 * 60 * 1000;
  const day = new Date(Date.now() + BAKU_OFFSET_MS).getUTCDay();
  return day === 0 ? 7 : day;
}

// Keep the old names as aliases so generate-today still works
function getTodayDateStr(): string { return getBakuDateStr(); }
function getCurrentDayOfWeek(): number { return getBakuDayOfWeek(); }

router.get('/today', (req: AuthRequest, res: Response): void => {
  const db = getDb();
  const today = getBakuDateStr();
  const dayOfWeek = getBakuDayOfWeek();

  // ── Step 1: auto-generate missing pending dose_log entries ────────────────
  // This replaces the fire-and-forget generateToday() call on the frontend
  // and eliminates the race condition.
  const activeSchedules = db.prepare(`
    SELECT s.id as schedule_id, s.medication_id, s.time_of_day, s.days_of_week
    FROM schedules s
    JOIN medications m ON m.id = s.medication_id
    WHERE m.user_id = ?
      AND m.is_active = 1
      AND s.is_active = 1
      AND (m.end_date IS NULL OR m.end_date >= ?)
      AND m.start_date <= ?
  `).all(req.userId, today, today) as Array<{
    schedule_id: number; medication_id: number; time_of_day: string; days_of_week: string;
  }>;

  const insertDose = db.prepare(`
    INSERT INTO dose_log (medication_id, schedule_id, scheduled_time, status)
    SELECT ?, ?, ?, 'pending'
    WHERE NOT EXISTS (
      SELECT 1 FROM dose_log
      WHERE schedule_id = ? AND DATE(scheduled_time) = ?
    )
  `);

  for (const s of activeSchedules) {
    const days = s.days_of_week.split(',').map((d: string) => d.trim());
    if (!days.includes(String(dayOfWeek))) continue;
    const scheduledTime = `${today}T${s.time_of_day}:00`;
    insertDose.run(s.medication_id, s.schedule_id, scheduledTime, s.schedule_id, today);
  }

  // ── Step 2: fetch the complete schedule for today ─────────────────────────
  // Use WHERE (not HAVING) for the day-of-week filter — HAVING without GROUP BY
  // evaluates once for the whole result set in SQLite, not per row.
  const scheduleItems = db.prepare(`
    SELECT
      s.id as schedule_id,
      m.id as medication_id,
      m.name as medication_name,
      m.dosage,
      m.form,
      m.color,
      m.instructions,
      s.time_of_day,
      s.with_food,
      dl.id as dose_log_id,
      COALESCE(dl.status, 'pending') as status,
      dl.taken_time
    FROM schedules s
    JOIN medications m ON m.id = s.medication_id
    LEFT JOIN dose_log dl ON dl.schedule_id = s.id
      AND DATE(dl.scheduled_time) = ?
    WHERE m.user_id = ?
      AND m.is_active = 1
      AND s.is_active = 1
      AND (m.end_date IS NULL OR m.end_date >= ?)
      AND m.start_date <= ?
      AND (instr(',' || s.days_of_week || ',', ',' || ? || ',') > 0)
    ORDER BY s.time_of_day
  `).all(today, req.userId, today, today, dayOfWeek);

  res.json(scheduleItems);
});

router.get('/upcoming', (req: AuthRequest, res: Response): void => {
  const db = getDb();
  const now = new Date();
  const nowStr = now.toISOString();
  const in24h = new Date(now.getTime() + 24 * 60 * 60 * 1000).toISOString();

  const items = db.prepare(`
    SELECT
      s.id as schedule_id,
      m.id as medication_id,
      m.name as medication_name,
      m.dosage,
      m.form,
      m.color,
      s.time_of_day,
      s.with_food
    FROM schedules s
    JOIN medications m ON m.id = s.medication_id
    WHERE m.user_id = ?
      AND m.is_active = 1
      AND s.is_active = 1
    ORDER BY s.time_of_day
    LIMIT 20
  `).all(req.userId);

  res.json({ items, from: nowStr, to: in24h });
});

router.post('/dose/:id/take', async (req: AuthRequest, res: Response): Promise<void> => {
  const db = getDb();
  const doseLog = db.prepare(`
    SELECT dl.*, m.user_id, m.name as medication_name, m.dosage
    FROM dose_log dl
    JOIN medications m ON m.id = dl.medication_id
    WHERE dl.id = ? AND m.user_id = ?
  `).get(req.params.id, req.userId) as {
    id: number; medication_id: number; scheduled_time: string;
    status: string; user_id: number; medication_name: string; dosage: string;
  } | undefined;

  if (!doseLog) {
    res.status(404).json({ error: 'Dose log not found' });
    return;
  }

  // Overdose prevention: check if same medication taken in last 2 hours
  const twoHoursAgo = new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString();
  const recentDose = db.prepare(`
    SELECT id FROM dose_log
    WHERE medication_id = ? AND status = 'taken' AND taken_time > ?
  `).get(doseLog.medication_id, twoHoursAgo);

  if (recentDose) {
    res.status(409).json({
      error: 'overdose_warning',
      message: `You already logged ${doseLog.medication_name} as taken within the last 2 hours. Taking again may be dangerous.`,
      requiresConfirmation: true,
    });
    return;
  }

  db.prepare(
    "UPDATE dose_log SET status = 'taken', taken_time = CURRENT_TIMESTAMP WHERE id = ?"
  ).run(req.params.id);

  // Decrement quantity if tracked
  db.prepare(
    "UPDATE medications SET current_quantity = MAX(0, current_quantity - 1) WHERE id = ? AND current_quantity IS NOT NULL"
  ).run(doseLog.medication_id);

  res.json({ success: true, takenAt: new Date().toISOString() });
});

router.post('/dose/:id/take/confirm', (req: AuthRequest, res: Response): void => {
  const db = getDb();
  const doseLog = db.prepare(`
    SELECT dl.*, m.user_id FROM dose_log dl
    JOIN medications m ON m.id = dl.medication_id
    WHERE dl.id = ? AND m.user_id = ?
  `).get(req.params.id, req.userId) as { id: number; user_id: number } | undefined;

  if (!doseLog) {
    res.status(404).json({ error: 'Dose log not found' });
    return;
  }

  db.prepare(
    "UPDATE dose_log SET status = 'taken', taken_time = CURRENT_TIMESTAMP WHERE id = ?"
  ).run(req.params.id);

  res.json({ success: true, takenAt: new Date().toISOString(), confirmedOverride: true });
});

router.post('/dose/:id/skip', async (req: AuthRequest, res: Response): Promise<void> => {
  const db = getDb();
  const doseLog = db.prepare(`
    SELECT dl.*, m.user_id, m.name as medication_name, m.dosage, dl.scheduled_time
    FROM dose_log dl
    JOIN medications m ON m.id = dl.medication_id
    WHERE dl.id = ? AND m.user_id = ?
  `).get(req.params.id, req.userId) as {
    id: number; user_id: number; medication_name: string;
    dosage: string; scheduled_time: string;
  } | undefined;

  if (!doseLog) {
    res.status(404).json({ error: 'Dose log not found' });
    return;
  }

  const { reason } = req.body;
  db.prepare(
    "UPDATE dose_log SET status = 'skipped', notes = ? WHERE id = ?"
  ).run(reason || null, req.params.id);

  const scheduledTime = new Date(doseLog.scheduled_time).toLocaleTimeString();
  const currentTime = new Date().toLocaleTimeString();
  const advice = await getMissedDoseAdvice(doseLog.medication_name, scheduledTime, currentTime);

  res.json({ success: true, advice });
});

router.get('/history', (req: AuthRequest, res: Response): void => {
  const db = getDb();
  const days = parseInt(String(req.query.days || '30'));
  const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();

  const history = db.prepare(`
    SELECT dl.*, m.name as medication_name, m.dosage
    FROM dose_log dl
    JOIN medications m ON m.id = dl.medication_id
    WHERE m.user_id = ? AND dl.scheduled_time >= ?
    ORDER BY dl.scheduled_time DESC
  `).all(req.userId, since);

  res.json(history);
});

// Create dose log entries for today's schedule
router.post('/generate-today', (req: AuthRequest, res: Response): void => {
  const db = getDb();
  const today = getBakuDateStr();
  const dayOfWeek = getBakuDayOfWeek();

  // Fixed: WHERE per-row filter instead of HAVING (SQLite HAVING without GROUP BY
  // evaluates once for the whole result, not per row)
  const schedules = db.prepare(`
    SELECT s.id, s.medication_id, s.time_of_day
    FROM schedules s
    JOIN medications m ON m.id = s.medication_id
    WHERE m.user_id = ? AND m.is_active = 1 AND s.is_active = 1
      AND (m.end_date IS NULL OR m.end_date >= ?)
      AND m.start_date <= ?
      AND (instr(',' || s.days_of_week || ',', ',' || ? || ',') > 0)
  `).all(req.userId, today, today, dayOfWeek) as Array<{ id: number; medication_id: number; time_of_day: string }>;

  const insertDose = db.prepare(`
    INSERT INTO dose_log (medication_id, schedule_id, scheduled_time, status)
    SELECT ?, ?, ?, 'pending'
    WHERE NOT EXISTS (
      SELECT 1 FROM dose_log WHERE schedule_id = ? AND DATE(scheduled_time) = ?
    )
  `);

  let created = 0;
  for (const s of schedules) {
    const scheduledTime = `${today}T${s.time_of_day}:00`;
    const result = insertDose.run(s.medication_id, s.id, scheduledTime, s.id, today);
    if (result.changes > 0) created++;
  }

  res.json({ created, today, dayOfWeek });
});

// Debug endpoint — returns raw schedule data for troubleshooting
router.get('/debug', (req: AuthRequest, res: Response): void => {
  const db = getDb();
  const today = getBakuDateStr();
  const dayOfWeek = getBakuDayOfWeek();

  const medications = db.prepare(
    'SELECT id, name, is_active, start_date, end_date FROM medications WHERE user_id = ?'
  ).all(req.userId);

  const schedules = db.prepare(`
    SELECT s.*, m.name as med_name FROM schedules s
    JOIN medications m ON m.id = s.medication_id
    WHERE m.user_id = ?
  `).all(req.userId);

  const doseLogs = db.prepare(`
    SELECT dl.*, m.name as med_name FROM dose_log dl
    JOIN medications m ON m.id = dl.medication_id
    WHERE m.user_id = ? AND DATE(dl.scheduled_time) >= date('now', '-3 days')
    ORDER BY dl.scheduled_time DESC LIMIT 50
  `).all(req.userId);

  console.log('[DEBUG SCHEDULE] userId:', req.userId, 'today:', today, 'dow:', dayOfWeek);

  res.json({
    serverTime: new Date().toISOString(),
    bakuToday: today,
    bakuDayOfWeek: dayOfWeek,
    medications,
    schedules,
    recentDoseLogs: doseLogs,
  });
});

export default router;
