# MediCare Patient Appointment Platform

MediCare's active application has been migrated from the original PHP/MySQL prototype to a TypeScript, React, Next.js, Tailwind CSS and PostgreSQL application. The retired PHP prototype is archived under legacy/php-prototype and is not part of the deployed application.

## Active architecture

- Next.js App Router + React + TypeScript
- Tailwind CSS with an accessible responsive component system
- PostgreSQL on Neon
- Server-side route handlers, database-backed sessions and role checks
- Vercel deployment
- Patient booking and appointment self-service
- Separate patient and staff workspaces
- Administrator and receptionist role boundaries
- Appointment queue, lifecycle controls and patient-visible/staff-only memos
- Doctor and department management, receptionist account management, operational reports and audit history
- Versioned patient privacy consent

The archived PHP/MySQL prototype is retained only for historical reference. The active Vercel project builds the Next.js application; PostgreSQL migrations live under db/migrations.

## Local setup

1. Install Node.js 20 or newer.
2. Copy `.env.example` to `.env.local` and set `DATABASE_URL`.
3. Run `npm install`.
4. Run `npm run db:migrate`.
5. Provision the first administrator securely using `ADMIN_NAME`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD`, then run `npm run admin:provision`.
6. Run `npm run dev`.

Never commit real credentials. Patient accounts can register publicly. Staff and administrator accounts cannot self-register.

## Production setup

Set `DATABASE_URL` as an encrypted Vercel environment variable. Apply the versioned SQL migration before directing users to the app. Provision the first administrator through the one-time script using secure deployment secrets. See `docs/PRODUCTION_SETUP.md`.

## Appointment lifecycle

`pending → confirmed → checked_in → completed`; staff can also mark an appointment `cancelled` or `no_show`. Patients can cancel eligible bookings. A database uniqueness constraint prevents two active bookings for the same doctor/date/time.

## Privacy

Patient registration records the accepted privacy notice version and consent timestamp. Appointment notes and internal memos are restricted to the patient concerned and authorized clinical/administrative staff. Do not use this MVP as an electronic medical record or store detailed clinical histories until a dedicated clinical-data access model, retention policy, consent flow, and compliance review are approved.
