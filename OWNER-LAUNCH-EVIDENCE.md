# VE LORA owner launch-evidence register

Use this private checklist for the five non-payment launch gates. Do **not** add a date to Render merely to turn the readiness screen green. Record it only after the listed evidence exists and is retained safely.

## 2. Legal and policy approval

**Pages ready for review:** `terms.html`, `privacy.html`, `refunds.html`, `disclaimer.html`, and `community-guidelines.html`.

Before approval, provide the reviewer with the final registered business identity, country/jurisdiction, minimum-age rule, official support channel, refund window, refund exceptions, dispute process, moderation response target, and any countries you will exclude.

**Evidence to retain:** dated written approval or advice from a qualified Kenyan legal professional, the approved page copies, and the final business/contact details used on the site.

**Only then set:** `LEGAL_APPROVED_AT` to the approval time in ISO-8601 format.

## 3. Backup and restore verification

Follow [`BACKUP-RESTORE-DRILL.md`](BACKUP-RESTORE-DRILL.md) exactly. Restore only to an isolated non-production project; never run a drill over the live database.

**Evidence to retain:** backup/recovery-point identifier, start/end times, anonymised record-count comparison, sign-in/progress/certificate/message verification results, and the final pass/fail decision.

**Only then set:** `BACKUP_RESTORE_VERIFIED_AT`.

## 4. Physical-device matrix

Test the public landing, registration, email verification, login/2FA, dashboard, a lesson, Market Overview, Simulator, Wallet, Settings, and Message view.

| Required surface | Minimum evidence |
| --- | --- |
| Android phone | Current Chrome, normal and slow network |
| iPhone | Current Safari, normal and slow network |
| Laptop/desktop | Current Chrome or Edge at normal zoom |
| Small viewport | 390px-wide layout: no horizontal overflow, keyboard does not cover the message composer |
| Messages | Directory scrolls, history scrolls independently, send/retry keeps each conversation intact |

For every issue, log device/browser/version, exact route, expected behaviour, actual behaviour, screenshot without private information, and its retest result.

**Only then set:** `DEVICE_MATRIX_VERIFIED_AT`.

## 5. Independent security review

Give the reviewer the deployed URL, this repository revision, the release notes, the account/security test results, and a non-production test account. Never send passwords, secrets, API keys, payment credentials, private database exports, or production administrator codes.

Review scope should include authentication/session handling, account recovery, learner and admin authorisation, email 2FA, payment-webhook verification, privacy boundaries, Community abuse controls, rate limiting, headers/CSP, dependency review, and the public API surface.

**Evidence to retain:** reviewer identity, scope, date, findings, severity, fixes/retest results, and explicit residual-risk sign-off.

**Only then set:** `SECURITY_REVIEW_APPROVED_AT`.

## 6. Independent accessibility review

Ask the reviewer to test keyboard-only navigation, focus visibility/order, screen-reader labels and announcements, contrast, zoom/reflow, mobile touch targets, forms and errors, modal focus, message composer behaviour with the software keyboard, and the legal pages.

The automated checks in this repository are a baseline only; they do not replace a real accessibility review with people and assistive technology.

**Evidence to retain:** reviewer identity, devices/assistive technologies used, WCAG issues found, remediation/retest notes, and final sign-off.

**Only then set:** `ACCESSIBILITY_REVIEW_APPROVED_AT`.

## Founder rule

The `/api/launch-readiness` result is the public source of truth. Keep it red for a gate until the matching evidence above is genuinely complete.
