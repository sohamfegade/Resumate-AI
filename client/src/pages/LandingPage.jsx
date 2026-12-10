import {
  ArrowRight,
  Briefcase,
  CheckCircle2,
  ChevronDown,
  FileSearch,
  GraduationCap,
  Layers,
  ShieldCheck,
  SlidersHorizontal,
  Target,
  TrendingUp,
  UploadCloud,
} from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Badge } from '../components/common/Badge';
import { Button } from '../components/common/Button';
import { Card } from '../components/common/Card';
import { Footer } from '../components/layout/Footer';
import { Navbar } from '../components/layout/Navbar';
import { useAuth } from '../context/AuthContext';
import { hasRegisteredOnDevice } from '../services/api';

const PREVIEW_SCORES = [
  { metric: 'ATS Format', score: 92 },
  { metric: 'Keywords', score: 84 },
  { metric: 'Impact', score: 79 },
  { metric: 'Clarity', score: 88 },
  { metric: 'Structure', score: 94 },
];

const FEATURES = [
  {
    icon: FileSearch,
    title: 'ATS Compatibility Diagnostics',
    description:
      'Audit layout structure, section hierarchy, and parser readability against enterprise applicant tracking systems.',
  },
  {
    icon: Target,
    title: 'Job Description Matching',
    description:
      'Compare any resume version against a target job posting to uncover missing skills, keyword gaps, and alignment score.',
  },
  {
    icon: TrendingUp,
    title: 'Impact & Clarity Scoring',
    description:
      'Evaluate bullet points for measurable outcomes, strong action verbs, and concise technical framing.',
  },
  {
    icon: Layers,
    title: 'Structured Resume Builder',
    description:
      'Draft and maintain clean, recruiter-friendly resumes with standardized typography and zero formatting drift.',
  },
  {
    icon: SlidersHorizontal,
    title: 'Role-Specific Version Control',
    description:
      'Organize tailored resume variants for distinct roles—from software engineering to product or analyst tracks.',
  },
  {
    icon: ShieldCheck,
    title: 'Private Career Workspace',
    description:
      'Your documents, career history, and target roles remain isolated in your authenticated workspace.',
  },
];

const HOW_IT_WORKS = [
  {
    step: '01',
    icon: UploadCloud,
    title: 'Upload or Draft Your Resume',
    description:
      'Bring an existing PDF/DOCX resume into your workspace or structure a new draft in the Resume Builder.',
  },
  {
    step: '02',
    icon: FileSearch,
    title: 'Review Section-Level Diagnostics',
    description:
      'Inspect structured scoring across ATS formatting, keyword density, clarity, and quantifiable impact.',
  },
  {
    step: '03',
    icon: Briefcase,
    title: 'Tailor for Target Opportunities',
    description:
      'Match your resume against real job descriptions and apply prioritized improvements before submitting.',
  },
];

const FAQS = [
  {
    question: 'Who is ResuMate AI designed for?',
    answer:
      'ResuMate AI is built for university students, recent graduates, and experienced professionals who want structured, objective feedback on how their resume performs in modern hiring pipelines.',
  },
  {
    question: 'How does ResuMate AI differ from generic resume templates?',
    answer:
      'Rather than focusing purely on decorative layouts, ResuMate AI evaluates content quality, ATS readability, and alignment with specific job descriptions so your experience is clearly communicated.',
  },
  {
    question: 'Can I tailor different resume versions for different roles?',
    answer:
      'Yes. Your workspace is structured around versioned resumes and dedicated job-matching reports so you can maintain distinct versions for separate career tracks.',
  },
  {
    question: 'Is my resume data secure?',
    answer:
      'All accounts use encrypted password hashing and token-authenticated API access. Your profile and career documents are accessible only inside your authenticated session.',
  },
  {
    question: 'What is included in Phase 1 right now?',
    answer:
      'Phase 1 establishes your authenticated workspace, MongoDB-backed user profiles, dashboard architecture, and full page workflows for uploads, analysis, job matching, and resume building.',
  },
];

export function LandingPage() {
  const { isAuthenticated } = useAuth();
  const [openFaqIndex, setOpenFaqIndex] = useState(0);
  const hasAccount = hasRegisteredOnDevice();

  const primaryHref = isAuthenticated ? '/dashboard' : hasAccount ? '/login' : '/register';
  const analyzeHref = isAuthenticated
    ? '/dashboard/upload'
    : hasAccount
    ? '/login'
    : '/register?intent=analyze';
  const analyzeState =
    !isAuthenticated && hasAccount ? { from: { pathname: '/dashboard/upload' } } : undefined;

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <Navbar />

      <main className="flex-1">
        {/* Hero Section */}
        <section className="bg-white border-b border-slate-200/80">
          <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
            <div className="mx-auto max-w-3xl text-center">
              <Badge variant="blue" className="mb-5">
                Build Better Resumes. Unlock Better Opportunities.
              </Badge>
              <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-5xl leading-[1.15]">
                Precision resume intelligence for modern career growth.
              </h1>
              <p className="mt-5 text-base sm:text-lg text-slate-600 leading-relaxed max-w-2xl mx-auto">
                ResuMate AI helps candidates audit ATS compatibility, benchmark bullet impact, and
                align every application with real job requirements—in one calm, focused workspace.
              </p>

              <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3.5">
                <Link to={primaryHref} className="w-full sm:w-auto">
                  <Button variant="primary" size="lg" className="w-full sm:w-auto">
                    <span>Get Started</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Button>
                </Link>
                <Link to={analyzeHref} state={analyzeState} className="w-full sm:w-auto">
                  <Button variant="secondary" size="lg" className="w-full sm:w-auto">
                    <FileSearch className="h-4 w-4 text-navy-800" aria-hidden="true" />
                    <span>Analyze My Resume</span>
                  </Button>
                </Link>
              </div>

              <div className="mt-8 flex flex-wrap items-center justify-center gap-x-8 gap-y-2 text-xs font-medium text-slate-500">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-blue-700" aria-hidden="true" />
                  ATS-friendly structure checks
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-blue-700" aria-hidden="true" />
                  Role-targeted keyword matching
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-blue-700" aria-hidden="true" />
                  Built for students &amp; professionals
                </span>
              </div>
            </div>

            {/* Product Preview Section */}
            <div className="mt-14 mx-auto max-w-5xl">
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-2 sm:p-3 shadow-card-hover">
                <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
                  <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50/70 px-4 py-3">
                    <div className="flex items-center gap-2">
                      <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
                      <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
                      <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
                      <span className="ml-2 text-xs font-medium text-slate-500">
                        ResuMate AI Workspace — Interface Preview
                      </span>
                    </div>
                    <Badge variant="navy">Sample Diagnostic View</Badge>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 p-6">
                    <div className="lg:col-span-5 flex flex-col justify-between rounded-xl border border-slate-200/90 bg-slate-50/60 p-5">
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                          Overall Readiness Score
                        </p>
                        <div className="mt-2 flex items-baseline gap-2">
                          <span className="text-4xl font-bold tracking-tight text-navy-900">87</span>
                          <span className="text-sm font-medium text-slate-500">/ 100</span>
                        </div>
                        <p className="mt-2 text-xs text-slate-600 leading-relaxed">
                          Strong formatting and technical clarity. Add two quantified delivery
                          metrics to strengthen senior-level impact.
                        </p>
                      </div>

                      <div className="mt-5 space-y-2.5 border-t border-slate-200 pt-4 text-xs">
                        <div className="flex items-center justify-between">
                          <span className="text-slate-600">Target Role Alignment</span>
                          <span className="font-semibold text-navy-900">Full-Stack Engineer</span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-slate-600">ATS Parser Checks</span>
                          <span className="font-semibold text-emerald-700">11 / 12 Passed</span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-slate-600">Keyword Coverage</span>
                          <span className="font-semibold text-blue-700">84% Matched</span>
                        </div>
                      </div>
                    </div>

                    <div className="lg:col-span-7 rounded-xl border border-slate-200/90 bg-white p-5">
                      <div className="flex items-center justify-between mb-3">
                        <div>
                          <h3 className="text-sm font-semibold text-slate-900">
                            Dimension Breakdown
                          </h3>
                          <p className="text-xs text-slate-500">
                            Illustrative diagnostic metrics across key evaluation criteria
                          </p>
                        </div>
                      </div>
                      <div className="h-52 w-full">
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart
                            data={PREVIEW_SCORES}
                            margin={{ top: 8, right: 8, left: -20, bottom: 0 }}
                          >
                            <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                            <XAxis
                              dataKey="metric"
                              tick={{ fill: '#475569', fontSize: 12 }}
                              axisLine={{ stroke: '#E2E8F0' }}
                              tickLine={false}
                            />
                            <YAxis
                              domain={[0, 100]}
                              tick={{ fill: '#64748B', fontSize: 11 }}
                              axisLine={false}
                              tickLine={false}
                            />
                            <Tooltip
                              contentStyle={{
                                backgroundColor: '#FFFFFF',
                                borderColor: '#E2E8F0',
                                borderRadius: '8px',
                                fontSize: '12px',
                              }}
                            />
                            <Bar dataKey="score" fill="#102A43" radius={[6, 6, 0, 0]} barSize={32} />
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Features Section */}
        <section id="features" className="py-16 sm:py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-wider text-blue-700">
                Capabilities
              </p>
              <h2 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                Everything required to refine and target your resume
              </h2>
              <p className="mt-3 text-base text-slate-600">
                Built around the real criteria recruiters and automated screening systems evaluate.
              </p>
            </div>

            <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {FEATURES.map((feature) => {
                const Icon = feature.icon;
                return (
                  <Card
                    key={feature.title}
                    className="transition-shadow duration-150 hover:shadow-card-hover"
                  >
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50 text-navy-900 border border-blue-100">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <h3 className="mt-4 text-base font-semibold text-slate-900">{feature.title}</h3>
                    <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                      {feature.description}
                    </p>
                  </Card>
                );
              })}
            </div>
          </div>
        </section>

        {/* How It Works Section */}
        <section id="how-it-works" className="bg-white border-y border-slate-200/80 py-16 sm:py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-wider text-blue-700">
                Workflow
              </p>
              <h2 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                From raw draft to interview-ready application
              </h2>
              <p className="mt-3 text-base text-slate-600">
                A clear three-step workflow designed to eliminate guesswork before you apply.
              </p>
            </div>

            <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
              {HOW_IT_WORKS.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.step}
                    className="rounded-xl border border-slate-200 bg-slate-50/50 p-6"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold tracking-wider text-blue-700">
                        STEP {item.step}
                      </span>
                      <Icon className="h-5 w-5 text-navy-800" aria-hidden="true" />
                    </div>
                    <h3 className="mt-4 text-base font-semibold text-slate-900">{item.title}</h3>
                    <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                      {item.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Benefits for Students and Professionals */}
        <section id="benefits" className="py-16 sm:py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-wider text-blue-700">
                Who It Helps
              </p>
              <h2 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                Tailored guidance at every career stage
              </h2>
            </div>

            <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-2">
              <Card className="p-7">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-navy-900 text-white">
                    <GraduationCap className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold text-slate-900">
                      For Students &amp; Early-Career Candidates
                    </h3>
                    <p className="text-xs text-slate-500">Internships, co-ops, and graduate roles</p>
                  </div>
                </div>
                <ul className="mt-5 space-y-3 text-sm text-slate-600">
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="h-4 w-4 text-blue-700 shrink-0 mt-0.5" />
                    <span>
                      Translate academic coursework, capstones, and labs into clear achievement
                      statements.
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="h-4 w-4 text-blue-700 shrink-0 mt-0.5" />
                    <span>
                      Catch formatting mistakes that break automated campus and enterprise ATS
                      parsers.
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="h-4 w-4 text-blue-700 shrink-0 mt-0.5" />
                    <span>
                      Identify missing foundational keywords before submitting internship
                      applications.
                    </span>
                  </li>
                </ul>
              </Card>

              <Card className="p-7">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-700 text-white">
                    <Briefcase className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold text-slate-900">
                      For Experienced Professionals
                    </h3>
                    <p className="text-xs text-slate-500">
                      Senior roles, leadership tracks, and career pivots
                    </p>
                  </div>
                </div>
                <ul className="mt-5 space-y-3 text-sm text-slate-600">
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="h-4 w-4 text-blue-700 shrink-0 mt-0.5" />
                    <span>
                      Highlight measurable business outcomes, ownership scope, and cross-functional
                      impact.
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="h-4 w-4 text-blue-700 shrink-0 mt-0.5" />
                    <span>
                      Benchmark resume alignment quickly against specific senior job descriptions.
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="h-4 w-4 text-blue-700 shrink-0 mt-0.5" />
                    <span>
                      Maintain clean, role-tailored versions for multiple target positions in one
                      place.
                    </span>
                  </li>
                </ul>
              </Card>
            </div>
          </div>
        </section>

        {/* FAQ Section */}
        <section id="faq" className="bg-white border-t border-slate-200/80 py-16 sm:py-20">
          <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
            <div className="text-center">
              <p className="text-xs font-semibold uppercase tracking-wider text-blue-700">FAQ</p>
              <h2 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                Common questions
              </h2>
            </div>

            <div className="mt-10 divide-y divide-slate-200 border border-slate-200 rounded-xl bg-white">
              {FAQS.map((faq, index) => {
                const isOpen = openFaqIndex === index;
                return (
                  <div key={faq.question} className="px-5 py-4">
                    <button
                      type="button"
                      onClick={() => setOpenFaqIndex(isOpen ? -1 : index)}
                      className="flex w-full items-center justify-between gap-4 text-left"
                      aria-expanded={isOpen}
                    >
                      <span className="text-sm font-semibold text-slate-900">{faq.question}</span>
                      <ChevronDown
                        className={`h-4 w-4 shrink-0 text-slate-500 transition-transform duration-150 ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                        aria-hidden="true"
                      />
                    </button>
                    {isOpen && (
                      <p className="mt-2.5 text-sm text-slate-600 leading-relaxed">{faq.answer}</p>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="mt-12 rounded-2xl border border-slate-200 bg-slate-50 p-8 text-center">
              <h3 className="text-xl font-bold text-slate-900">
                Ready to structure your next career move?
              </h3>
              <p className="mt-2 text-sm text-slate-600">
                Create your ResuMate AI workspace in under a minute.
              </p>
              <div className="mt-5 flex flex-col sm:flex-row justify-center gap-3">
                <Link to={primaryHref}>
                  <Button variant="primary" size="lg">
                    Get Started
                  </Button>
                </Link>
                <Link to={analyzeHref} state={analyzeState}>
                  <Button variant="secondary" size="lg">
                    Analyze My Resume
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}

