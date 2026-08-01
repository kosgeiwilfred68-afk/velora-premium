# VE LORA backend

This is the API foundation for the VE LORA web application. It persists user accounts, memberships, Academy progress and rewards, community messages, profile photo URLs, and a paper-trading account.

## Start locally

1. Create a Python virtual environment.
2. Install `requirements.txt`.
3. Copy `.env.example` to `.env` and replace `SECRET_KEY`.
4. Run `uvicorn app.main:app --reload` from this folder.

The interactive API is then available at `/docs`.

For launch, switch `DATABASE_URL` to managed PostgreSQL, store profile images in object storage (S3/R2/Cloudinary), add Stripe webhook verification for membership changes, and deploy behind HTTPS. The browser interface should use the API rather than localStorage once authentication is connected.
