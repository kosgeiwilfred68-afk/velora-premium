# VE LORA backend

The project now includes a dependency-free Node backend in `backend/server.mjs`. It serves the app and stores accounts, profile photos, progress, rewards, groups, and messages in `backend/data/velora.json` (created automatically on first run).

## Run locally

Use a current Node.js installation, then from this project folder run:

```powershell
npm start
```

Open `http://127.0.0.1:3000`.

Copy `.env.example` to `.env` and replace `SESSION_SECRET` before publishing. The server currently reads environment variables from the host; set them in your deployment host or shell.

## Core API

- `POST /api/auth/register` — `{ name, email, password }`
- `POST /api/auth/login` — `{ email, password }`
- `GET /api/me` — bearer token required
- `PUT /api/me` — update name, bio, or a small data-URL avatar
- `POST /api/progress/crypto-basics:0` — award a configured lesson once
- `GET /api/chats` — list group/direct chat data
- `POST /api/chats/groups` — create a private study group
- `POST /api/chats/:id/messages` — post a group message

## Production providers

The project now has environment-based production adapters:

- Supabase: PostgreSQL, Auth, Realtime, and community media storage. Apply `backend/supabase-schema.sql` in the Supabase SQL editor.
- Stripe: Premium and Pro Checkout sessions plus a signature-verified `POST /api/webhooks/stripe` endpoint.
- Resend: idempotent welcome email delivery.
- CoinGecko: live BTC, ETH, SOL, and BNB price snapshots through `GET /api/market/prices`.

Copy `.env.example` to `.env`, add credentials, restart the server, and check `GET /api/providers`. It reports only integrations that have all required configuration. Never place service-role, Stripe, Resend, or CoinGecko secrets in frontend files.

The dependency-free JSON datastore remains the local fallback. For public deployment, use the included Supabase schema and move the server repository functions to Supabase before handling high traffic.

## Faster Community message delivery

VE LORA can store Community messages separately from the main platform-state document. This prevents an active conversation from waiting for every profile, lesson, wallet, or Community update to save first.

1. Back up the Supabase database.
2. In Supabase SQL Editor, run `backend/migrations/20260831_velora_message_store.sql` once. It copies existing message history without deleting it.
3. Add `SUPABASE_MESSAGE_STORE=read` to Render and restart. This shows both copies while new messages still use the existing route.
4. Test direct and group conversations from two accounts, including read status, editing, and deletion.
5. Change the setting to `SUPABASE_MESSAGE_STORE=active` and restart. New sends now bypass the large shared state save.

If a problem appears after activation, change the setting back to `read`, rather than `off`. That preserves visibility of both older history and the new dedicated messages while new sends temporarily use the legacy path.
