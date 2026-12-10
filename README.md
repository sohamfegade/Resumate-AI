<div align="center">

# ResuMate AI

**Build Better Resumes. Unlock Better Opportunities.**

An AI-powered career development workspace that helps candidates audit resume quality, match their experience to real job descriptions, close skill gaps, and build clean, ATS-friendly A4 resumes.

[**Open Live App**](https://resumate-ai-client.vercel.app/) · [**API Health**](https://resumate-ai-backend-w5yk.onrender.com/api/health)

</div>

---

## What is ResuMate AI?

Most job seekers apply into a black box—unsure whether their resume passes automated parsing, whether their bullet points communicate real impact, or which skills actually separate them from a job description. Meanwhile, generic AI tools often fabricate achievements or hide how scores are calculated.

**ResuMate AI** solves this by combining **transparent, deterministic quality checks** with **fact-grounded Google Gemini AI analysis**. It never invents fake experience, metrics, or certifications—every score, skill gap, and rewrite is anchored strictly to what is in your resume.

---

## Who It Is For

- **Students & Recent Graduates** — Turn coursework, academic projects, and internships into structured, recruiter-ready resumes using a dedicated Student / Fresher A4 template.
- **Job Seekers & Career Switchers** — Compare your resume directly against target job postings, spot missing skills, and get concrete learning + project recommendations to bridge the gap.
- **Experienced Professionals** — Refine summary positioning, tighten work-experience bullets with stronger action language, and maintain tailored resume versions for different roles.

---

## What You Can Do

### 1. Upload & Extract Resumes (`PDF` / `DOCX`)
Import your existing resume via drag-and-drop. ResuMate AI extracts text in memory (without storing raw files on local disk) and automatically organizes your contact details, summary, experience, education, technical & soft skills, projects, and certifications. If a PDF is image-only/scanned, it clearly lets you know OCR is needed instead of guessing.

### 2. Transparent ATS & AI Resume Diagnostics
Get an overall quality score alongside section-level breakdowns for **Summary**, **Skills**, **Experience**, **Education**, and **Projects**, paired with a 7-point rule-based ATS readiness check covering headings, contact visibility, readability, bullet structure, keyword density, and formatting consistency.

### 3. Job Description Matching & Skill Gap Analyzer
Paste any job posting and compare it against your resume:
- **Terminology-Aware Matching**: Recognizes equivalent terms (e.g., `JS` ↔ `JavaScript`, `Postgres` ↔ `PostgreSQL`, `GitHub Actions` ↔ `CI/CD`) so valid skills aren't falsely marked missing.
- **Categorized Skill Gaps**: Breaks capabilities into *Existing*, *Partially Demonstrated*, *Missing*, and *Recommended* skills—with explanations of why each missing skill matters, what to learn, and a practical project idea.
- **Match History & Comparison**: Reopen saved reports or compare two job descriptions side by side.

### 4. Fact-Grounded Resume Improver
Review **Original vs. AI-Improved** side-by-side suggestions for your professional summary, work experience bullets, project descriptions, and skills list. Copy any section or apply changes directly to your saved resume in one click.

### 5. A4 Resume Builder & PDF Export
Create or edit resumes from scratch across 8 structured sections, reorder or toggle sections freely, preview across **three clean A4 templates** (*Modern Professional*, *Minimal ATS-Friendly*, and *Student / Fresher*), and download a clean, text-selectable PDF.

---

## How It Works

```text
1. Upload or Draft      ──▶  Import a PDF/DOCX or build a structured resume in the A4 editor
2. Audit Quality        ──▶  Review transparent ATS rules + Gemini AI section-by-section feedback
3. Match to a Role      ──▶  Paste a job description to see alignment score & skill-gap roadmap
4. Refine & Export PDF  ──▶  Apply side-by-side improvements and download an ATS-ready A4 PDF
```

---

## Privacy & Integrity Principles

- **Zero Fabricated Facts**: AI prompts strictly prohibit inventing job titles, employers, metrics, or certifications.
- **Honest Scoring**: Both ATS quality checks and job match scores are clearly labeled as application-generated assessments—not guarantees of shortlisting.
- **Full Data Ownership**: Delete any individual resume (along with its analysis, match, and improvement history) or permanently delete your entire account anytime from Profile Settings.

---

## Technology Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 18, Vite, Tailwind CSS, React Router, Axios, React Hook Form, Recharts, Lucide Icons, `@react-pdf/renderer` |
| **Backend** | Node.js, Express, Mongoose, Multer, `pdf-parse`, `mammoth`, `@google/genai`, JWT, bcrypt, Helmet |
| **Database & AI** | MongoDB Atlas, Google Gemini (`gemini-3.5-flash-lite`) |
| **Deployment** | Vercel (Frontend), Render (Backend) |

---

## Running Locally

### Prerequisites
- Node.js 18+
- A [MongoDB Atlas](https://cloud.mongodb.com) connection string
- A [Google AI Studio](https://aistudio.google.com/apikey) Gemini API key

### Setup

```bash
# Install backend dependencies
cd resumate-ai/server
npm install

# Install frontend dependencies
cd ../client
npm install
```

Configure environment files from the `.env.example` templates:

- **`server/.env`**:
  ```env
  NODE_ENV=development
  PORT=5000
  CLIENT_URL=http://localhost:5173
  MONGODB_URI=mongodb+srv://<username>:<password>@<cluster>/resumate_ai?retryWrites=true&w=majority
  JWT_SECRET=<your-32+-char-random-secret>
  JWT_EXPIRES_IN=7d
  GEMINI_API_KEY=<your-google-gemini-api-key>
  GEMINI_MODEL=gemini-3.5-flash-lite
  ```
- **`client/.env`**:
  ```env
  VITE_API_BASE_URL=http://localhost:5000/api
  ```

Start both servers in separate terminals:

```bash
# Terminal 1 – Backend (http://localhost:5000)
cd resumate-ai/server
npm run dev

# Terminal 2 – Frontend (http://localhost:5173)
cd resumate-ai/client
npm run dev
```

<details>
<summary><strong>Project Structure &amp; API Reference</strong></summary>

```text
resumate-ai/
├── client/          # React + Vite SPA (Vercel)
├── server/          # Express + Mongoose API (Render)
└── render.yaml      # Render deployment blueprint
```

| Group | Endpoints |
| --- | --- |
| **Health & Auth** | `GET /api/health`, `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`, `POST /api/auth/logout` |
| **Profile & Privacy** | `PATCH /api/users/profile`, `DELETE /api/users/account` |
| **Resumes & Builder** | `POST /api/resumes/upload`, `POST /api/resumes`, `GET /api/resumes`, `GET /api/resumes/:id`, `PUT /api/resumes/:id`, `DELETE /api/resumes/:id` |
| **Analysis & Matching** | `GET /api/analysis`, `POST /api/analysis/:id`, `GET /api/analysis/:id`, `POST /api/match`, `GET /api/match/history`, `GET /api/match/:id`, `DELETE /api/match/:id` |
| **AI Improver** | `GET /api/improve/latest`, `POST /api/improve/:id`, `POST /api/improve/:id/apply` |

</details>
