import { Router, Response } from 'express';
import { getDb } from '../db/schema';
import { authenticate, AuthRequest } from '../middleware/auth';

const router = Router();
router.use(authenticate);

router.post('/subscribe', (req: AuthRequest, res: Response): void => {
  const { endpoint, keys } = req.body;

  if (!endpoint || !keys?.p256dh || !keys?.auth) {
    res.status(400).json({ error: 'Invalid push subscription' });
    return;
  }

  const db = getDb();
  db.prepare(`
    INSERT OR REPLACE INTO push_subscriptions (user_id, endpoint, p256dh, auth)
    VALUES (?, ?, ?, ?)
  `).run(req.userId, endpoint, keys.p256dh, keys.auth);

  res.json({ success: true });
});

router.delete('/subscribe', (req: AuthRequest, res: Response): void => {
  const { endpoint } = req.body;
  const db = getDb();
  db.prepare('DELETE FROM push_subscriptions WHERE user_id = ? AND endpoint = ?')
    .run(req.userId, endpoint);
  res.json({ success: true });
});

export default router;
