import { Router, Request, Response } from 'express';
import { getDb } from '../db/schema';
import { authenticate, AuthRequest } from '../middleware/auth';

const router = Router();

// POST /api/events — log a user event
router.post('/events', authenticate, (req: AuthRequest, res: Response): void => {
  const db = getDb();
  const { event_type, metadata } = req.body;
  if (!event_type) { res.status(400).json({ error: 'event_type required' }); return; }
  db.prepare('INSERT INTO events (user_id, event_type, metadata) VALUES (?, ?, ?)')
    .run(req.userId, event_type, metadata ? JSON.stringify(metadata) : null);
  res.json({ ok: true });
});

// POST /api/ratings
router.post('/ratings', authenticate, (req: AuthRequest, res: Response): void => {
  const db = getDb();
  const { stars, comment, trigger } = req.body;
  if (!stars || stars < 1 || stars > 5) { res.status(400).json({ error: 'stars 1-5 required' }); return; }
  db.prepare('INSERT INTO app_ratings (user_id, stars, comment, trigger) VALUES (?, ?, ?, ?)')
    .run(req.userId, stars, comment || null, trigger || null);
  db.prepare('INSERT INTO events (user_id, event_type, metadata) VALUES (?, ?, ?)')
    .run(req.userId, 'rating_submitted', JSON.stringify({ stars, trigger }));
  res.json({ ok: true });
});

// POST /api/stories
router.post('/stories', authenticate, (req: AuthRequest, res: Response): void => {
  const db = getDb();
  const { name, story, can_use_as_testimonial } = req.body;
  if (!story || story.trim().length < 10) { res.status(400).json({ error: 'story too short' }); return; }
  db.prepare('INSERT INTO stories (user_id, name, story, can_use_as_testimonial) VALUES (?, ?, ?, ?)')
    .run(req.userId, name || null, story, can_use_as_testimonial ? 1 : 0);
  db.prepare('INSERT INTO events (user_id, event_type, metadata) VALUES (?, ?, ?)')
    .run(req.userId, 'story_submitted', null);
  res.json({ ok: true });
});

// Public event log (no auth needed for app_shared etc.)
router.post('/events/public', (req: Request, res: Response): void => {
  const db = getDb();
  const { user_id, event_type, metadata } = req.body;
  if (!event_type) { res.status(400).json({ error: 'event_type required' }); return; }
  db.prepare('INSERT INTO events (user_id, event_type, metadata) VALUES (?, ?, ?)')
    .run(user_id || null, event_type, metadata ? JSON.stringify(metadata) : null);
  res.json({ ok: true });
});

export default router;
