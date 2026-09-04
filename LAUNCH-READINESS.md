# VE LORA public launch readiness

Last reviewed: 2 September 2026

## Current decision

The application code is suitable for continued real-user testing, but paid public launch remains closed until every item in **Owner and provider actions** is confirmed. The live server exposes the same result at `/api/launch-readiness`, and the Founder Control Center displays it under System Health.

## Completed in the launch build

- HTTPS production hosting with security headers and an honest health endpoint.
- Registration with duplicate-email protection and mandatory one-time email verification for new accounts.
- Secure password reset, password change, session revocation and optional student email two-step verification.
- Password-confirmed self-service learner-account deletion, with associated VE LORA learning and Community records removed and the deleted session invalidated.
- Administrator access protected by role checks plus a 2FA-verified Admin session.
- Explorer, VIP Premium and VIP Pro lesson-progress permissions enforced by the server.
- Server-recorded progress, streak activity, educational XP/VLC rewards and completion-based certificates.
- Account-linked profile, plan, progress, safe preferences and paper-simulator state that can be restored consistently across signed-in devices; private simulator state is excluded from public Community profiles.
- Each paper buy or sell is now recorded as one server-owned transaction before the browser updates. The receipt retains cash before/after, simulated fee, holding before/after and a transaction ID, so a stale browser or another device cannot replace a completed sell with an older balance.
- Consolidated Coins Academy certificate plus Explorer, Premium, Pro and Curriculum Master certificates.
- Payment webhook validation, receipt/idempotency checks and server-owned entitlement activation.
- Authenticated Community posts, groups, direct messages, media, reports, blocking, moderation and expiring announcements.
- Live-reference market prices and candles with caching and honest unavailable states; no invented live figures.
- Simulated trading clearly separated from real-money execution.
- A serialized state-mutation path so simultaneous activity on the current single server cannot overwrite a newer request.
- Per-request tracing plus private recent-error summaries in the Admin health view.
- Accessible mobile navigation on landing, login and registration, including focus handling, Escape support and readable control names.
- Mobile Community messages use an independently scrollable history, phone-readable composer, visual-viewport keyboard inset, safe-area padding, a single working navigation control and polling that preserves active drafts and scroll position. The conversation directory is latest-first (with pinned conversations first), and an open thread enters at its newest message.
- Community Home restores an account-scoped compact view first, then synchronizes quietly. First-time Home requests are limited to 12 posts and six comments per post; deeper Explore, profile, group, saved, and announcement views request their fuller data only when the learner opens them. Large inline avatars are not included in the initial Community payload.
- Community receives and preserves the server-recorded learning streak, so a partial Community profile cannot overwrite a verified streak with zero.
- The dashboard now delivers its current style and script stack in three cached bundles rather than loading more than one hundred separate dashboard assets; the Community sender has one active owner, so a stale handler cannot compete with the per-conversation send flow.
- Production Community is deliberately held in capacity-safe mode while `COMMUNITY_MODE=paused`. Its entry screen does not start social reads, message-alert polling, or database work; notification clicks wait for a real chat workspace if Community is later reopened. Reopening remains a server configuration decision, not a browser-side shortcut.
- Normal VE LORA views—including dashboard, Academy levels and lessons, Market Overview, Simulator, Community views, profiles, certificates, Wallet and Settings—start at the top. Browser refresh or Back/Forward restores the same view; Messages restores the active conversation without forcing its internal scroll back to the page top.
- Simulator background refresh stops when the learner leaves the simulator and does not redraw while an order field is being edited.
- Legacy fabricated Community presence, rankings, certificate identities, wallet balances and transaction history removed from active and fallback dashboard code.
- Automated checks for active pages, missing assets, JavaScript syntax, authentication, Admin MFA, tier gates, certificate integrity, payment verification, serialized writes and known fabricated fallback values.
- An isolated 18-scenario backend runtime suite covering authentication failures, verified login, cross-device account state, membership enforcement, idempotent progress, streaks, certificate issuance and public verification, Community safety and privacy, group permissions, independent simultaneous-message persistence, message notifications, verified payment processing, Admin MFA, session revocation and password-confirmed learner-account deletion. It uses a temporary database and never touches production accounts.
- Launch-audit invariants that fail future builds if the obsolete mobile toggle returns, message scrolling/composer safeguards disappear, polling can erase a draft, simulator refresh can hijack navigation, or private account state can leak into public profiles.
- Written production launch, incident-response, and isolated backup-restore drill procedures. Provider tests and owner sign-offs remain deliberately unconfirmed until evidence exists.

## Owner and provider actions

These cannot be completed honestly from source code alone:

Live readiness checked on 2 September 2026 confirms production runtime, HTTPS, session secret, database, transactional email configuration, support contact configuration and market data. It still reports payment configuration, payment-flow verification, legal approval, backup restore, physical-device matrix, independent security review and independent accessibility review as incomplete.

1. Confirm that `crestelierassistant@gmail.com` is monitored and receives a successful external test message; it is configured as `SUPPORT_EMAIL`.
2. Complete at least one production payment route: either all required Stripe product/webhook values or all required production Daraja values.
3. Run successful and failed end-to-end payment tests, including duplicate callbacks, cancellation, entitlement activation and the refund workflow.
4. Have a qualified Kenyan legal professional approve the Terms, Privacy, Refund, Disclaimer and Community Guidelines pages and replace every draft marker.
5. Confirm the final refund window, eligibility rules, business identity, jurisdiction, minimum age and support response target.
6. Enable the chosen Supabase backup capability and perform a documented restore test.
7. Complete physical-device tests on representative Android, iPhone, desktop and slow-network conditions.
8. Arrange an independent accessibility and security review before unrestricted traffic.

After each owner/provider requirement has actually passed and its evidence is retained, add its completion time to Render using the matching ISO-8601 environment variable from `.env.example`. These are attestations, not bypass switches: never populate one merely to make the readiness screen green.

## Architecture work required before meaningful scale

- Migrate the single Supabase state document to normalized tables and transactional updates before using multiple server instances or accepting meaningful traffic volume. The current request queue protects the present single-instance deployment only.
- Move paid lesson bodies out of the public dashboard bundle and serve them from an authenticated tier-checked endpoint if curriculum confidentiality is required.
- Replace browser `localStorage` bearer sessions with Secure, HttpOnly, SameSite cookies as part of a tested CSRF-safe authentication migration.
- Move authentication and feedback rate limits to shared infrastructure before horizontal scaling.
- Reduce the large dashboard script stack and inline code so the Content Security Policy can drop `unsafe-inline`.
- Add production error reporting and uptime alerts, then exercise the written incident-response procedure.

## Trust rule

Never display fabricated prices, users, reviews, earnings, rankings, transactions, certificates, partnerships or live activity as real. All trading is educational simulation, VLC has no cash value, and no lesson may promise financial returns.
