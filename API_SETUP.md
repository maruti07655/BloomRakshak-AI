# BloomRakshak AI — API, Ollama Cloud & Vercel Setup Guide

This guide explains how to configure all external integrations and production deployments for **BloomRakshak AI** safely. Never commit real `.env` files to Git or share private server secrets.

---

## 1. Local Quick Start: Create `.env` Files

Copy the placeholder templates before starting the servers:

- Copy `backend/.env.example` to `backend/.env`
- Copy `frontend/.env.example` to `frontend/.env`

---

## 2. Backend Environment Variables (`backend/.env` or Vercel Backend Env)

| Variable | Required | Provider / Source | Notes |
| --- | --- | --- | --- |
| `PORT` | Local only | Local / Render | Defaults to `5000` (not used on Vercel serverless) |
| `NODE_ENV` | Yes | Local / Vercel / Render | `development` locally, `production` in cloud |
| `MONGODB_URI` | For persistent accounts & scans | MongoDB Atlas -> Connect -> Drivers | Format: `mongodb+srv://<user>:<pass>@<cluster>.mongodb.net/` |
| `MONGODB_DIRECT_URI` | Optional | MongoDB Atlas standard driver string | Optional non-SRV `mongodb://` fallback if DNS blocks SRV |
| `MONGODB_DB_NAME` | Optional | Database name | Defaults to `bloomrakshak` when omitted from URI path |
| `JWT_SECRET` | Yes | Random 64-byte hex string | `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"` |
| `AI_PROVIDER` | Yes | `openai`, `ollama-cloud`, `gemini`, `ollama-local`, `auto` | `openai` uses only OpenAI (scans, translation, assistant) |
| `OPENAI_API_KEY` | For OpenAI | https://platform.openai.com/api-keys | Server-side only; needs billing credit on the OpenAI account |
| `OPENAI_MODEL` | Optional | Any vision-capable chat model | Defaults to `gpt-4o-mini` |
| `OPENAI_BASE_URL` | Optional | OpenAI-compatible endpoint | Defaults to `https://api.openai.com/v1` |
| `OLLAMA_API_KEY` | For Ollama Cloud | Ollama Account -> API Keys (`https://ollama.com`) | Kept strictly on the backend; requires active credits/plan for inference |
| `OLLAMA_BASE_URL` | For Ollama Cloud | `https://ollama.com` | Uses `Authorization: Bearer <OLLAMA_API_KEY>` |
| `OLLAMA_VISION_MODEL` | Optional | Verified vision cloud model (e.g. `gemma4:31b`) | Verified dynamically via `/api/show` (`vision` capability) |
| `OLLAMA_CHAT_MODEL` | Optional | Verified cloud chat model (e.g. `glm-5.3-flash`) | Used for multilingual agricultural chat & report translation |
| `GEMINI_API_KEY` | Optional | Google AI Studio | Optional alternative when key has Generative Language API enabled |
| `GEMINI_MODEL` | Optional | Google AI Studio Models | Verified dynamically via `client.models.list()` when key is present |
| `OPENWEATHER_API_KEY` | Yes | OpenWeatherMap | Used for Current Weather, 5-day Forecast & Location Geocoding |
| `GOOGLE_GEOCODING_API_KEY` | Optional | Google Cloud Console | Skipped by default; OpenWeatherMap handles geocoding |
| `CLOUDINARY_CLOUD_NAME` | Recommended for production | Cloudinary Dashboard | Persistent image storage (90-day retention). Without this on Vercel, image analysis runs ephemerally and scan metadata saves to MongoDB |
| `CLOUDINARY_API_KEY` | Recommended for production | Cloudinary Dashboard | Server-side only |
| `CLOUDINARY_API_SECRET` | Recommended for production | Cloudinary Dashboard | Never expose to frontend |
| `FRONTEND_URL` | Yes | Local Vite URL or Vercel Frontend URL | Comma-separated CORS origins (e.g. `https://your-app.vercel.app`) |

---

## 3. Frontend Environment Variables (`frontend/.env` or Vercel Frontend Env)

| Variable | Required | Where to Get It | Security Requirement |
| --- | --- | --- | --- |
| `VITE_API_URL` | Yes | Backend API base URL | Local: `http://localhost:5000/api`; Production: `https://your-backend.vercel.app/api` |
| `VITE_GOOGLE_MAPS_API_KEY` | Optional (falls back to Leaflet + OpenStreetMap) | Google Cloud Console -> Maps JavaScript API | Must be HTTP-referrer restricted to approved origins (`http://localhost:5173/*`, `https://your-app.vercel.app/*`) and restricted to Maps JavaScript API |

---

## 4. Vercel Deployment Architecture

Deploy as two separate projects from the same GitHub repository:

1. **Backend Project (Vercel Serverless Express or Render):**
   - Root Directory: `backend`
   - Entrypoint: `backend/api/index.js` + `backend/vercel.json` (or `render.yaml` for Render)
   - Add all Backend Environment Variables in Project Settings -> Environment Variables.
   - Ensure MongoDB Atlas **Network Access** allows your hosting provider's outbound IPs (for Vercel dynamic serverless IPs, Atlas requires `0.0.0.0/0` with strong SCRAM-SHA-256 credentials and TLS enabled, or Vercel/Atlas VPC peering).
2. **Frontend Project (Vercel Vite):**
   - Root Directory: `frontend`
   - Framework Preset: `Vite` | Build Command: `npm run build` | Output Directory: `dist`
   - `frontend/vercel.json` handles SPA routing rewrites.
   - Set `VITE_API_URL` to `<backend-url>/api` and add `VITE_GOOGLE_MAPS_API_KEY`.
   - Copy the deployed frontend URL back into Backend `FRONTEND_URL` (for CORS) and Google Cloud HTTP referrer restrictions, then redeploy.
