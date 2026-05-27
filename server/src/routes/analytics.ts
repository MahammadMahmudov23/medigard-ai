import { Router, Response } from 'express';
import { getDb } from '../db/schema';
import { authenticate, AuthRequest } from '../middleware/auth';

const router = Router();
router.use(authenticate);

router.get('/adherence', (req: AuthRequest, res: Response): void => {
  const db = getDb();
  const days = parseInt(String(req.query.days || '30'));
  const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();

  const overall = db.prepare(`
    SELECT
      COUNT(*) as total,
      SUM(CASE WHEN status = 'taken' THEN 1 ELSE 0 END) as taken
    FROM dose_log dl
    JOIN medications m ON m.id = dl.medication_id
    WHERE m.user_id = ? AND dl.scheduled_time >= ? AND status != 'pending'
  `).get(req.userId, since) as { total: number; taken: number };

  const byMed = db.prepare(`
    SELECT
      m.id as medication_id,
      m.name,
      COUNT(*) as total,
      SUM(CASE WHEN dl.status = 'taken' THEN 1 ELSE 0 END) as taken
    FROM dose_log dl
    JOIN medications m ON m.id = dl.medication_id
    WHERE m.user_id = ? AND dl.scheduled_time >= ? AND dl.status != 'pending'
    GROUP BY m.id
    ORDER BY m.name
  `).all(req.userId, since) as Array<{ medication_id: number; name: string; total: number; taken: number }>;

  res.json({
    overall_rate: overall.total > 0 ? Math.round((overall.taken / overall.total) * 100) : 0,
    total_doses: overall.total,
    taken_doses: overall.taken,
    by_medication: byMed.map(m => ({
      ...m,
      rate: m.total > 0 ? Math.round((m.taken / m.total) * 100) : 0,
    })),
    period_days: days,
  });
});

router.get('/streaks', (req: AuthRequest, res: Response): void => {
  const db = getDb();

  const dailyAdherence = db.prepare(`
    SELECT
      DATE(dl.scheduled_time) as day,
      COUNT(*) as total,
      SUM(CASE WHEN dl.status = 'taken' THEN 1 ELSE 0 END) as taken
    FROM dose_log dl
    JOIN medications m ON m.id = dl.medication_id
    WHERE m.user_id = ? AND dl.status != 'pending'
    GROUP BY DATE(dl.scheduled_time)
    ORDER BY day DESC
    LIMIT 90
  `).all(req.userId) as Array<{ day: string; total: number; taken: number }>;

  let currentStreak = 0;
  let longestStreak = 0;
  let tempStreak = 0;

  for (const d of dailyAdherence) {
    const perfect = d.taken === d.total && d.total > 0;
    if (perfect) {
      tempStreak++;
      if (currentStreak === 0) currentStreak = tempStreak;
      longestStreak = Math.max(longestStreak, tempStreak);
    } else {
      if (currentStreak === 0) currentStreak = 0;
      tempStreak = 0;
    }
  }

  res.json({ current_streak: currentStreak, longest_streak: longestStreak });
});

router.get('/missed-doses', (req: AuthRequest, res: Response): void => {
  const db = getDb();
  const days = parseInt(String(req.query.days || '30'));
  const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();

  const byTime = db.prepare(`
    SELECT
      SUBSTR(s.time_of_day, 1, 2) as hour,
      COUNT(*) as missed_count
    FROM dose_log dl
    JOIN schedules s ON s.id = dl.schedule_id
    JOIN medications m ON m.id = dl.medication_id
    WHERE m.user_id = ? AND dl.status IN ('missed', 'skipped') AND dl.scheduled_time >= ?
    GROUP BY hour
    ORDER BY missed_count DESC
  `).all(req.userId, since);

  const byMed = db.prepare(`
    SELECT
      m.name,
      COUNT(*) as missed_count
    FROM dose_log dl
    JOIN medications m ON m.id = dl.medication_id
    WHERE m.user_id = ? AND dl.status IN ('missed', 'skipped') AND dl.scheduled_time >= ?
    GROUP BY m.id
    ORDER BY missed_count DESC
    LIMIT 5
  `).all(req.userId, since);

  res.json({ by_time_of_day: byTime, by_medication: byMed, period_days: days });
});

export default router;
