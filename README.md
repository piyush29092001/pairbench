# Pairbench

A shared coding room. Chat with your team, ask the assistant (`@ai`) to write files, edit them together, and run the app right in the browser — no local setup.

![stack](https://img.shields.io/badge/react-18-1C1B18) ![stack](https://img.shields.io/badge/express-4-1C1B18) ![stack](https://img.shields.io/badge/socket.io-4-1C1B18) ![stack](https://img.shields.io/badge/mongodb-8-1C1B18)

## Features

- **Accounts with JWT auth** — sign up / sign in, sessions survive refresh, sign-out revokes the token (Redis or in-memory).
- **Projects & invites** — only members can open a project, its files, or its chat room.
- **Realtime room chat** over Socket.io. Start a message with `@ai` to ask Gemini for code; generated files are saved to the project.
- **Editor** with syntax highlighting, tabs and autosave.
- **Run in the browser** with [WebContainers](https://webcontainers.io): `npm install` → `npm start`, terminal output and a live preview.

## Project layout

```
backend/   Express API + Socket.io server (MongoDB, JWT, Gemini)
frontend/  React + Vite + Tailwind client
```

## Run locally

Requirements: Node 18+, MongoDB running locally (or an Atlas URI).

```bash
# API
cd backend
cp .env.example .env      # set JWT_SECRET, MONGODB_URI, GOOGLE_AI_KEY
npm install
npm run dev               # http://localhost:3000

# Web
cd ../frontend
cp .env.example .env      # VITE_API_URL=http://localhost:3000
npm install
npm run dev               # http://localhost:5173
```

## Environment variables

| backend | |
| --- | --- |
| `MONGODB_URI` | MongoDB connection string |
| `JWT_SECRET` | long random string used to sign tokens |
| `JWT_EXPIRES_IN` | token lifetime, default `7d` |
| `CLIENT_URL` | allowed frontend origin(s), comma separated |
| `GOOGLE_AI_KEY` | Gemini API key |
| `GEMINI_MODEL` | default `gemini-flash-latest` |
| `REDIS_URL` | optional; token revocation store |

| frontend | |
| --- | --- |
| `VITE_API_URL` | URL of the deployed API |

## Deploy

- **Frontend → Vercel.** Import the repo, set *Root Directory* to `frontend`, add `VITE_API_URL`. `frontend/vercel.json` already sets the COOP/COEP headers WebContainers need and the SPA rewrite.
- **API → Render** (or Railway/Fly). It needs a long-running server for WebSockets, which Vercel functions don't support. `render.yaml` is a ready blueprint; set `CLIENT_URL` to your Vercel URL.

> WebContainers run in Chromium-based browsers (Chrome, Edge). Chat and editing work everywhere.
