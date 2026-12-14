# MediCare production hardening

## Runtime
- Next.js application remains on Vercel.
- PostgreSQL remains on Neon.
- Docker provides reproducible local development and a portable production image; it does not replace the current hosting.

## Request protection
- Login is limited by source IP and a SHA-256 hash of the normalized account email.
- Registration is limited by source IP and a SHA-256 hash of the normalized email.
- Public doctor, department and availability lookups have endpoint-specific limits.
- Appointment booking retains patient-and-IP rate limiting.
- Counters are stored in PostgreSQL, shared by concurrent serverless instances.
- The daily appointment-reminder cron prunes expired rate-limit rows older than 48 hours.

## Caching
- Department and doctor directory responses use short shared-cache lifetimes.
- Availability responses use a short private cache lifetime because slots change as bookings are made.
- Patient and staff data must never enter a shared public cache.

## Runtime readiness
- GET /api/health performs a lightweight PostgreSQL connectivity check and returns 503 when the database is unavailable.
- The endpoint is suitable for an external uptime monitor. It exposes no connection strings or database metadata.

## Local Docker workflow
1. Run docker compose up --build from the repository root.
2. Open http://localhost:3000.
3. PostgreSQL is exposed on localhost port 5433 to avoid colliding with a local database.
4. Compose credentials are for local development only and must never be reused in production.

## Remaining release checks
- Confirm Neon connection pooling and serverless connection limits against expected peak traffic.
- Configure and test scheduled cleanup for expired sessions and rate-limit rows.
- Configure production alert routing and backup/restore drills.
- Run concurrency, load and recovery tests before publishing a capacity claim.
