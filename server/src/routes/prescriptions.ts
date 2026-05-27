import { Router, Response } from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { getDb } from '../db/schema';
import { authenticate, AuthRequest } from '../middleware/auth';
import { parsePrescriptionText } from '../services/ocrService';

const UPLOAD_DIR = path.join(__dirname, '../../uploads');
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const storage = multer.diskStorage({
  destination: UPLOAD_DIR,
  filename: (_req, file, cb) => {
    cb(null, `${Date.now()}-${file.originalname.replace(/[^a-zA-Z0-9.]/g, '_')}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
    cb(null, allowed.includes(file.mimetype));
  },
});

const router = Router();
router.use(authenticate);

router.post('/scan', upload.single('image'), async (req: AuthRequest, res: Response): Promise<void> => {
  if (!req.file) {
    res.status(400).json({ error: 'No image file uploaded' });
    return;
  }

  const db = getDb();
  const prescriptionResult = db.prepare(
    'INSERT INTO prescriptions (user_id, image_path, status) VALUES (?, ?, ?)'
  ).run(req.userId, req.file.path, 'pending');
  const prescriptionId = prescriptionResult.lastInsertRowid;

  // Run Tesseract OCR
  let ocrText = '';
  try {
    const { createWorker } = await import('tesseract.js');
    const worker = await createWorker('eng');
    const { data } = await worker.recognize(req.file.path);
    ocrText = data.text;
    await worker.terminate();
  } catch (err) {
    ocrText = '';
  }

  db.prepare('UPDATE prescriptions SET ocr_text = ? WHERE id = ?').run(ocrText, prescriptionId);

  // Parse with Claude
  let parsedResult = null;
  if (ocrText.trim().length > 10) {
    try {
      parsedResult = await parsePrescriptionText(ocrText);
      db.prepare('UPDATE prescriptions SET parsed_medications = ?, status = ? WHERE id = ?')
        .run(JSON.stringify(parsedResult), 'processed', prescriptionId);
    } catch {
      db.prepare("UPDATE prescriptions SET status = 'processed' WHERE id = ?").run(prescriptionId);
    }
  }

  res.json({
    prescriptionId,
    ocrText,
    parsed: parsedResult,
  });
});

router.get('/', (req: AuthRequest, res: Response): void => {
  const db = getDb();
  const prescriptions = db.prepare(
    'SELECT * FROM prescriptions WHERE user_id = ? ORDER BY created_at DESC'
  ).all(req.userId);
  res.json(prescriptions);
});

router.put('/:id/review', (req: AuthRequest, res: Response): void => {
  const db = getDb();
  const result = db.prepare(
    "UPDATE prescriptions SET status = 'reviewed' WHERE id = ? AND user_id = ?"
  ).run(req.params.id, req.userId);

  if (result.changes === 0) {
    res.status(404).json({ error: 'Prescription not found' });
    return;
  }
  res.json({ success: true });
});

export default router;
