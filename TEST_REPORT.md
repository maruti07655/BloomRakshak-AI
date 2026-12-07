# BloomRakshak AI — Test & Verification Report

**Date:** 2026-12-06  
**Environment:** Windows, Node.js v26.6.0, npm 11.18.0

---

## 1. Executed Automated Tests (All Passing)

### Backend Test Suite (`cd backend && npm test`)
- **Runner:** Node.js built-in test runner (`node --test tests/*.test.js`)
- **Result:** **6 passed, 0 failed**
  1. Image magic-byte validation accepts valid JPEG/PNG/WebP and rejects spoofed buffers — **PASS**
  2. Prompt safety neutralizes injection phrases and wraps untrusted farmer inputs — **PASS**
  3. Privacy helper rounds regional coordinates to `~1.1 km` unless exact consent is granted — **PASS**
  4. Risk engine evaluates documented pilot vs experimental rules and returns `insufficient_data` when telemetry is absent — **PASS**
  5. Gemini structured scan Zod schema validates expected shape and rejects partial payloads — **PASS**
  6. Live Express HTTP integration checks (`/api/health`, `/api/system/status` without leaking keys, `/api/demo/workspace`, unauthenticated authorization guards on `/api/scans` and `/api/reviews/queue`, empty `/api/reports/regional`) — **PASS**

### Frontend Test Suite (`cd frontend && npm test`)
- **Runner:** Vitest v5.1.2 (`vitest run`)
- **Result:** **3 test files, 21 tests passed, 0 failed**
  1. `src/tests/i18n.test.js` (16 tests): Verified exact 7-language native labels (`English`, `हिन्दी`, `ಕನ್ನಡ`, `मराठी`, `தமிழ்`, `తెలుగు`, `कोंकणी`), 100% key parity & zero empty values across all 7 JSON resources, preservation of `"BloomRakshak AI"` across all locales, and runtime `i18next` switching — **PASS**
  2. `src/tests/economicMath.test.js` (3 tests): Verified INR gross revenue, potential loss, non-negative remaining revenue clamping, and 5-tier loss scenario breakdown — **PASS**
  3. `src/tests/formatters.test.js` (2 tests): Verified INR currency formatting across locales and invalid date safety — **PASS**

---

## 2. Build & Live Server Verification

- **Frontend Production Build (`cd frontend && npm run build`):**
  - Built cleanly with Vite v8.4.1 in `4.00s` (exit code `0`) with route-based code splitting and lazy PDF chunking (`pdfService.js` loaded only on demand).
- **Live Server HTTP Verification (`http://localhost:5000` & `http://localhost:5173`):**
  - `GET http://localhost:5000/api/health` -> `200 OK`
  - `GET http://localhost:5000/api/system/status` -> `200 OK`
  - `GET http://localhost:5000/api/system/crops` -> `200 OK`
  - `GET http://localhost:5000/api/demo/workspace` -> `200 OK`
  - `GET http://localhost:5000/api/risk/assess?crop=tomato&floweringStage=full_bloom` -> `200 OK`
  - `GET http://localhost:5000/api/reports/regional` -> `200 OK`
  - `GET http://localhost:5173/` & `/scanner` -> `200 OK`
  - `GET http://localhost:5173/demo-samples/hero-tomato-blossom.jpg` & `strawberry-botrytis.jpg` -> `200 OK`

---

## 3. Items Pending External Credentials or Live Browser Remote Debugging

The following checks require user-supplied credentials or active Chrome DevTools remote debugging (`chrome://inspect/#remote-debugging`) and therefore **were NOT claimed as live-verified**:

1. **Interactive Headless Browser & Responsive Viewport Visual Inspection (`320px`–`1920px`):**
   - Attempted via Chrome DevTools MCP (`browser` subagent), which reported `Could not find DevToolsActivePort` because Chrome remote debugging was not enabled on the host.
   - To run live browser inspection locally, enable remote debugging at `chrome://inspect/#remote-debugging` in Chrome and re-run visual checks across `320px`, `375px`, `390px`, `768px`, `1024px`, `1440px`, and `1920px`.
2. **Live MongoDB Atlas Persistence (`MONGODB_URI`):** Registration, login, profile persistence, farm/crop writes, scan saving, and expert review persistence await a configured `MONGODB_URI` in `backend/.env`.
3. **Live Gemini Multimodal Image Screening & Streaming Assistant (`GEMINI_API_KEY`):** Structured image screening and SSE assistant chat await a configured `GEMINI_API_KEY` in `backend/.env`.
4. **Live OpenWeatherMap & Google Geocoding (`OPENWEATHER_API_KEY` / `GOOGLE_GEOCODING_API_KEY`):** Live telemetry & forecast await configured weather keys in `backend/.env`.
5. **Interactive Google Maps Canvas (`VITE_GOOGLE_MAPS_API_KEY`):** Vector map rendering & clustering await a referrer-restricted key in `frontend/.env`.
6. **Cloudinary Remote Image Upload (`CLOUDINARY_*`):** Optional cloud persistence awaits Cloudinary keys (currently falls back cleanly to local `backend/uploads/` with 30-day retention cleanup).
