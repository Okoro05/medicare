# MediCare administration and operating guide

## Product scope

MediCare is a patient appointment coordination platform. The active application is Next.js App Router, React 19, TypeScript, Tailwind CSS and PostgreSQL on Neon, deployed through Vercel. The retired PHP/MySQL prototype is not used by the Next.js application.

It is not an electronic medical record. Do not store diagnoses, prescriptions, laboratory results or detailed medical histories in appointment reasons or memos.

## Roles and access

| Role | Main access | Restrictions |
|---|---|---|
| Patient | Register, request appointments, view own appointments, cancel or reschedule eligible future appointments, read patient-visible memos and notifications | Cannot see another patient's records or staff-only memos |
| Doctor | View appointments assigned to that doctor, review memos, add staff-only or patient-visible memos, manage own account security | Cannot manage clinic staff, departments or another doctor's appointments |
| Receptionist | Review appointment queue, patient directory, update permitted appointment states, record memos | Cannot manage doctors, staff accounts, departments, reports or administrator settings |
| Administrator | Full clinic operations, doctors, departments, receptionist accounts, reports, appointment queue, memos and audit history | No public registration; first account is created through the one-time bootstrap process |

Every protected API checks the server-side session and role. Navigation visibility is not the authorization boundary.

## Patient journey

1. Patient creates an account and accepts the currently published privacy notice.
2. The application records the privacy notice version and consent timestamp with the patient account.
3. Patient selects a department and active specialist.
4. Patient chooses an available future date and slot in Africa/Lagos.
5. Patient enters a short appointment reason and optional note, then reviews the request.
6. PostgreSQL validates the doctor, schedule and active-slot uniqueness before the booking is committed.
7. The appointment is created as pending; in-app notifications are created for the patient, clinic staff and assigned doctor.
8. The patient can review the booking reference and appointment status from the patient portal.

## Staff appointment lifecycle

The normal lifecycle is pending → confirmed → checked_in → completed.

A pending appointment may also be cancelled. A confirmed appointment may be cancelled or marked no-show. A checked-in appointment may be completed or marked no-show. Terminal states cannot be reopened through the normal status endpoint.

Appointment status changes use a row lock and a transaction so the state change, patient notification and audit event commit together.

## Appointment memos

- staff_only: visible to authorized staff working on that appointment, never returned by the patient appointment endpoint.
- patient_visible: shown to the patient in their appointment history and creates an in-app notification.
- Memo content is validated and bounded to 5,000 characters.
- Memo creation, patient notification and audit event are committed together.
- Memos are operational appointment notes, not a clinical chart.

## Administrator navigation

- Overview: clinic KPIs, recent appointments and activity trend.
- Appointments: search/filter queue, update lifecycle state, review and add memos.
- Patients: patient directory and appointment summary.
- Reports: date-filtered appointment volume, status outcomes, department demand, doctor workload and new patient registrations; CSV export is aggregated and excludes patient notes.
- Doctors: specialist directory, account creation and weekly availability.
- Departments: clinic service directory.
- Receptionists: create and deactivate receptionist accounts.
- Audit trail: review administrative and appointment activity.
- Notifications and account security: staff alerts and session/password maintenance.

## First administrator and launch checklist

The first administrator is provisioned using the one-time setup link configured by the project owner. The setup endpoint closes after the first administrator exists. Do not place the bootstrap token in source control, a public document, or a support message.

Before accepting real patient bookings:
1. Complete the clinic's privacy contact, retention period, data correction and deletion process, and approved privacy notice.
2. Provision the first administrator and verify the account security page.
3. Add real departments, doctors and working availability. The initial seed creates departments only.
4. Test a patient registration, appointment request, staff confirmation, check-in, completion and patient-visible memo.
5. Verify in-app notifications and the appointment reminder schedule.
6. Configure a verified email/SMS provider only if external delivery is required; the current app does not claim email/SMS delivery.
7. Confirm the clinic's hosting, access, incident response and applicable health-data obligations before real clinical use.

## Operations

- Database migrations are ordered SQL files in db/migrations and run through npm run db:migrate.
- npm run db:verify checks the schema and key constraints.
- npm run db:test-booking exercises booking and notification transaction behavior.
- GitHub Actions runs PostgreSQL-backed migration, booking, dependency-audit, TypeScript and Next.js build checks on main.
- Vercel Cron invokes /api/cron/appointment-reminders daily at 07:00 UTC. The handler uses CRON_SECRET and idempotency keys to avoid duplicate reminders.
- Use a Neon branch for migration/recovery drills. Never use the production branch for destructive experiments.


## Platform Super Admin and clinic Admin separation

The `super_admin` role is a platform governance role. It is intentionally separate from the clinic `admin` role.

### Super Admin
- Access the dedicated `/super-admin` console.
- View platform-wide user, appointment, doctor, department, rate-limit and recent audit summaries.
- Create clinic Admin accounts.
- Activate or deactivate clinic Admin accounts.
- Provision the first Super Admin only through the operator-run CLI script `npm run provision:super-admin`; never through public registration.

### Clinic Admin
- Access the `/admin` clinic operations workspace.
- Manage doctors, departments, appointments, patient records, receptionist accounts, operational reports and clinic-level audit/health screens.
- Cannot create or manage Super Admin accounts or access platform governance endpoints.

### Provisioning
Run the protected manual GitHub Actions workflow `.github/workflows/provision-super-admin.yml` after configuring the `production` environment with required reviewers and these environment secrets: `DATABASE_URL`, `SUPER_ADMIN_NAME`, `SUPER_ADMIN_EMAIL`, and a unique `SUPER_ADMIN_PASSWORD` of at least 20 characters. The workflow applies pending migrations, then runs the CLI provisioning script. It never logs the password. Alternatively, run the CLI command from a trusted operator environment. The script refuses to elevate an existing email account. Do not place credentials in source control or chat.

The first Super Admin account has not been created by this code change. Provision it only after the production migration is applied and the operator has selected the account owner.
