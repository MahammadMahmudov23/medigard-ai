import { Router, Response } from 'express';
import { getDb } from '../db/schema';
import { authenticate, AuthRequest } from '../middleware/auth';
import { checkInteractions } from '../services/interactionChecker';

const router = Router();
router.use(authenticate);

router.get('/', (req: AuthRequest, res: Response): void => {
  const db = getDb();
  const meds = db.prepare(`
    SELECT m.*, GROUP_CONCAT(
      json_object('id', s.id, 'time_of_day', s.time_of_day, 'days_of_week', s.days_of_week, 'with_food', s.with_food)
    ) as schedules_json
    FROM medications m
    LEFT JOIN schedules s ON s.medication_id = m.id AND s.is_active = 1
    WHERE m.user_id = ? AND m.is_active = 1
    GROUP BY m.id
    ORDER BY m.name
  `).all(req.userId);

  const result = (meds as Array<Record<string, unknown>>).map((m) => ({
    ...m,
    schedules: m.schedules_json
      ? (m.schedules_json as string).split('},{').map((s, i, arr) => {
          const fixed = arr.length > 1
            ? (i === 0 ? s + '}' : i === arr.length - 1 ? '{' + s : '{' + s + '}')
            : s;
          try { return JSON.parse(fixed); } catch { return null; }
        }).filter(Boolean)
      : [],
  }));

  res.json(result);
});

router.post('/', (req: AuthRequest, res: Response): void => {
  const { name, generic_name, dosage, form, color, shape, instructions, start_date, end_date, schedules, current_quantity, refill_quantity } = req.body;

  console.log('[POST /medications] userId:', req.userId, 'body:', JSON.stringify({ name, dosage, form, start_date, scheduleCount: schedules?.length }));

  if (!name || !dosage || !form || !start_date) {
    res.status(400).json({ error: 'name, dosage, form, and start_date are required' });
    return;
  }

  try {
    const db = getDb();

    // Verify the user actually exists (stale JWT after DB reset causes FOREIGN KEY failure)
    const userExists = db.prepare('SELECT id FROM users WHERE id = ?').get(req.userId);
    if (!userExists) {
      console.warn('[POST /medications] stale JWT — userId', req.userId, 'not in DB');
      res.status(401).json({ error: 'SESSION_EXPIRED' });
      return;
    }
    const insertMed = db.prepare(`
      INSERT INTO medications (user_id, name, generic_name, dosage, form, color, shape, instructions, start_date, end_date, current_quantity, refill_quantity)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const insertSchedule = db.prepare(`
      INSERT INTO schedules (medication_id, time_of_day, days_of_week, with_food)
      VALUES (?, ?, ?, ?)
    `);

    const transaction = db.transaction(() => {
      const medResult = insertMed.run(
        req.userId, name, generic_name || null, dosage, form,
        color || null, shape || null, instructions || null,
        start_date, end_date || null,
        current_quantity != null ? Number(current_quantity) : null,
        refill_quantity != null ? Number(refill_quantity) : null
      );
      const medId = medResult.lastInsertRowid;

      const scheduleIds: number[] = [];
      if (Array.isArray(schedules)) {
        for (const s of schedules) {
          // Normalize days_of_week: accept both array and comma-string
          const daysStr = Array.isArray(s.days_of_week)
            ? s.days_of_week.join(',')
            : (s.days_of_week || '1,2,3,4,5,6,7');
          const sr = insertSchedule.run(medId, s.time_of_day, daysStr, s.with_food ? 1 : 0);
          scheduleIds.push(sr.lastInsertRowid as number);
        }
      }
      return { medId, scheduleIds };
    });

    const { medId } = transaction();
    console.log('[POST /medications] created id:', medId);
    const med = db.prepare('SELECT * FROM medications WHERE id = ?').get(medId);
    res.status(201).json(med);
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error('[POST /medications] DB error:', msg);
    res.status(500).json({ error: msg });
  }
});

router.put('/:id', (req: AuthRequest, res: Response): void => {
  const db = getDb();
  const med = db.prepare('SELECT * FROM medications WHERE id = ? AND user_id = ?').get(req.params.id, req.userId);
  if (!med) {
    res.status(404).json({ error: 'Medication not found' });
    return;
  }

  const { name, generic_name, dosage, form, color, shape, instructions, end_date } = req.body;
  db.prepare(`
    UPDATE medications SET
      name = COALESCE(?, name),
      generic_name = COALESCE(?, generic_name),
      dosage = COALESCE(?, dosage),
      form = COALESCE(?, form),
      color = COALESCE(?, color),
      shape = COALESCE(?, shape),
      instructions = COALESCE(?, instructions),
      end_date = COALESCE(?, end_date)
    WHERE id = ?
  `).run(name || null, generic_name || null, dosage || null, form || null,
    color || null, shape || null, instructions || null, end_date || null,
    req.params.id);

  res.json(db.prepare('SELECT * FROM medications WHERE id = ?').get(req.params.id));
});

router.delete('/:id', (req: AuthRequest, res: Response): void => {
  const db = getDb();
  const result = db.prepare(
    'UPDATE medications SET is_active = 0 WHERE id = ? AND user_id = ?'
  ).run(req.params.id, req.userId);

  if (result.changes === 0) {
    res.status(404).json({ error: 'Medication not found' });
    return;
  }
  res.json({ success: true });
});

router.get('/:id/interactions', async (req: AuthRequest, res: Response): Promise<void> => {
  const db = getDb();
  const thisMed = db.prepare(
    'SELECT name FROM medications WHERE id = ? AND user_id = ? AND is_active = 1'
  ).get(req.params.id, req.userId) as { name: string } | undefined;

  if (!thisMed) {
    res.status(404).json({ error: 'Medication not found' });
    return;
  }

  const allMeds = db.prepare(
    'SELECT name FROM medications WHERE user_id = ? AND is_active = 1 AND id != ?'
  ).all(req.userId, req.params.id) as Array<{ name: string }>;

  if (allMeds.length === 0) {
    res.json({ interactions: [], summary: 'No other medications to check against' });
    return;
  }

  const names = [thisMed.name, ...allMeds.map(m => m.name)];
  const report = await checkInteractions(names);
  res.json(report);
});

export default router;
