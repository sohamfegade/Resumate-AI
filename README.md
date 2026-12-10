# ResuMate AI

**Build Better Resumes. Unlock Better Opportunities.**

ResuMate AI is a full-stack career development SaaS platform for resume extraction, transparent ATS quality evaluation, Google Gemini AI resume analysis, job description matching, skill gap planning, and A4 PDF resume building.

### Live Deployment
- **Frontend (Vercel)**: https://resumate-ai-client.vercel.app/
- **Backend API (Render)**: https://resumate-ai-backend-w5yk.onrender.com/api/health

---

## Problem Statement

Candidates often apply to roles without objective visibility into whether their resume is cleanly structured for automated parsers, whether their bullet points communicate measurable impact, or how well their experience aligns with a specific job posting—and generic AI tools frequently fabricate experience or hide how scores are computed. ResuMate AI addresses this with transparent rule-based scoring paired with strictly grounded AI diagnostics.

---

## Key Features

- **Authentication & Privacy Controls**: JWT authentication, bcrypt password hashing (12 salt rounds), career profile settings, resume deletion (cascading reports), and password-confirmed full account deletion.
- **Memory-Safe Resume Upload & Extraction**: Drag-and-drop PDF & DOCX uploads (`Multer` memory storage, MIME + magic-byte validation, 5 MB cap) with `pdf-parse` and `mammoth` extraction into 10 structured sections, plus graceful OCR detection for scanned PDFs.
- **Transparent ATS & Gemini AI Analysis**: Rule-based 7-category ATS quality evaluation (with explicit non-predictive disclaimer) combined with schema-validated Google Gemini (`@google/genai`) scoring, strengths, weaknesses, missing elements, improved summary, and rewritten bullets.
- **Job Description Matcher & Skill Gap Analyzer**: Combines terminology-normalized skill matching (e.g., `JS` ↔ `JavaScript`, `Postgres` ↔ `PostgreSQL`/`SQL`, `GitHub Actions` ↔ `CI/CD`) with Gemini responsibility & project relevance scoring, plus missing-skill learning guides, practical project suggestions, and side-by-side job comparison.
- **Fact-Grounded AI Resume Improver**: Side-by-side Original vs. AI-Improved comparisons for Summary, Experience, Projects, and Skills with Copy and one-click Apply Changes to MongoDB.
- **A4 Resume Builder & PDF Export**: Multi-section editor (Personal Info, Summary, Work Experience, Education, Skills, Projects, Certifications, Achievements), section reordering, 3 professional A4 templates (*Modern Professional*, *Minimal ATS-Friendly*, *Student / Fresher*), live HTML & A4 PDF preview, and client-side `@react-pdf/renderer` PDF download.

---

## Technology Stack

- **Frontend**: React 18, Vite, Tailwind CSS, React Router DOM, Axios, React Hook Form, Lucide React, Recharts, `@react-pdf/renderer`
- **Backend**: Node.js (ESM), Express.js, Mongoose, Multer 2.x, `pdf-parse`, `mammoth`, `@google/genai`, `jsonwebtoken`, `bcryptjs`, `helmet`, `cors`, `morgan`
- **Database**: MongoDB Atlas
- **Hosting Targets**: Vercel (Frontend) & Render (Backend)

---

## Architecture

```
resumate-ai/
├── client/                  # React + Vite SPA (Vercel)
│   ├── src/
│   │   ├── components/      # Common UI, Layout, Builder A4 & PDF templates
│   │   ├── context/         # AuthContext, ToastContext
│   │   ├── pages/           # Landing, Auth, Dashboard, Upload, Analysis, Matcher, Improver, Builder, MyResumes, Settings
│   │   └── services/        # Axios client + API service modules
│   └── vercel.json
├── server/                  # Express + Mongoose API (Render)
│   ├── src/
│   │   ├── config/          # Environment validation & MongoDB Atlas connection
│   │   ├── controllers/     # Route controllers
│   │   ├── middleware/      # JWT auth, rate limiter, Multer upload, validation, error handler
│   │   ├── models/          # User, Resume, Analysis, JobDescription, MatchReport, ImprovementReport
│   │   ├── routes/          # Express routers
│   │   ├── services/        # Auth, extraction, ATS rules, matching rules, Gemini AI, resume, analysis, improve
│   │   └── utils/           # ApiError, asyncHandler
│   └── tests/               # Node test runner integration & unit suites
└── render.yaml              # Render Blueprint configuration
```

---

## Screenshots

> Add screenshots of your deployed workspace below:
> - **Landing Page**: `docs/screenshots/landing.png`
> - **Dashboard Overview**: `docs/screenshots/dashboard.png`
> - **AI Resume Analysis**: `docs/screenshots/analysis.png`
> - **Job Matcher & Skill Gap**: `docs/screenshots/job-matcher.png`
> - **A4 Resume Builder & PDF Export**: `docs/screenshots/builder.png`

---

## Installation Instructions

```bash
# 1. Install backend dependencies
cd resumate-ai/server
npm install

# 2. Install frontend dependencies
cd ../client
npm install
```

### Environment Variables

**Backend (`resumate-ai/server/.env`)** — copy from `server/.env.example`:
```env
NODE_ENV=development
PORT=5000
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster-url>/resumate_ai?retryWrites=true&w=majority
JWT_SECRET=<at-least-32-character-random-secret>
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
GEMINI_API_KEY=<your-google-gemini-api-key>
GEMINI_MODEL=gemini-3.5-flash-lite
```

**Frontend (`resumate-ai/client/.env`)** — copy from `client/.env.example`:
```env
VITE_API_BASE_URL=http://localhost:5000/api
```

### Run Locally

```bash
# Terminal 1 – Backend API (http://localhost:5000)
cd resumate-ai/server
npm run dev

# Terminal 2 – Frontend App (http://localhost:5173)
cd resumate-ai/client
npm run dev
```

---

## API Documentation

All private routes require `Authorization: Bearer <token>`.

### Health & Authentication
| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public | Express + MongoDB connection status |
| `POST` | `/api/auth/register` | Public | Register account & receive JWT |
| `POST` | `/api/auth/login` | Public | Authenticate user & receive JWT |
| `GET` | `/api/auth/me` | Private | Fetch current user profile |
| `POST` | `/api/auth/logout` | Private | Acknowledge sign out |
| `PATCH` | `/api/users/profile` | Private | Update user name and career profile |
| `DELETE` | `/api/users/account` | Private | Password-confirmed permanent account + data deletion |

### Resumes & Builder
| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `POST` | `/api/resumes/upload` | Private | Upload PDF/DOCX (`resume` form-data), extract text & parse sections |
| `POST` | `/api/resumes` | Private | Create new Resume Builder document |
| `GET` | `/api/resumes` | Private | List user resumes (`?search=&status=`) |
| `GET` | `/api/resumes/:id` | Private | Get single resume & analysis history |
| `PUT` | `/api/resumes/:id` | Private | Update resume content, template, or section order |
| `DELETE` | `/api/resumes/:id` | Private | Delete resume & associated reports |

### Analysis, Job Matching & AI Improvements
| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/analysis` | Private | List recent completed analyses |
| `POST` | `/api/analysis/:id` | Private | Run ATS rules + Gemini analysis on resume `:id` |
| `GET` | `/api/analysis/:id` | Private | Reopen analysis report (by analysis ID or resume ID) |
| `POST` | `/api/match` | Private | Run rule + Gemini job match & save report |
| `GET` | `/api/match/history` | Private | List saved match reports |
| `GET` | `/api/match/:id` | Private | Fetch single match report |
| `DELETE` | `/api/match/:id` | Private | Delete match report (& orphaned job description) |
| `GET` | `/api/improve/latest` | Private | Fetch latest improvement report |
| `POST` | `/api/improve/:id` | Private | Generate side-by-side AI improvements for resume `:id` |
| `POST` | `/api/improve/:id/apply` | Private | Apply selected improved sections to resume |

---

## Deployment Instructions

### 1. MongoDB Atlas
1. Create a free or dedicated cluster in MongoDB Atlas.
2. Create a database user and allow Render outbound IPs (or `0.0.0.0/0` with strong credentials + TLS).
3. Copy the SRV connection string into `MONGODB_URI`.

### 2. Backend on Render
1. Create a **Web Service** pointing to this repository (or use `render.yaml` Blueprint) with Root Directory `server`.
2. Build Command: `npm install` | Start Command: `npm start` | Health Check Path: `/api/health`.
3. Set `NODE_ENV=production`, `MONGODB_URI`, `JWT_SECRET` (32+ chars), `JWT_EXPIRES_IN=7d`, `CLIENT_URL` (your Vercel URL, comma-separated if multiple), `GEMINI_API_KEY`, and `GEMINI_MODEL=gemini-3.5-flash-lite`.

### 3. Frontend on Vercel
1. Import the repository into Vercel with **Root Directory** set to `client`.
2. `vercel.json` is preconfigured for Vite SPA routing (`dist/` output + `/index.html` fallback).
3. Set Environment Variable `VITE_API_BASE_URL=https://<your-render-service>.onrender.com/api` and deploy.
4. Update `CLIENT_URL` on Render to include your final Vercel URL (`https://your-app.vercel.app`).

---

## Future Enhancements

- Server-side OCR integration (e.g., Google Cloud Vision / Tesseract worker) for scanned image-only PDFs.
- Redis-backed distributed rate limiting for horizontally scaled API instances.
- Cover letter generator linked directly to saved `MatchReport` findings.
- Custom font embedding and additional A4 layout variants in `@react-pdf/renderer`.
