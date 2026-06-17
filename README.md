# LUMIVON Appointment Bot

Production-ready Telegram appointment automation built with Next.js 15 App Router, TypeScript, TailwindCSS, Telegram Bot API, Google Calendar API, Vercel Serverless Functions, and Vercel Cron Jobs.

## Features

- Reads appointment messages from `TERMINE - LUMIVON` through a Telegram webhook.
- Parses only messages starting with `Termin:`.
- Supports tolerant labels such as `Tel`, `Telefon`, `Nummer`, `Email`, and `E-Mail`.
- Requires `Name`, `Wann`, and `Agent` before creating a calendar entry.
- Stores appointments in Postgres for production or JSON storage for local development.
- Creates Google Calendar events automatically.
- Sends reminders to `ERINNERUNGEN TERMINE - LUMIVON` through Vercel Cron every 5 minutes.
- Provides a German dark-mode dashboard at `/dashboard`.

## Local Setup

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open `http://localhost:3000/dashboard`.

Without `DATABASE_URL`, the app uses local JSON storage in `.data/appointments.json`. For production on Vercel, configure a free Postgres-compatible database and set `DATABASE_URL`.

## Environment Variables

```env
DATABASE_URL=
STORAGE_DRIVER=postgres

TELEGRAM_BOT_TOKEN=
TELEGRAM_SOURCE_GROUP_ID=
TELEGRAM_REMINDER_GROUP_ID=
TELEGRAM_WEBHOOK_SECRET=

GOOGLE_CLIENT_EMAIL=
GOOGLE_PRIVATE_KEY=
GOOGLE_CALENDAR_ID=

CRON_SECRET=
```

`TELEGRAM_WEBHOOK_SECRET` is checked against Telegram's `X-Telegram-Bot-Api-Secret-Token` header. `CRON_SECRET` is checked via `Authorization: Bearer <CRON_SECRET>`, `x-cron-secret`, or `?secret=`.

## Telegram Webhook

After deployment, register the webhook:

```bash
curl "https://api.telegram.org/bot$TELEGRAM_BOT_TOKEN/setWebhook" \
  -H "content-type: application/json" \
  -d '{
    "url": "https://YOUR_DOMAIN.vercel.app/api/webhook/telegram",
    "secret_token": "YOUR_TELEGRAM_WEBHOOK_SECRET"
  }'
```

To get group IDs, temporarily log Telegram updates or call `getUpdates` before using the webhook. Supergroup IDs are usually negative numbers.

## Google Calendar

1. Create a Google Cloud project.
2. Enable Google Calendar API.
3. Create a service account.
4. Generate a JSON key.
5. Share the target calendar with the service account email.
6. Set `GOOGLE_CLIENT_EMAIL`, `GOOGLE_PRIVATE_KEY`, and `GOOGLE_CALENDAR_ID`.

When adding `GOOGLE_PRIVATE_KEY` to Vercel, keep newline escapes as `\\n`.

## Message Format

```text
Termin:

Name: Max Mustermann
Tel: 015794239847
Wann: 17.06.2026 15:30 Uhr
Email: mail@mail.com
Kommentar: Kunde hat X Summe verloren
Agent: David Bauer
```

Reminder message:

```text
🔔 TERMIN IN 30 MINUTEN

Name: Max Mustermann

Agent: David Bauer

Telefon: 015794239847

Zeit: 15:30 Uhr

Kommentar:
Kunde hat X Summe verloren
```

## API Routes

- `POST /api/webhook/telegram`
- `GET /api/cron/reminders`
- `GET /api/appointments`
- `POST /api/appointments`
- `GET /api/appointments/[id]`
- `PUT /api/appointments/[id]`
- `DELETE /api/appointments/[id]`

## Vercel Cron

`vercel.json` runs `/api/cron/reminders` every 5 minutes:

```json
{
  "crons": [
    {
      "path": "/api/cron/reminders",
      "schedule": "*/5 * * * *"
    }
  ]
}
```

Vercel Cron will call the route automatically after deployment. Set `CRON_SECRET` in Vercel so the route can validate the request.
