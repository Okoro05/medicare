# MediCare production readiness and operations

This document separates implemented controls from deployment-time configuration and verification. A feature is production-ready only after CI passes and live behavior is verified.

## Architecture
- Next.js application and API routes on Vercel.
- PostgreSQL on Neon.
- Database-backed rate limiting and transactional appointment operations.
- Docker Compose for local PostgreSQL and application development.
- Production Docker image runs as the unprivileged Node user.
- CI verifies migrations, schema, booking transactions, concurrent booking, dependency audit, type checking, Next.js build, Docker build and Compose configuration.

## Implemented safeguards
- bcrypt password hashing; random session tokens stored as SHA-256 hashes.
- HttpOnly, Secure-in-production, SameSite Strict session cookie; server-side revocation.
- Login limits by IP and account identifier; registration by IP and email; booking by patient and IP.
- Separate limits and short shared-cache headers for public doctor and department directories.
- Rate-limit identifiers are keyed with HMAC-SHA-256 before persistence. RATE_LIMIT_HASH_SECRET is preferred; DATABASE_URL is the fallback key. During release, apply migration 006 and then 007 after the HMAC-enabled code is deployed; migration 007 resets short-lived counters once, so the limits rebuild naturally.
- Expired rate-limit records and old sessions are pruned best-effort at most hourly.
- PostgreSQL unique active-slot constraint plus transactional booking and concurrency tests.
- Generic API errors, security headers, restrictive content security policy and versioned privacy consent.
- Public directory responses are cacheable; patient, staff and appointment data remain private.

## Release gates
1. Latest GitHub Actions run on main must finish successfully.
2. Apply pending migrations through the controlled migration runner, in sequence.
3. Verify application health and database readiness.
4. Verify first administrator provisioning through the one-time bootstrap flow. Never place bootstrap credentials in source control or chat.
5. Add only real, verified doctors and availability supplied by the clinic owner.
6. Test registration, login, booking, cancellation/rescheduling, receptionist, doctor, patient-visible memo, staff-only memo and report export workflows.
7. Confirm external email/SMS provider configuration before promising external notifications. In-app notifications are available; external delivery is not assumed.
8. Run load tests against staging only. Do not run stress tests against production without an agreed maintenance window and rollback plan.

## Capacity and traffic
- PostgreSQL pool defaults to three connections per Vercel runtime instance and is clamped to 1–5 using DB_POOL_MAX. Calculate total potential connections as runtime instances multiplied by pool size, leaving headroom for migrations and administration.
- The production Neon endpoint currently reports connection pooling disabled. Verify the pooled endpoint URL and test it before routing Vercel traffic through PgBouncer; do not assume pooling is active.
- Prefer the Neon pooled connection endpoint for serverless traffic where supported. Keep migrations on a direct connection where required by Neon.
- Monitor database connection saturation, query latency, Vercel function duration, 429 responses and 5xx responses during controlled load tests.
- Account-based limits complement IP limits so shared campus or office networks are not the only identity boundary.
- API responses default to private/no-store. Only public doctor and department directories opt into short shared caching.
- Do not cache patient records, staff records, appointments or other sensitive information.

## Data protection and recovery
- The production Neon project currently reports six hours of point-in-time history and no automatic snapshot schedule. This is a short recovery window, not a complete backup strategy.
- Increase recovery retention or add scheduled snapshots only after confirming plan eligibility and storage cost. No billing change has been made.
- Perform a restore drill to an isolated branch before relying on backups.
- Restrict production database roles and rotate credentials if exposed.
- Keep audit records for security-sensitive operations. Do not log raw credentials, session tokens, patient memo bodies or full request payloads.
- Define retention and deletion rules for patient records with the clinic's privacy owner before enabling automatic deletion.
- Review privacy notice and consent-version handling before each policy update.

## Monitoring and incident response
- Use Vercel function logs and Neon monitoring for request errors, execution time, active connections and slow queries.
- Preserve request IDs in error logs; never log passwords, session tokens or patient memo contents.
- Alert on sustained 5xx errors, repeated login failures, connection exhaustion and booking conflict spikes.
- During an incident, protect patient data first, disable only the affected public action if needed, preserve audit evidence, restore service and document root cause.

## Load testing
Run the read-only k6 profile against a staging host using BASE_URL. The script supports baseline and explicitly selected stress modes. It refuses known production hosts unless ALLOW_PRODUCTION_LOAD_TEST=true is deliberately supplied. Use that override only with an approved maintenance window.

## Known operational setup still required
- Production currently has no provisioned users or doctors. The first administrator and real clinic directory/availability must be established before patient booking can be used.
- Email/SMS delivery must not be represented as active until provider credentials, sender-domain verification and delivery tests are complete.
- Production migration 006 must be applied by the controlled migration process after its CI run passes.