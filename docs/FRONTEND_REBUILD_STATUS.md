# MediCare frontend rebuild

## Source of truth

The uploaded MediCare all-in-one HTML preview is the visual and information-architecture reference for this rebuild. It contains 433 screen definitions and a 460-entry feature register. It is a design prototype, not deployable Next.js application code. Its sample data, preview controls, and prototype-only interactions must not be connected to production users or patient records.

## Delivery approach

- Keep the existing Next.js 15, React 19, TypeScript, Tailwind, PostgreSQL/Neon and Vercel architecture.
- Keep the current API, database, session model, appointment booking logic, audit trail and role checks unless a separately reviewed backend change is required.
- Rebuild the interface as accessible, responsive React components and real Next.js routes.
- A screen is active only when its route, API, authorization policy, persistence and failure states are implemented and verified.
- Proposed and Future items remain roadmap-only. Do not expose fake forms, sample records, or controls that imply an unavailable operation.
- Do not add clinical records, prescriptions, laboratory, pharmacy, billing, inventory, nurse permissions or multi-clinic tenancy as frontend-only features.

## Existing production-backed areas to map first

| Area | Existing route/API evidence | Initial implementation status |
| --- | --- | --- |
| Public website and department/doctor directory | `/`, `/api/departments`, `/api/doctors` | Existing; redesign without changing data contracts |
| Authentication and patient registration | `/login`, `/register`, `/api/auth/*` | Existing; preserve sessions and validation |
| Patient appointment booking and history | `/book`, `/appointments`, `/api/appointments`, `/api/availability` | Existing; preserve booking invariants and privacy |
| Staff appointment operations | `/admin/appointments`, `/api/admin/appointments` | Existing; enforce role and doctor assignment scope |
| Clinic directory and staff management | `/admin/doctors`, `/admin/departments`, `/admin/staff` | Existing; preserve admin-only mutations |
| Reports, audit and system health | `/admin/reports`, `/admin/audit`, `/admin/system-health` | Existing routes; verify data and access before surfacing new metrics |
| Platform governance | `/super-admin`, `/super-admin/administrators`, `/api/super-admin/*` | Existing; aggregate-only platform view, separate from clinic administration |
| Notifications | `/notifications`, `/api/notifications` | Existing; retain privacy-safe notification content |

## Role boundaries

- Patient: own account, own appointments, patient-visible appointment notes and notifications only.
- Doctor: assigned appointments and the minimum patient information needed for those appointments.
- Receptionist: appointment and patient administration within the existing single-clinic model; no platform governance.
- Admin: clinic-wide operations, staff/directory administration, audit and clinic reporting.
- Super Admin: platform-level administration and aggregate operational metrics only. No patient chart or clinical record access.

The current database is a single-clinic model. Multi-clinic tenancy requires an explicit architecture decision, a reviewed migration, and clinic-scoped authorization on every affected query before it can be enabled.

## Design-system implementation sequence

1. Shared typography, color, spacing, motion, focus and responsive tokens.
2. Public site shell, authentication and patient portal.
3. Staff shell and role-filtered navigation.
4. Super Admin shell and platform-only navigation.
5. Reusable form, table, status, dialog, toast, empty-state, loading and error components.
6. Route-by-route conversion of the Existing register items.
7. Accessibility and device QA, then a screen-to-feature acceptance review.

## Quality gates

- No frontend-only authorization. Every protected API must authorize the current session and role server-side.
- No patient-identifying or medical detail in public pages, analytics, notification previews, or platform-wide aggregate screens.
- Loading, empty, error, success and forbidden states are required for every data-backed view.
- Forms require labels, inline validation, safe error messages and pending states.
- Keyboard navigation, visible focus, reduced motion, readable contrast, 200% zoom and mobile layouts must be checked.
- Production deployment is a separate release decision after CI, functional, security and database compatibility checks pass.

## Known unrelated operational blocker

The encrypted database-backup workflow currently fails during configuration validation because the GitHub Actions secret `DATABASE_URL` is missing. The dump and upload steps are skipped. This must be repaired and a successful backup plus restore verification recorded before treating the backup control as production-ready.
