# VE LORA — Owner Goals 2 to 6

This checklist turns the remaining owner/provider work into clear decisions. It does not replace the existing launch-readiness rules, and no checkbox should be treated as complete without real evidence.

## Goal 2 — Activate one production payment route

**Choose one route to activate first:**

- **M-Pesa** for Kenyan payments: requires an approved business till/paybill or production Daraja credentials.
- **Stripe** for international cards: requires a verified Stripe account and live one-time Price IDs.

**Your approval needed:** approve the final live one-time prices and authorize use of the selected provider's production credentials in Render environment variables. Do not share keys in chat, screenshots or source files.

**Code status:** the protected checkout and webhook handling already exist. Checkout stays safely unavailable until valid credentials are configured.

## Goal 3 — Prove the payment flow end to end

**Owner action:** make controlled low-value real payments after Goal 2 is configured.

Test each selected route for:

- successful payment and membership activation;
- cancelled/failed payment with no membership activation;
- duplicate/replayed provider callback;
- receipt and payment status shown in Admin;
- learner receiving access even if they close the success page.

**Your approval needed:** approval to perform each low-value production test and retain the non-sensitive evidence. Only after every selected route passes should `PAYMENT_E2E_VERIFIED_AT` be set in Render.

## Goal 4 — Obtain legal and policy approval

**Owner action:** have a qualified Kenyan legal professional review the final Terms, Privacy, Refund, Disclaimer and Community Guidelines pages.

Provide the reviewer with the final business identity, jurisdiction, minimum-age policy, support contact, refund rules, payment dispute process and moderation response target.

**Your approval needed:** authorize the final text only after legal advice. Then record the approval date as `LEGAL_APPROVED_AT`. Do not set it early just to make the dashboard green.

## Goal 5 — Make the operating policies final

These choices belong to you as the owner:

1. Business identity and jurisdiction.
2. Minimum learner age and country availability.
3. Refund window, exclusions and escalation/dispute process.
4. Official support email and response target.
5. Community moderation and report-response target.
6. Final one-time membership pricing and promotion dates.

**Your approval needed:** approve each decision in writing after legal review. The public pages must then be updated to match exactly.

## Goal 6 — Perform a backup and restore drill

**Owner action:** enable the chosen Supabase backup/recovery option, restore a backup into a separate non-production environment, and follow `BACKUP-RESTORE-DRILL.md`.

**Never:** restore over the live VE LORA database for a test, enable live checkout in the restored environment, or expose customer data in screenshots.

**Your approval needed:** authorization to create the isolated recovery environment and run the drill. Record the recovery-point ID, start/end times, safe record-count comparison and pass/fail result. Only then set `BACKUP_RESTORE_VERIFIED_AT`.

## What I can do after each approval

- Review the non-secret configuration status.
- Verify the server's readiness response.
- Run safe regression tests and publish code changes.
- Update the evidence register with the completion time you provide.

I cannot truthfully complete provider activation, payment tests, legal approval, policy decisions or a real backup restore without your accounts, real-world actions and explicit sign-off.
