# VE LORA incident-response runbook

Last reviewed: 18 August 2026

## Purpose

Use this runbook when VE LORA is unavailable, accounts or payments behave unexpectedly, private data may be exposed, Community abuse is escalating, or market data is misleading. Protect learners first; do not conceal uncertainty or fabricate normal operation.

## Severity

- **SEV-1:** suspected account/data compromise, incorrect paid-access activation, widespread outage, or unsafe payment behavior.
- **SEV-2:** major feature unavailable for many learners, delayed transactional email, Community moderation failure, or persistent bad market data.
- **SEV-3:** isolated defect with a safe workaround and no security, privacy, or payment impact.

## First 15 minutes

1. Record the discovery time, reporter, affected feature, symptoms, and request IDs.
2. Check Render service health/logs, `/api/health`, `/api/launch-readiness`, Supabase availability, and the relevant provider dashboard.
3. Preserve logs and evidence. Never paste passwords, API keys, card details, M-Pesa PINs, private keys, or recovery phrases into an incident note.
4. Contain the risk:
   - disable checkout if provider confirmation or entitlement activation is uncertain;
   - revoke affected sessions if account access is suspect;
   - hide live charts if the provider is unavailable or returning invalid data;
   - restrict affected Community content or accounts when learner safety is at risk.
5. For SEV-1, stop launch promotion and notify the owner immediately.

## Communication

- Use the configured `SUPPORT_EMAIL` as the official learner contact.
- State what is affected, what learners should avoid, and when the next update will be issued.
- Do not estimate restoration times without evidence.
- Do not claim that funds, data, accounts, or messages are safe until verified.

## Recovery checks

- Authentication: verified login, logout, password reset, session revocation, and Admin MFA.
- Payments: failed events grant no access; verified callbacks grant the correct tier exactly once; receipts and amounts match the provider.
- Learning: progress, streaks, membership gates, and certificates remain attached to the correct learner.
- Community: posts, groups, messages, blocks, reports, media permissions, and announcements behave correctly.
- Market data: timestamps are current and unavailable states appear instead of invented or stale figures.
- Mobile: login, dashboard, Community Messages composer, checkout, and support contact work on a physical phone.

## Closure and follow-up

Document the timeline, impact, root cause, containment, recovery evidence, and owner. Create corrective actions with dates. Rotate any exposed secret, revoke affected sessions, notify providers or authorities when legally required, and update this runbook after the review.

