# MediGuard AI 💊

A mobile-first AI-powered medication manager for patients — especially elderly users — to manage medications safely with reminders, OCR prescription scanning, and drug interaction detection.

## Features

- **Medication Reminders** — Push notifications 15 min before and at dose time
- **Drug Interaction Checker** — AI-powered analysis using Claude claude-sonnet-4-20250514
- **Prescription Scanner** — OCR via Tesseract.js + AI parsing extracts medications from photos
- **Adherence Tracking** — Daily/monthly charts, streaks, missed-dose patterns
- **Safety Features** — Overdose prevention, missed-dose AI advice, emergency info screen
- **Accessibility** — Large text mode, high contrast, voice readout, 56px touch targets

## Architecture

```
medigard-ai/
├── client/          # React 18 + Vite + Tailwind (port 5173)
│   ├── src/
│   │   ├── pages/   # SetupPage, HomePage, MedicationsPage, ...
│   │   ├── components/   # PillCard, PINPad, AdherenceRing, ...
│   │   ├── services/     # axios API client
│   │   └── store/        # Zustand auth store
│   └── public/sw.js      # Service worker for push notifications
├── server/          # Express + TypeScript (port 3001)
│   ├── src/
│   │   ├── routes/  # auth, medications, schedule, interactions, ...
│   │   ├── services/ # interactionChecker, ocrService, reminderCron
│   │   └── db/      # SQLite schema (better-sqlite3)
└── shared/          # TypeScript types shared between client and server
```

## Local Development

### Prerequisites
- Node.js 20+
- `ANTHROPIC_API_KEY` from [console.anthropic.com](https://console.anthropic.com)

### Setup

```bash
# 1. Clone and install
git clone <repo-url>
cd medigard-ai
npm install

# 2. Configure environment
cp .env.example server/.env
# Edit server/.env with your keys

# 3. Generate VAPID keys for push notifications (optional)
npx web-push generate-vapid-keys

# 4. Start development
npm run dev
```

Client runs at `http://localhost:5173`, server at `http://localhost:3001`.

## Environment Variables

| Variable | Description | Required |
|----------|-------------|----------|
| `ANTHROPIC_API_KEY` | Claude API key | Yes |
| `JWT_SECRET` | JWT signing secret (any random string) | Yes |
| `DATABASE_PATH` | SQLite file path | No (default: `./data/medigard.db`) |
| `PORT` | Server port | No (default: 3001) |
| `VAPID_PUBLIC_KEY` | Web push public key | No |
| `VAPID_PRIVATE_KEY` | Web push private key | No |

Generate JWT secret: `openssl rand -hex 32`

## API Summary

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register` | Create account with PIN |
| POST | `/api/auth/login` | Login with name + PIN |
| GET | `/api/medications` | List medications |
| POST | `/api/medications` | Add medication + schedule |
| GET | `/api/schedule/today` | Today's dose schedule |
| POST | `/api/schedule/dose/:id/take` | Mark dose taken |
| POST | `/api/interactions/check` | Check drug interactions |
| POST | `/api/prescriptions/scan` | OCR + parse prescription |
| GET | `/api/analytics/adherence` | Adherence statistics |

## Safety Notes

- This app is for **personal medication tracking only** — not a substitute for medical advice
- Drug interaction analysis is AI-generated — always consult your pharmacist
- Emergency info screen shows medication list to first responders
