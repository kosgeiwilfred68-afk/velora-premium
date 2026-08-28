# VE LORA production launch runbook

Last reviewed: 28 August 2026

## Release rule

Do not open paid public launch unless `https://ve-lora.onrender.com/api/launch-readiness` returns `ready: true` and every owner sign-off below is recorded. A healthy server alone is not launch approval.

## Owner sign-offs

- Official support email is configured, monitored, and tested from a different email account.
- Final Terms, Privacy Notice, Refund Policy, Risk Disclaimer, and Community Guidelines are approved by a qualified Kenyan legal professional.
- Business identity, jurisdiction, minimum age, refund window, refund eligibility, and support response target are published.
- At least one production payment provider is configured and the complete success/failure/replay/refund matrix has passed.
- Supabase backup is enabled and `BACKUP-RESTORE-DRILL.md` has a documented passing result.
- Physical Android, iPhone, desktop, keyboard-only, screen-reader, and slow-network checks are complete.
- Independent security and accessibility reviews have no unresolved launch-blocking issue.

For each completed review or test, retain its evidence and then set the corresponding `*_VERIFIED_AT` or `*_APPROVED_AT` Render value to its real ISO-8601 completion time. Never pre-fill or backdate these values.

## Final technical verification

1. Run `npm run audit:launch`.
2. Run `npm test`.
3. Confirm `/api/health` reports `ok: true` and `/api/launch-readiness` reports `ready: true`.
4. Verify registration, email verification, login, password reset, profile, progress, tier gates, Community Messages, certificates, and account deletion.
5. Verify Admin login and MFA without overwriting the learner session.
6. Confirm live market timestamps and honest unavailable states.
7. Complete controlled low-value production purchases and verify provider settlement, receipts, entitlements, duplicate callback handling, cancellation, and refund handling.

## Launch and observation

Start with a controlled invitation window. Monitor Render errors, Supabase health, payment provider events, transactional email, support messages, Community reports, and `/api/health`. Keep checkout disablement, session revocation, and learner communication procedures ready.

## Rollback triggers

Disable promotion and checkout immediately for incorrect access activation, unverified provider callbacks, suspected data exposure, repeated authentication failure, severe Community safety failure, or unavailable/incorrect production data presented as live. Follow `INCIDENT-RESPONSE.md`.
