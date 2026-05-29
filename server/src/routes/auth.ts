import { Router, Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import { getDb } from '../db/schema';
import { authenticate, signToken, AuthRequest } from '../middleware/auth';

const router = Router();

router.get('/has-users', (req: Request, res: Response): void => {
  const db = getDb();
  const row = db.prepare('SELECT COUNT(*) as count FROM users').get() as { count: number };
  res.json({ hasUsers: row.count > 0 });
});

router.post('/register', async (req: Request, res: Response): Promise<void> => {
  const { name, pin, date_of_birth, emergency_contact } = req.body;

  if (!name || !pin) {
    res.status(400).json({ error: 'Name and PIN are required' });
    return;
  }

  // Accept both old 4-digit PINs and new secure passwords
  if (pin.length < 4) {
    res.status(400).json({ error: 'Password must be at least 4 characters' });
    return;
  }

  const db = getDb();
  const existing = db.prepare('SELECT id FROM users WHERE name = ?').get(name);
  if (existing) {
    res.status(409).json({ error: 'User with this name already exists' });
    return;
  }

  const pin_hash = await bcrypt.hash(pin, 10);
  const result = db.prepare(
    'INSERT INTO users (name, pin_hash, date_of_birth, emergency_contact) VALUES (?, ?, ?, ?)'
  ).run(name, pin_hash, date_of_birth || null, emergency_contact || null);

  const token = signToken(result.lastInsertRowid as number);
  res.status(201).json({ token, userId: result.lastInsertRowid, name });
});

router.post('/login', async (req: Request, res: Response): Promise<void> => {
  const { name, pin } = req.body;

  if (!name || !pin) {
    res.status(400).json({ error: 'Name and PIN are required' });
    return;
  }

  const db = getDb();
  const user = db.prepare('SELECT * FROM users WHERE name = ?').get(name) as {
    id: number; name: string; pin_hash: string; date_of_birth: string; emergency_contact: string;
  } | undefined;

  if (!user) {
    res.status(401).json({ error: 'Invalid name or PIN' });
    return;
  }

  const valid = await bcrypt.compare(pin, user.pin_hash);
  if (!valid) {
    res.status(401).json({ error: 'Invalid name or PIN' });
    return;
  }

  const token = signToken(user.id);
  res.json({
    token,
    user: { id: user.id, name: user.name, date_of_birth: user.date_of_birth, emergency_contact: user.emergency_contact },
  });
});

router.get('/me', authenticate, (req: AuthRequest, res: Response): void => {
  const db = getDb();
  const user = db.prepare(
    'SELECT id, name, date_of_birth, emergency_contact, allergies, blood_type, created_at FROM users WHERE id = ?'
  ).get(req.userId);

  if (!user) {
    res.status(404).json({ error: 'User not found' });
    return;
  }

  res.json(user);
});

router.put('/me', authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  const { name, date_of_birth, emergency_contact, allergies, blood_type, current_pin, new_pin } = req.body;
  const db = getDb();

  if (new_pin) {
    if (new_pin.length < 4) {
      res.status(400).json({ error: 'Password must be at least 4 characters' });
      return;
    }
    const user = db.prepare('SELECT pin_hash FROM users WHERE id = ?').get(req.userId) as { pin_hash: string } | undefined;
    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }
    const valid = await bcrypt.compare(current_pin, user.pin_hash);
    if (!valid) {
      res.status(401).json({ error: 'Current PIN is incorrect' });
      return;
    }
    const pin_hash = await bcrypt.hash(new_pin, 10);
    db.prepare('UPDATE users SET pin_hash = ? WHERE id = ?').run(pin_hash, req.userId);
  }

  if (name || date_of_birth !== undefined || emergency_contact !== undefined || allergies !== undefined || blood_type !== undefined) {
    db.prepare(
      `UPDATE users SET
        name = COALESCE(?, name),
        date_of_birth = COALESCE(?, date_of_birth),
        emergency_contact = COALESCE(?, emergency_contact),
        allergies = COALESCE(?, allergies),
        blood_type = COALESCE(?, blood_type)
       WHERE id = ?`
    ).run(name || null, date_of_birth || null, emergency_contact || null, allergies ?? null, blood_type ?? null, req.userId);
  }

  const updated = db.prepare('SELECT id, name, date_of_birth, emergency_contact, allergies, blood_type, created_at FROM users WHERE id = ?').get(req.userId);
  res.json(updated);
});

export default router;
