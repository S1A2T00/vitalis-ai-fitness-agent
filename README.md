# Vitalis AI

AI health & fitness assistant: React + Node, Firebase login, PostgreSQL, Gemini.

## Live

| | URL |
|---|---|
| **App** | https://vitalis-web-one.vercel.app |
| API | https://vitalis-api-gray.vercel.app |
| API health | https://vitalis-api-gray.vercel.app/api/health |
| **App on EC2** | https://vitalis-agent.duckdns.org/#/login |

Frontend and API on Vercel (the API runs as a serverless function), database on Neon.

## Run it

```bash
cp .env.example .env      # fill in the values
docker compose up -d --build
```

Open http://localhost:3001

## What goes in `.env`

| Variable | Where to get it |
|---|---|
| `GEMINI_API_KEY` | Google AI Studio |
| `FIREBASE_WEB_API_KEY`, `FIREBASE_AUTH_DOMAIN`, `FIREBASE_PROJECT_ID`, `FIREBASE_APP_ID` | Firebase console → Project settings → Your apps → Web app |
| `FIREBASE_SERVICE_ACCOUNT_PATH` or `FIREBASE_SERVICE_ACCOUNT` | Firebase console → Project settings → Service accounts → Generate new private key |
| `ADMIN_EMAILS` | Your email, to become admin |
| `POSTGRES_PASSWORD` | Any strong password |

In Firebase → Authentication, turn on **Email/Password** and **Google**, and add your domain under **Authorized domains**.

## Features

- **Login:** Firebase (email/password, Google). Every API call is checked on the server.
- **Roles:** `user` and `admin`. Admins can manage users at `/admin`.
- **Database:** PostgreSQL stores users, analyses and coach chat. Tables are created automatically.

## CI/CD

Every push and pull request runs `.github/workflows/ci-cd.yml`:

1. Lint + typecheck
2. Tests (against a real PostgreSQL)
3. Security scan: `npm audit` + **Trivy** (dependencies, secrets, Dockerfile)
4. Build the Docker image and smoke-test it
5. **Trivy** image scan (fails on fixable HIGH/CRITICAL)
6. Push the image to GitHub Container Registry (on `main`/`master` and `v*` tags)

CodeQL and Dependabot also run. Scan results appear under **Security → Code scanning**.

## Deploy: Neon (database) + Vercel (API and frontend)

Two Vercel projects are deployed from the repo root with the Vercel CLI: the API
uses `vercel.api.json` (entry `server/vercel.mjs`), the frontend uses `vercel.json`
(Vite). `.vercelignore` keeps `.env`, key files and `node_modules` out of both uploads.

1. **Neon** – create a project and copy both connection strings: the **pooled** one
   (host contains `-pooler`) for the app, and the **direct** one for migrations, which
   need a session lock. Tables are created on the first request.
2. **API** – create a Vercel project (e.g. `vitalis-api`) and set its production env vars:
   `DATABASE_URL` (pooled), `DATABASE_URL_UNPOOLED` (direct), `GEMINI_API_KEY`,
   `FIREBASE_*` (service account base64-encoded), `ADMIN_EMAILS`, and
   `CORS_ORIGINS=https://<your-app>.vercel.app`. Then deploy:

   ```bash
   npm run deploy:api   # = vercel deploy --prod --yes --local-config vercel.api.json --project vitalis-api
   ```

3. **Frontend** – create a second project (e.g. `vitalis-web`), set
   `VITE_API_URL=https://<your-api>.vercel.app`, then deploy:

   ```bash
   npm run deploy:web   # = vercel deploy --prod --yes --local-config vercel.json --project vitalis-web
   ```

4. **Firebase** → Authentication → Settings → Authorized domains → add the frontend domain.
5. Put the final frontend URL in the API's `CORS_ORIGINS` and redeploy the API
   (comma-separate several; a `*` may stand for a subdomain fragment, e.g.
   `https://vitalis-*.vercel.app` for previews).

Always deploy with these scripts. A plain `vercel --prod` against the API project
builds the frontend instead, and every `/api` route then returns 404.

Vercel env vars apply to production only unless you add them for Preview too.
`render.yaml` is kept for running the API on Render instead.

## Deploy on a server

On any machine with Docker:

```bash
git clone <this repo> && cd <repo>
cp .env.example .env      # fill in, set a strong POSTGRES_PASSWORD
docker compose pull && docker compose up -d
```

To update after a new push: `docker compose pull && docker compose up -d`.

GHCR images are private by default: either make the package public (GitHub → Packages → Package settings), or run `docker login ghcr.io` on the server first.

## Develop

```bash
npm install
docker compose up -d db    # database only
npm run dev:api            # API on :3001
npm run dev                # frontend on :3000
npm run check              # lint + typecheck + tests
```
