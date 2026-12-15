# MediCare database backup and recovery runbook

## Data covered
- PostgreSQL patient accounts, appointment records, memos, staff records, audit logs, consent records and rate-limit counters.
- The database backup does not include deployment configuration or external email-provider settings.

## Required production policy
1. Confirm the Neon project has point-in-time recovery/backup retention enabled for its current plan.
2. Create a daily encrypted logical backup using pg_dump in custom format.
3. Copy the backup to a separate private object-storage bucket. Do not store the only backup in the same Neon project or the Vercel filesystem.
4. Retain at least 30 daily backups and 12 monthly recovery points, subject to the clinic's approved retention policy.
5. Restrict backup access to named operators and never place database URLs or credentials in the repository.

## Restore drill
1. Create a separate Neon restore branch or isolated database.
2. Restore the chosen backup there using pg_restore.
3. Apply any migrations that were introduced after the backup only after reviewing compatibility.
4. Verify patient, appointment, memo, staff, audit and consent relationships.
5. Run the CI database checks and booking concurrency test against the restored database.
6. Record the restore duration and any missing data. Never test restore by overwriting production.

## Initial recovery targets
Suggested MVP targets are an RPO of 24 hours and an RTO of 4 hours. These are planning targets only; they are not achieved until backups are configured and a restore drill passes.

## Scheduled offsite backup workflow

The repository includes `.github/workflows/encrypted-database-backup.yml`, scheduled daily at 01:30 UTC and manually triggerable. It requires these repository Actions secrets to be configured before it can run successfully:

- `DATABASE_URL` (production read-only or backup-scoped role where supported)
- `BACKUP_S3_BUCKET` (private bucket dedicated to this project)
- `BACKUP_ENCRYPTION_PASSPHRASE` (minimum 32 characters, stored separately from the bucket)
- `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_REGION` (least-privilege upload-only identity)

The workflow encrypts the custom-format dump with AES-256-CBC/PBKDF2 before upload, uploads a checksum, and verifies object metadata. Configure S3 bucket versioning and a lifecycle policy for 30 daily plus 12 monthly recovery points. The workflow cannot run successfully until the secrets and bucket policy exist. A successful upload is not a restore drill.

## Current configuration status
This document is a runbook, not proof that scheduled offsite backups are active. Confirm Neon retention, configure offsite backup storage and complete a restore drill before accepting real patient data.
