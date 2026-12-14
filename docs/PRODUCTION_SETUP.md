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
4. Open the one-time `/admin/setup` link supplied by the project owner, enter the clinic administrator's name, email and a unique password of at least 16 characters. The endpoint is protected by a high-entropy token, expires on 2027-01-13, and permanently closes after the first administrator is created. The token is carried in the URL fragment and is not sent in the page request.
5. The administrator is signed in automatically after successful setup. Verify the dashboard and account security page. The `npm run admin:provision` script remains available as a controlled operator fallback.
6. Add real department and doctor details before announcing booking availability. The initial migration seeds departments only; it intentionally does not publish fictional doctor profiles.
7. Configure a verified email provider before sending email or SMS confirmations. The current release provides in-app notifications and does not claim external email delivery.

## Privacy and scope

The system stores patient account/contact details, appointment reasons, scheduling information and staff memos. Staff-only memos are not exposed to patients. Patient-visible memos are explicitly marked. This is an appointment coordination MVP, not a full electronic medical record. Do not enter detailed clinical histories, diagnoses, prescriptions or test results. Before using it for real clinical records, complete a formal privacy/legal review, data-retention policy, consent and access review, incident response plan, and appropriate provider compliance assessment.

## Recovery

Keep Neon point-in-time history enabled and configure scheduled logical backups with encrypted off-provider retention. Test restoration into an isolated branch before relying on a backup. Do not restore over the production branch during a drill.