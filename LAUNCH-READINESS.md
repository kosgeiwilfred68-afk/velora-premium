# VE LORA launch readiness

Last reviewed: 1 August 2026

## Verified in the local build

- Registration, duplicate-email protection, login, remembered email, and authenticated profile retrieval.
- Strong password hashing for new credentials and automatic upgrade of legacy password hashes after login.
- Keyed session signing, malformed-token rejection, suspended-account enforcement, and authentication rate limiting.
- Learning completion rewards, saved progress, XP, coins, groups, group messages, notifications, and administrator metrics.
- Role-protected Admin Control Center and administrator audit records.
- Live CoinGecko figures for BTC, ETH, SOL, and BNB with an honest unavailable state.
- Dashboard and Admin pages served successfully.
- Forty active JavaScript and backend modules pass syntax validation.
- No confirmed missing local assets across the six active HTML entry pages.
- Fixed illustrative dashboard portfolio and invented leaderboard content are replaced with learner-owned progress data.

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
9. Complete independent accessibility, mobile-device, load, browser-compatibility, and security testing.
10. Moderate Community content with published rules, reporting response targets, appeals, blocking, and administrator procedures.

## VE LORA trust rule

Never display fabricated prices, users, reviews, earnings, rankings, transactions, certificates, partnerships, or live activity as real. Simulations must be labelled clearly, use no real funds, and teach judgement rather than promise financial outcomes.
