# BloomRakshak AI — Early Flower Infection Detection & Predictive Crop Protection

**Tagline:** *Detect Early. Protect Every Bloom.*

**BloomRakshak AI** is an agricultural intelligence web platform designed to help horticultural farmers screen suspected blossom infections early using smartphone photography, Gemini multimodal visual triage, live OpenWeatherMap risk heuristics, privacy-preserving regional monitoring, economic loss planning, and expert verification across **7 Indian languages**.

---

## Core Features

1. **AI Flower Scanner (`/scanner`)**
   - Supports JPG, JPEG, PNG, and WebP (up to 8 MB) via drag-and-drop, mobile camera capture, or file upload.
   - Client-side resolution, luminance, and Laplacian sharpness checks with smart compression before upload.
   - Magic-byte file validation on backend + Google Gemini multimodal structured screening (`@google/genai`).
   - Distinguishes healthy-looking blossoms, fungal, bacterial, viral, pest, nutritional, environmental stress, physical damage, and uncertain/retake-needed states without fabricating accuracy percentages or hazardous chemical dosages.
   - Supports request cancellation, elapsed-time display, structured schema validation, and non-blocking stages.

2. **Complete 7-Language Multilingual Interface**
   - Instant client-side switching with persistent storage and user profile sync:
     - `en` — English
     - `hi` — हिन्दी
     - `kn` — ಕನ್ನಡ
     - `mr` — मराठी
     - `ta` — தமிழ்
     - `te` — తెలుగు
     - `kok` — कोंकणी (Devanagari script)
   - Locale-aware date, time, number, and Indian Rupee (`INR`) formatting.
   - Multilingual PDF report download via browser-shaped Noto Sans fonts.
   - Dynamic scan report translation via `/api/scans/:scanId/translate` while preserving underlying scientific findings.

3. **Live Weather Intelligence & Predictive Disease Risk Engine (`/weather-risk`)**
   - OpenWeatherMap Current + 5-day/3-hour Forecast telemetry via GPS, district search, or saved farm location.
   - Configurable backend risk heuristics (`backend/services/riskEngineService.js`) separating documented pilot rules (Tomato & Strawberry) from clearly labelled experimental rules for exploratory crops.

4. **Google Maps & Regional Disease Monitoring (`/map`)**
   - Uses `@googlemaps/js-api-loader` (`setOptions` + `importLibrary` + `AdvancedMarkerElement` + `MarkerClusterer`), avoiding deprecated marker/heatmap APIs.
   - Coordinates are rounded (`~1.1 km` grid) unless explicit farm consent is given.
   - Separates Farmer Observations, AI-Suspected, Expert-Verified, and Weather Risk Zones; never fabricates outbreaks when empty.

5. **My Crops & Farms, Scan History, Economic Estimator, Expert Review & AI Assistant**
   - Full CRUD for Farms and Crops with observation logs (`/crops`).
   - Searchable Scan History with 2-way comparison & PDF export (`/history`).
   - Interactive INR Economic Loss Estimator (`/economic`).
   - Role-protected Expert Verification workflow (`farmer`, `reviewer`, `admin`) (`/expert-review`).
   - Multilingual AI Agricultural Assistant with SSE streaming & optional permitted scan context (`/assistant`).
   - Isolated **Explore Demo** Workspace & **Competition Presentation Mode** (`/presentation`) for judges.

---

## Project Structure

```text
Flower detection/
├── backend/
│   ├── config/          # Env validation, MongoDB Atlas, Cloudinary, crop catalog
│   ├── controllers/     # Route handlers for auth, scans, weather, risk, maps, reviews, demo
│   ├── middleware/      # JWT auth, role guards, Multer upload, Zod validation, rate limits, sanitization
│   ├── models/          # 10 Mongoose schemas (User, UserPreferences, Farm, Crop, Scan, DiseaseReport, ...)
│   ├── routes/          # REST API endpoints mounted under /api
│   ├── services/        # Gemini (@google/genai), OpenWeather, Geocoding, Risk Engine, Cloudinary, Demo
│   ├── tests/           # Node native test runner suite
│   ├── utilities/       # Magic-byte validation, prompt safety, privacy rounding, response helpers
│   ├── validators/      # Zod request and AI schema validators
│   ├── app.js           # Express app composition
│   ├── server.js        # Server entrypoint
│   └── .env.example
├── frontend/
│   ├── public/demo-samples/ # Verified open-license botanical test images
│   ├── src/
│   │   ├── assets/      # Botanical imagery
│   │   ├── components/  # BrandLogo, BotanicalMascot, ScanReportView, ErrorBoundary, LanguageSelector
│   │   ├── contexts/    # AuthContext (with isolated Demo mode), ThemeContext, ToastContext
│   │   ├── hooks/       # useLanguage, useDebounce, useGeolocation
│   │   ├── layouts/     # PublicLayout, DashboardLayout, SmartShellLayout
│   │   ├── locales/     # Complete 7-language JSON bundles (en, hi, kn, mr, ta, te, kok)
│   │   ├── pages/       # 19 route pages including PresentationModePage & ServiceStatusPage
│   │   ├── services/    # Axios API client, PDF export service
│   │   ├── styles/      # Tailwind v4 tokens, Noto fonts, reduced-motion & print rules
│   │   ├── tests/       # Vitest i18n parity, economic math, and formatter tests
│   │   └── utilities/   # Client compression/sharpness check, INR formatters, economic math
│   ├── vercel.json
│   └── .env.example
├── API_SETUP.md
├── DEVELOPMENT_STATUS.md
├── IMAGE_ATTRIBUTION.md
├── SCIENTIFIC_VALIDATION_PLAN.md
├── TEST_REPORT.md
└── render.yaml
```

---

## Installation & Local Startup

### 1. Install Dependencies

```bash
cd backend && npm install
cd ../frontend && npm install
```

### 2. Configure Environment Files

Copy `.env.example` to `.env` in both `backend/` and `frontend/` and follow [API_SETUP.md](./API_SETUP.md).

### 3. Start Backend & Frontend

**Backend (`http://localhost:5000`):**
```bash
cd backend
npm run dev
```

**Frontend (`http://localhost:5173`):**
```bash
cd frontend
npm run dev
```

---

## REST API Summary

- `GET /api/health` — System health & database readiness
- `GET /api/system/status` — Safe integration status flags (never leaks API secrets)
- `POST /api/auth/register`, `/login`, `/logout`, `GET /api/auth/me`
- `PATCH /api/users/profile`, `/preferences`, `POST /api/users/change-password`, `GET /api/users/export`, `DELETE /api/users/account`
- `GET/POST/PATCH/DELETE /api/farms` and `/api/crops`
- `POST /api/scans/analyze`, `GET /api/scans`, `GET /api/scans/:scanId`, `POST /api/scans/:scanId/translate`, `DELETE /api/scans/:scanId`, `GET /api/scans/dashboard/summary`
- `POST /api/assistant/chat`, `POST /api/assistant/stream`, `GET/DELETE /api/assistant/sessions`
- `GET /api/weather`, `GET /api/weather/geocode`, `GET /api/risk/assess`, `GET /api/risk/rules`
- `GET/POST /api/reports/regional`, `GET/PATCH /api/notifications`, `POST/GET/PATCH /api/reviews`, `GET /api/demo/workspace`

---

## Deployment

- **Frontend (Vercel):** Connect `frontend/` root directory (`npm run build`, output `dist/`). `frontend/vercel.json` handles SPA rewrites. Set `VITE_API_URL` and HTTP-referrer-restricted `VITE_GOOGLE_MAPS_API_KEY`.
- **Backend (Vercel Serverless or Render):**
  - **Vercel:** Connect `backend/` root directory (`backend/vercel.json` + `backend/api/index.js` serverless Express adapter with cached MongoDB connection and ephemeral/Cloudinary image handling).
  - **Render:** Use `render.yaml` (`rootDir: backend`, `npm start`, health check `/api/health`).
  - Configure all secret environment variables (see [API_SETUP.md](./API_SETUP.md)) and set `FRONTEND_URL` to your deployed frontend origin.

---

## Testing

- **Backend tests:** `cd backend && npm test`
- **Frontend tests:** `cd frontend && npm test`
- **Frontend production build:** `cd frontend && npm run build`
