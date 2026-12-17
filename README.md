# SIPSS-EPSS Kota Pangkal Pinang

Sistem Informasi Monitoring, Evaluasi & Reminder PSS-EPSS Kota Pangkal Pinang.

## Local Setup

1. Copy `.env.example` to `.env` and set `DATABASE_URL` to the TiDB Cloud MySQL connection string, including the TLS parameters supplied by TiDB.
2. Install dependencies with `npm install`.
3. Generate the Prisma client with `npm run db:generate`.
4. Apply the schema with `npx prisma migrate dev --name init`.
5. Load demo data with `npm run db:seed`.
6. Start the app with `npm run dev`.

The Google service account must have access to the configured Drive root folder. Store the private key only in environment variables or a managed secret store. Configure `WHATSAPP_API_URL` and `WHATSAPP_API_TOKEN` for a Fonnte- or Wablas-compatible gateway. Cron requests must send `Authorization: Bearer <CRON_SECRET>`.

## WhatsApp Devices

The seed creates six placeholder devices in the `WhatsappDevice` table: one `Admin Utama BPS (Fallback)` device and five domain devices. Replace each placeholder `apiToken` and `nomorWa` through the protected `/bps/devices` administration surface before enabling reminders. Tokens are stored server-side, displayed masked in the interface, and never sent to the browser. Each domain and schedule can reference a device. When the assigned device is inactive or the gateway request fails, the active fallback device is attempted automatically. Every attempt is recorded in `NotificationLog` with the device section, sender number, recipient number, status, message, and raw gateway response.

## Demo Accounts

All seeded demo accounts use the password `SIPSS-Demo-2027!`:

| Role | Email |
| --- | --- |
| BPS | `bps.admin@example.go.id` |
| Diskominfo | `diskominfo.admin@example.go.id` |
| Bapperida | `bapperida.admin@example.go.id` |
| Lokus Prioritas | `lokus.admin@example.go.id` |

These credentials are for local development only and must be replaced or removed before deployment.
