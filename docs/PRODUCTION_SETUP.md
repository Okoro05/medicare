# MediCare production setup

## Infrastructure

- Vercel project: `medicare`
- GitHub repository: `Okoro05/medicare`, branch `main`
- Neon project: `medicare-platform-production`
- PostgreSQL database: `medicare`

## First deployment

1. Add the Neon pooled connection URI as encrypted Vercel environment variable `DATABASE_URL` for Production, Preview and Development.
2. Add a long, random `CRON_SECRET` as an encrypted Vercel environment variable. Vercel Cron uses it to authorize the daily appointment reminder route.
3. Run `npm run db:migrate` from a trusted environment with the same database URI. Migrations are versioned and applied in filename order.
4. Provision the first administrator with `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` (minimum 16 characters) and run `npm run admin:provision`. Never expose these values in the browser or source control.
5. Verify the first administrator can sign in at `/login` and access `/admin`.
6. Add real department and doctor details before announcing booking availability. The initial migration seeds departments only; it intentionally does not publish fictional doctor profiles.
7. Configure a verified email provider before sending email or SMS confirmations. The current release provides in-app notifications and does not claim external email delivery.

## Privacy and scope

The system stores patient account/contact details, appointment reasons, scheduling information and staff memos. Staff-only memos are not exposed to patients. Patient-visible memos are explicitly marked. This is an appointment coordination MVP, not a full electronic medical record. Do not enter detailed clinical histories, diagnoses, prescriptions or test results. Before using it for real clinical records, complete a formal privacy/legal review, data-retention policy, consent and access review, incident response plan, and appropriate provider compliance assessment.

## Recovery

Keep Neon point-in-time history enabled and configure scheduled logical backups with encrypted off-provider retention. Test restoration into an isolated branch before relying on a backup. Do not restore over the production branch during a drill.