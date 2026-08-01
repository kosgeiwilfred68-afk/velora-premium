# VE LORA launch readiness

Last reviewed: 2 August 2026

## Verified in the local build

- Registration, duplicate-email protection, login, remembered email, and authenticated profile retrieval.
- Strong password hashing for new credentials and automatic upgrade of legacy password hashes after login.
- Keyed session signing, malformed-token rejection, suspended-account enforcement, and authentication rate limiting.
- Learning completion rewards, saved progress, XP, coins, groups, group messages, notifications, and administrator metrics.
- Role-protected Admin Control Center and administrator audit records.
- Live CoinGecko figures for BTC, ETH, SOL, and BNB with an honest unavailable state.
- Dashboard and Admin pages served successfully.
- All active JavaScript and backend modules pass syntax validation.
- No confirmed missing local assets across the six active HTML entry pages.
- Public pages use locally compiled production CSS instead of a development CDN.
- Security responses include CSP, anti-framing, MIME-sniffing protection, restricted browser permissions, referrer protection, and HSTS.
- Landing, login, registration, and story pages pass a 390px phone-width overflow check without browser warnings.
- Fixed illustrative dashboard portfolio and invented leaderboard content are replaced with learner-owned progress data.
- Community feed posts, chat messages, reports, blocking, and administrator moderation are connected to the authenticated backend and recorded in the audit log.

## Required before a public launch

These items require a real domain, provider accounts, credentials, infrastructure, legal review, or external testing. They cannot be truthfully marked complete in a local folder.

1. Deploy behind HTTPS on the final domain.
2. Set a long unique `SESSION_SECRET`; never use the development fallback publicly.
3. Move account, progress, chat, payment, and audit storage from the local JSON file to managed PostgreSQL/Supabase with backups.
4. Add verified-email onboarding, secure password recovery, optional two-factor authentication, and server-managed secure cookies.
5. Configure Stripe live products, webhook secret, refund operations, receipts, billing history, and end-to-end test transactions.
6. Configure a verified Resend sender and a monitored support email address.
7. Obtain legal review for Privacy Policy, Terms, Refund Policy, cookie behavior, educational disclaimers, and applicable data-protection obligations.
8. Add production monitoring, error reporting, uptime alerts, audit retention, backup restoration tests, and incident procedures.
9. Complete independent accessibility, physical-device, load, browser-compatibility, and penetration testing.
10. Publish Community moderation response targets and appeals procedures, then staff and test the operational workflow.

## VE LORA trust rule

Never display fabricated prices, users, reviews, earnings, rankings, transactions, certificates, partnerships, or live activity as real. Simulations must be labelled clearly, use no real funds, and teach judgement rather than promise financial outcomes.
