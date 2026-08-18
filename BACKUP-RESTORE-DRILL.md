# VE LORA backup and restore drill

Last reviewed: 18 August 2026

## Status

This is the required test procedure. A production restore has **not** been marked complete. The owner must enable an appropriate Supabase backup capability and run this drill before unrestricted public launch.

## Preparation

1. Confirm the active Supabase project and its backup/point-in-time recovery capability.
2. Record the test date, operator, backup identifier, expected recovery point, and a non-production restore destination.
3. Capture counts for users, progress, purchases, certificates, posts, groups, messages, feedback, and audit records without exporting secrets.
4. Create one clearly labelled test learner, one completed test lesson, and one test Community record.

## Restore

1. Restore the selected backup into an isolated project or provider-approved recovery environment—never over the live database for a drill.
2. Point an isolated VE LORA service at the restored database.
3. Keep checkout and outbound transactional email disabled in the isolated service.
4. Verify record counts and the labelled test records.

## Functional verification

- A verified test learner can sign in and sees the correct membership.
- Progress, streak data, certificates, posts, groups, and messages belong to the correct account.
- Purchases retain provider references and status; no callback is replayed.
- Admin access still requires role authorization and MFA.
- Deleted or blocked accounts remain deleted or blocked at the selected recovery point.

## Evidence and sign-off

Record restore start/end time, recovery point achieved, missing or inconsistent records, screenshots with secrets removed, and the final pass/fail decision. Delete the isolated restored environment after evidence is retained according to the approved privacy policy.

