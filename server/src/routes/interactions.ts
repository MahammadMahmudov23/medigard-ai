import { Router, Response } from 'express';
import { authenticate, AuthRequest } from '../middleware/auth';
import { checkInteractions } from '../services/interactionChecker';
import { getDb } from '../db/schema';

const router = Router();
router.use(authenticate);

router.post('/check', async (req: AuthRequest, res: Response): Promise<void> => {
  const { medications } = req.body;

  if (!Array.isArray(medications) || medications.length < 2) {
    res.status(400).json({ error: 'Provide at least 2 medication names' });
    return;
  }

  const report = await checkInteractions(medications as string[]);
  res.json(report);
});

router.get('/all', async (req: AuthRequest, res: Response): Promise<void> => {
  const db = getDb();
  const meds = db.prepare(
    'SELECT name FROM medications WHERE user_id = ? AND is_active = 1'
  ).all(req.userId) as Array<{ name: string }>;

  if (meds.length < 2) {
    res.json({ interactions: [], summary: 'Not enough medications to check' });
    return;
  }

  const report = await checkInteractions(meds.map(m => m.name));
  res.json(report);
});

export default router;
