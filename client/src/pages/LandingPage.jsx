import {
  ArrowRight,
  Check,
  ChevronDown,
  FileText,
  Target,
  Wand2,
} from 'lucide-react';
import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '../components/common/Button';
import { Footer } from '../components/layout/Footer';
import { Navbar } from '../components/layout/Navbar';
import { useAuth } from '../context/AuthContext';
import { hasRegisteredOnDevice } from '../services/api';
import {
  gsap,
  prefersReducedMotion,
  SplitText,
  useGSAP,
} from '../utils/gsapConfig';

const PILLARS = [
  {
    icon: FileText,
    title: 'Clear resume diagnostics',
    description:
      'Audit formatting, section completeness, and bullet clarity with transparent rules and grounded AI feedback—no invented achievements.',
  },
  {
    icon: Target,
    title: 'Job-specific skill gaps',
    description:
      'Compare your resume against any job description to spot missing capabilities, equivalent terminology, and practical project ideas.',
  },
  {
    icon: Wand2,
    title: 'Clean A4 builder & PDF export',
    description:
      'Edit sections, choose from Modern, Minimal ATS, or Student templates, and download a crisp text-selectable A4 PDF.',
  },
];

const WORKFLOW_STEPS = [
  {
    number: '1',
    title: 'Upload a PDF/DOCX or start in the builder',
    description:
      'Your resume is parsed in memory into structured sections—contact info, summary, experience, education, skills, and projects.',
  },
  {
    number: '2',
    title: 'Inspect scores and compare against a target role',
    description:
      'Review rule-based ATS checks alongside job description matching to see exactly what aligns and what needs work.',
  },
  {
    number: '3',
    title: 'Refine wording and export an A4 PDF',
    description:
      'Review side-by-side rewrite suggestions, apply edits directly to your resume, and export a clean PDF ready to submit.',
  },
];

const FAQS = [
  {
    question: 'Who is ResuMate AI built for?',
    answer:
      'Students preparing for internships or graduate roles, career switchers aligning transferable skills, and experienced engineers or professionals tailoring resumes for specific openings.',
  },
  {
    question: 'Does the AI invent metrics or fake experience?',
    answer:
      'No. Rewrites and summaries are strictly grounded in the facts already present in your resume. Where numbers are missing, suggestions point out what to quantify rather than fabricating figures.',
  },
  {
    question: 'Do your ATS or match scores guarantee interviews?',
    answer:
      'No. Both scores are transparent, application-generated quality and keyword alignment assessments designed to guide your edits—not predictions of employer hiring decisions.',
  },
  {
    question: 'Can I delete my resumes or account anytime?',
    answer:
      'Yes. You can delete individual resumes (along with all linked analysis and match reports) or permanently delete your entire account from Profile Settings.',
  },
];

export function LandingPage() {
  const { isAuthenticated } = useAuth();
  const pageRef = useRef(null);
  const [previewTab, setPreviewTab] = useState('audit');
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

  useGSAP(
    () => {
      if (prefersReducedMotion()) return;

      // Hero SplitText headline + staggered entrance
      const splitHeadline = new SplitText('.hero-title', { type: 'words' });
      const heroTl = gsap.timeline({ defaults: { ease: 'power3.out' } });

      heroTl
        .from(splitHeadline.words, {
          y: 18,
          opacity: 0,
          duration: 0.55,
          stagger: 0.035,
        })
        .from(
          '.hero-stagger',
          {
            y: 16,
            opacity: 0,
            duration: 0.5,
            stagger: 0.08,
          },
          '-=0.3'
        )
        .from(
          '.hero-preview-card',
          {
            y: 24,
            opacity: 0,
            duration: 0.65,
          },
          '-=0.4'
        );

      // ScrollTrigger section reveals
      gsap.from('.pillar-card', {
        y: 22,
        opacity: 0,
        duration: 0.55,
        stagger: 0.1,
        ease: 'power3.out',
        scrollTrigger: {
          trigger: '#features',
          start: 'top 82%',
          once: true,
        },
      });

      gsap.from('.workflow-row', {
        x: -16,
        opacity: 0,
        duration: 0.5,
        stagger: 0.12,
        ease: 'power3.out',
        scrollTrigger: {
          trigger: '#how-it-works',
          start: 'top 82%',
          once: true,
        },
      });

      gsap.from('.audience-card', {
        y: 22,
        opacity: 0,
        duration: 0.55,
        stagger: 0.12,
        ease: 'power3.out',
        scrollTrigger: {
          trigger: '#benefits',
          start: 'top 84%',
          once: true,
        },
      });

      gsap.from('.faq-reveal', {
        y: 20,
        opacity: 0,
        duration: 0.55,
        ease: 'power3.out',
        scrollTrigger: {
          trigger: '#faq',
          start: 'top 84%',
          once: true,
        },
      });
    },
    { scope: pageRef }
  );

  // Smooth transition when toggling the workspace preview tabs
  useGSAP(
    () => {
      if (prefersReducedMotion()) return;

      gsap.fromTo(
        '.preview-panel',
        { opacity: 0, y: 8 },
        { opacity: 1, y: 0, duration: 0.28, ease: 'power2.out' }
      );

      if (previewTab === 'audit') {
        gsap.from('.audit-bar-fill', {
          scaleX: 0,
          transformOrigin: 'left center',
          duration: 0.55,
          stagger: 0.06,
          ease: 'power3.out',
        });
      }
    },
    { scope: pageRef, dependencies: [previewTab] }
  );

  return (
    <div ref={pageRef} className="min-h-screen flex flex-col bg-white text-slate-900">
      <Navbar />

      <main className="flex-1">
        {/* Clean Editorial Split Hero */}
        <section className="border-b border-slate-200/80 bg-white">
          <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
            <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
              <div className="lg:col-span-6 space-y-6">
                <h1 className="hero-title text-3xl font-bold tracking-tight text-slate-900 sm:text-5xl leading-[1.12]">
                  Build better resumes. Target the right roles.
                </h1>
                <p className="hero-stagger text-base sm:text-lg text-slate-600 leading-relaxed max-w-xl">
                  ResuMate AI checks your resume structure, highlights real skill gaps against job
                  descriptions, and exports clean A4 PDFs—without fabricating your experience.
                </p>

                <div className="hero-stagger flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-1">
                  <Link to={primaryHref}>
                    <Button variant="primary" size="lg" className="w-full sm:w-auto">
                      <span>Get Started</span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Button>
                  </Link>
                  <Link to={analyzeHref} state={analyzeState}>
                    <Button variant="secondary" size="lg" className="w-full sm:w-auto">
                      Analyze My Resume
                    </Button>
                  </Link>
                </div>

                <p className="hero-stagger text-xs text-slate-500">
                  Supports PDF &amp; DOCX uploads · 3 ATS-friendly A4 templates · Free account setup
                </p>
              </div>

              {/* Interactive Workspace Preview */}
              <div className="hero-preview-card lg:col-span-6">
                <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3 sm:p-4">
                  <div className="rounded-xl border border-slate-200 bg-white overflow-hidden shadow-card">
                    <div className="flex items-center justify-between border-b border-slate-200 px-4 py-2.5 bg-slate-50/60">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setPreviewTab('audit')}
                          className={`rounded-md px-3 py-1 text-xs font-medium transition-colors ${
                            previewTab === 'audit'
                              ? 'bg-navy-900 text-white'
                              : 'text-slate-600 hover:bg-slate-200/60'
                          }`}
                        >
                          Resume Audit
                        </button>
                        <button
                          type="button"
                          onClick={() => setPreviewTab('match')}
                          className={`rounded-md px-3 py-1 text-xs font-medium transition-colors ${
                            previewTab === 'match'
                              ? 'bg-navy-900 text-white'
                              : 'text-slate-600 hover:bg-slate-200/60'
                          }`}
                        >
                          Job Match
                        </button>
                      </div>
                      <span className="text-[11px] font-medium text-slate-400">Workspace preview</span>
                    </div>

                    {previewTab === 'audit' ? (
                      <div className="preview-panel p-5 space-y-5">
                        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                          <div>
                            <p className="text-xs text-slate-500">Resume Quality Score</p>
                            <p className="mt-0.5 text-2xl font-bold text-navy-900">
                              84 <span className="text-sm font-normal text-slate-400">/ 100</span>
                            </p>
                          </div>
                          <div className="text-right">
                            <p className="text-xs text-slate-500">ATS Formatting Rules</p>
                            <p className="mt-0.5 text-sm font-semibold text-emerald-700">
                              6 of 7 passed
                            </p>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-3 text-xs">
                          {[
                            { label: 'Summary', score: 82 },
                            { label: 'Skills', score: 88 },
                            { label: 'Experience', score: 85 },
                            { label: 'Projects', score: 79 },
                          ].map((row) => (
                            <div key={row.label} className="space-y-1">
                              <div className="flex justify-between text-slate-700">
                                <span>{row.label}</span>
                                <span className="font-semibold">{row.score}%</span>
                              </div>
                              <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                                <div
                                  className="audit-bar-fill h-full rounded-full bg-navy-900"
                                  style={{ width: `${row.score}%` }}
                                />
                              </div>
                            </div>
                          ))}
                        </div>

                        <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5 space-y-1.5 text-xs">
                          <p className="font-semibold text-slate-800">Suggested Bullet Refinement</p>
                          <p className="text-slate-500 line-through">
                            Worked on backend APIs and improved response times.
                          </p>
                          <p className="text-slate-800 font-medium">
                            Built Node.js REST endpoints and reduced median API latency by [X%].
                          </p>
                        </div>
                      </div>
                    ) : (
                      <div className="preview-panel p-5 space-y-4">
                        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                          <div>
                            <p className="text-xs text-slate-500">Full-Stack Engineer Role</p>
                            <p className="mt-0.5 text-2xl font-bold text-blue-700">
                              81 <span className="text-sm font-normal text-slate-400">/ 100</span>
                            </p>
                          </div>
                          <div className="text-right">
                            <p className="text-xs text-slate-500">Keyword Coverage</p>
                            <p className="mt-0.5 text-sm font-semibold text-slate-900">86% matched</p>
                          </div>
                        </div>

                        <div className="space-y-2 text-xs">
                          <p className="font-semibold text-slate-700">Matched Skills</p>
                          <div className="flex flex-wrap gap-1.5">
                            {['JavaScript', 'TypeScript', 'React', 'Node.js', 'PostgreSQL', 'CI/CD'].map(
                              (skill) => (
                                <span
                                  key={skill}
                                  className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 font-medium text-emerald-800"
                                >
                                  <Check className="h-3 w-3" />
                                  {skill}
                                </span>
                              )
                            )}
                          </div>
                        </div>

                        <div className="rounded-lg border border-amber-200/80 bg-amber-50/60 p-3.5 text-xs space-y-1">
                          <p className="font-semibold text-amber-900">Missing Skill: Docker</p>
                          <p className="text-amber-800">
                            Suggested project: Containerize an existing Node.js + PostgreSQL app with
                            a multi-stage Dockerfile.
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Simple 3-Column Capabilities */}
        <section id="features" className="py-16 sm:py-20 bg-slate-50/70 border-b border-slate-200/80">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-xl">
              <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                Built around what hiring teams actually check
              </h2>
              <p className="mt-2.5 text-sm sm:text-base text-slate-600">
                Practical tools for reviewing, tailoring, and exporting your resume without noise.
              </p>
            </div>

            <div className="mt-10 grid grid-cols-1 gap-8 md:grid-cols-3">
              {PILLARS.map((item) => {
                const Icon = item.icon;
                return (
                  <div key={item.title} className="pillar-card space-y-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-navy-900 shadow-xs">
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </div>
                    <h3 className="text-base font-semibold text-slate-900">{item.title}</h3>
                    <p className="text-sm text-slate-600 leading-relaxed">{item.description}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* How It Works */}
        <section id="how-it-works" className="py-16 sm:py-20 bg-white border-b border-slate-200/80">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-start">
              <div className="lg:col-span-4">
                <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                  How it works
                </h2>
                <p className="mt-2.5 text-sm sm:text-base text-slate-600">
                  Go from a rough draft to a tailored, ATS-ready A4 PDF in three steps.
                </p>
              </div>

              <div className="lg:col-span-8 divide-y divide-slate-200 border-y border-slate-200">
                {WORKFLOW_STEPS.map((step) => (
                  <div key={step.number} className="workflow-row py-5 flex items-start gap-5">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-navy-900 text-xs font-semibold text-white">
                      {step.number}
                    </span>
                    <div>
                      <h3 className="text-base font-semibold text-slate-900">{step.title}</h3>
                      <p className="mt-1 text-sm text-slate-600 leading-relaxed">
                        {step.description}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Students & Professionals */}
        <section id="benefits" className="py-16 sm:py-20 bg-slate-50/70 border-b border-slate-200/80">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <div className="audience-card rounded-xl border border-slate-200 bg-white p-7 transition-shadow duration-200 hover:shadow-card-hover">
                <p className="text-xs font-semibold uppercase tracking-wider text-blue-700">
                  Students &amp; Freshers
                </p>
                <h3 className="mt-2 text-lg font-semibold text-slate-900">
                  Present projects and academics clearly
                </h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                  Use the Student / Fresher A4 template to lead with education, GPA, and technical
                  projects while spotting missing internship keywords early.
                </p>
              </div>

              <div className="audience-card rounded-xl border border-slate-200 bg-white p-7 transition-shadow duration-200 hover:shadow-card-hover">
                <p className="text-xs font-semibold uppercase tracking-wider text-navy-900">
                  Working Professionals
                </p>
                <h3 className="mt-2 text-lg font-semibold text-slate-900">
                  Tailor fast for every application
                </h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                  Compare different job descriptions side by side, refine impact bullets without
                  invented metrics, and keep role-specific resume versions organized.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* FAQ + Simple Closing CTA */}
        <section id="faq" className="py-16 sm:py-20 bg-white">
          <div className="faq-reveal mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
            <h2 className="text-2xl font-bold tracking-tight text-slate-900 text-center">
              Frequently asked questions
            </h2>

            <div className="mt-8 divide-y divide-slate-200 border border-slate-200 rounded-xl bg-white">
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

            <div className="mt-14 text-center space-y-4">
              <h3 className="text-xl font-bold text-slate-900">
                Ready to review your resume?
              </h3>
              <div className="flex flex-col sm:flex-row justify-center gap-3">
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
