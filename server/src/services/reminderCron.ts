import cron from 'node-cron';
import webpush from 'web-push';
import { getDb } from '../db/schema';

webpush.setVapidDetails(
  'mailto:admin@medigard.app',
  process.env.VAPID_PUBLIC_KEY || 'BEl62iUYgUivxIkv69yViEuiBIa-Ib9-SkvMeAtA3LFgDzkrxZJjSgSnfckjBJuBkr3qBUYIHBQFLXYp5Nksh8U',
  process.env.VAPID_PRIVATE_KEY || 'UUxI4O8-FbRouAevSmBQ6o18hgE4nSG3qwvJTWKSkFU'
);

async function sendPushNotification(userId: number, title: string, body: string): Promise<void> {
  const db = getDb();
  const subscriptions = db.prepare(
    'SELECT * FROM push_subscriptions WHERE user_id = ?'
  ).all(userId) as Array<{ endpoint: string; p256dh: string; auth: string }>;

  for (const sub of subscriptions) {
    try {
      await webpush.sendNotification(
        { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
        JSON.stringify({ title, body })
      );
    } catch {
      // Subscription may be expired — remove it
      db.prepare('DELETE FROM push_subscriptions WHERE endpoint = ?').run(sub.endpoint);
    }
  }
}

function markOverdueDoses(): void {
  const db = getDb();
  const thirtyMinAgo = new Date(Date.now() - 30 * 60 * 1000).toISOString();
  db.prepare(`
    UPDATE dose_log SET status = 'missed'
    WHERE status = 'pending' AND scheduled_time < ?
  `).run(thirtyMinAgo);
}

export function startReminderCron(): void {
  cron.schedule('* * * * *', async () => {
    const db = getDb();
    const now = new Date();
    const in15min = new Date(now.getTime() + 15 * 60 * 1000);
    const today = now.toISOString().split('T')[0];

    // Generate today's dose entries
    const dayOfWeek = now.getDay() === 0 ? 7 : now.getDay();
    const schedules = db.prepare(`
      SELECT s.id, s.medication_id, s.time_of_day, m.user_id
      FROM schedules s
      JOIN medications m ON m.id = s.medication_id
      WHERE m.is_active = 1 AND s.is_active = 1
        AND (m.end_date IS NULL OR m.end_date >= ?)
        AND m.start_date <= ?
      HAVING (instr(',' || s.days_of_week || ',', ',' || ? || ',') > 0)
    `).all(today, today, dayOfWeek) as Array<{
      id: number; medication_id: number; time_of_day: string; user_id: number;
    }>;

    for (const s of schedules) {
      const scheduledTime = `${today}T${s.time_of_day}:00`;
      db.prepare('INSERT OR IGNORE INTO dose_log (medication_id, schedule_id, scheduled_time) VALUES (?, ?, ?)')
        .run(s.medication_id, s.id, scheduledTime);
    }

    // Send 15-minute warnings
    const nowHHMM = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    const in15HHMM = `${String(in15min.getHours()).padStart(2, '0')}:${String(in15min.getMinutes()).padStart(2, '0')}`;

    const upcoming = db.prepare(`
      SELECT dl.id, m.name, m.dosage, m.user_id
      FROM dose_log dl
      JOIN medications m ON m.id = dl.medication_id
      JOIN schedules s ON s.id = dl.schedule_id
      WHERE dl.status = 'pending'
        AND DATE(dl.scheduled_time) = ?
        AND s.time_of_day = ?
    `).all(today, in15HHMM) as Array<{ id: number; name: string; dosage: string; user_id: number }>;

    for (const dose of upcoming) {
      await sendPushNotification(
        dose.user_id,
        'Upcoming Medication',
        `Time to take ${dose.name} ${dose.dosage} in 15 minutes`
      );
    }

    // Send at-time reminders
    const dueNow = db.prepare(`
      SELECT dl.id, m.name, m.dosage, m.user_id
      FROM dose_log dl
      JOIN medications m ON m.id = dl.medication_id
      JOIN schedules s ON s.id = dl.schedule_id
      WHERE dl.status = 'pending'
        AND DATE(dl.scheduled_time) = ?
        AND s.time_of_day = ?
    `).all(today, nowHHMM) as Array<{ id: number; name: string; dosage: string; user_id: number }>;

    for (const dose of dueNow) {
      await sendPushNotification(
        dose.user_id,
        'Take Medication Now',
        `Take your ${dose.name} ${dose.dosage} now`
      );
    }

    // Mark missed doses
    markOverdueDoses();
  });
}
