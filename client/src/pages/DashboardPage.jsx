import {
  Activity,
  ArrowUpRight,
  Briefcase,
  CheckCircle2,
  Clock,
  FileSpreadsheet,
  FileText,
  FolderOpen,
  Layers,
  SearchCheck,
  Sparkles,
  UploadCloud,
  Wand2,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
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
import { Button } from '../components/common/Button';
import { Card, CardHeader } from '../components/common/Card';
import { EmptyState } from '../components/common/EmptyState';
import { DashboardSkeleton } from '../components/common/Skeleton';
import { useAuth } from '../context/AuthContext';
import { getLatestImprovement, getMatchHistory } from '../services/matchService';
import { listRecentAnalyses, listResumes } from '../services/resumeService';
import { gsap, prefersReducedMotion, useGSAP } from '../utils/gsapConfig';

const EMPTY_DIMENSION_PLACEHOLDERS = [
  { dimension: 'Summary', score: 0 },
  { dimension: 'Skills', score: 0 },
  { dimension: 'Experience', score: 0 },
  { dimension: 'Education', score: 0 },
  { dimension: 'Projects', score: 0 },
];

const QUICK_ACTIONS = [
  {
    label: 'Upload Resume',
    description: 'Import PDF or DOCX',
    to: '/dashboard/upload',
    icon: UploadCloud,
  },
  {
    label: 'Resume Builder',
    description: 'Create & export A4 PDF',
    to: '/dashboard/builder',
    icon: FileSpreadsheet,
  },
  {
    label: 'Analyze Resume',
    description: 'Inspect ATS & clarity',
    to: '/dashboard/analysis',
    icon: SearchCheck,
  },
  {
    label: 'Job Matcher',
    description: 'Match & skill gaps',
    to: '/dashboard/job-matcher',
    icon: Briefcase,
  },
];

function formatDate(dateValue) {
  if (!dateValue) return 'Just now';
  return new Date(dateValue).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function DashboardPage() {
  const { user } = useAuth();
  const dashRef = useRef(null);
  const [resumes, setResumes] = useState([]);
  const [recentAnalyses, setRecentAnalyses] = useState([]);
  const [recentMatches, setRecentMatches] = useState([]);
  const [latestImprovement, setLatestImprovement] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  useGSAP(
    () => {
      if (isLoading || prefersReducedMotion()) return;
      gsap.from('.dash-animate', {
        y: 14,
        opacity: 0,
        duration: 0.42,
        stagger: 0.05,
        ease: 'power3.out',
      });
    },
    { scope: dashRef, dependencies: [isLoading] }
  );

  useEffect(() => {
    let active = true;
    async function loadDashboardData() {
      try {
        const [resumeItems, analysisItems, matchItems, improvementItem] = await Promise.all([
          listResumes(),
          listRecentAnalyses(10),
          getMatchHistory(5),
          getLatestImprovement(),
        ]);
        if (active) {
          setResumes(resumeItems);
          setRecentAnalyses(analysisItems);
          setRecentMatches(matchItems);
          setLatestImprovement(improvementItem);
        }
      } catch {
        // Keep dashboard resilient even if an individual fetch fails
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    }
    loadDashboardData();
    return () => {
      active = false;
    };
  }, []);

  const firstName = user?.name?.split(' ')[0] || 'there';
  const targetRole = user?.profile?.targetRole;
  const latestAnalysis = recentAnalyses[0] || null;
  const latestMatch = recentMatches[0] || null;

  const totalResumesAnalyzed = useMemo(() => {
    const analyzedIds = new Set(
      recentAnalyses.map((a) => a.resume?._id || a.resume).filter(Boolean)
    );
    const resumeFlaggedCount = resumes.filter((r) => Boolean(r.latestAnalysis)).length;
    return Math.max(analyzedIds.size, resumeFlaggedCount);
  }, [recentAnalyses, resumes]);

  const chartData = useMemo(() => {
    if (!latestAnalysis?.sectionScores) return EMPTY_DIMENSION_PLACEHOLDERS;
    return [
      { dimension: 'Summary', score: latestAnalysis.sectionScores.summary ?? 0 },
      { dimension: 'Skills', score: latestAnalysis.sectionScores.skills ?? 0 },
      { dimension: 'Experience', score: latestAnalysis.sectionScores.experience ?? 0 },
      { dimension: 'Education', score: latestAnalysis.sectionScores.education ?? 0 },
      { dimension: 'Projects', score: latestAnalysis.sectionScores.projects ?? 0 },
    ];
  }, [latestAnalysis]);

  const skillGap = latestMatch?.skillGapAnalysis || null;

  return (
    <div ref={dashRef} className="space-y-6">
      {/* Welcome Banner */}
      <Card className="p-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-baseline gap-2.5">
              <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
                Welcome back, {firstName}
              </h2>
              {targetRole && (
                <span className="text-xs font-medium text-blue-700">
                  Target: {targetRole}
                </span>
              )}
            </div>
            <p className="text-sm text-slate-600 max-w-2xl">
              {resumes.length > 0
                ? 'Track your resume quality scores, job alignment reports, and A4 PDF drafts from one workspace.'
                : 'Your career workspace is ready. Upload an existing resume or create one from scratch in the Resume Builder.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Link to="/dashboard/builder">
              <Button variant="secondary" size="md">
                <FileSpreadsheet className="h-4 w-4" aria-hidden="true" />
                <span>Create Resume</span>
              </Button>
            </Link>
            <Link to="/dashboard/upload">
              <Button variant="primary" size="md">
                <UploadCloud className="h-4 w-4" aria-hidden="true" />
                <span>Upload Resume</span>
              </Button>
            </Link>
          </div>
        </div>
      </Card>

      {/* Quick Actions */}
      <section aria-label="Quick actions">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {QUICK_ACTIONS.map((action) => {
            const Icon = action.icon;
            return (
              <Link
                key={action.to}
                to={action.to}
                className="dash-animate group rounded-xl border border-slate-200/90 bg-white p-4 shadow-card transition-all duration-150 hover:border-navy-300 hover:shadow-card-hover"
              >
                <div className="flex items-start justify-between">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-100 text-navy-900 group-hover:bg-blue-50 group-hover:text-blue-700 transition-colors">
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <ArrowUpRight
                    className="h-4 w-4 text-slate-400 group-hover:text-navy-900 transition-colors"
                    aria-hidden="true"
                  />
                </div>
                <p className="mt-3 text-sm font-semibold text-slate-900">{action.label}</p>
                <p className="mt-0.5 text-xs text-slate-500">{action.description}</p>
              </Link>
            );
          })}
        </div>
      </section>

      {isLoading ? (
        <DashboardSkeleton />
      ) : (
        <>
          {/* KPI Summary Strip */}
          <section aria-label="Workspace metrics" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Card className="dash-animate p-5">
              <p className="text-xs font-medium text-slate-500">Saved Resumes</p>
              <p className="mt-1.5 text-2xl font-bold text-slate-900">{resumes.length}</p>
              <p className="mt-1 text-xs text-slate-500">
                <Link to="/dashboard/resumes" className="text-blue-700 font-medium hover:underline">
                  Manage repository →
                </Link>
              </p>
            </Card>

            <Card className="dash-animate p-5">
              <p className="text-xs font-medium text-slate-500">Total Resumes Analyzed</p>
              <p className="mt-1.5 text-2xl font-bold text-slate-900">{totalResumesAnalyzed}</p>
              <p className="mt-1 text-xs text-slate-500">
                {recentAnalyses.length} completed report{recentAnalyses.length === 1 ? '' : 's'}
              </p>
            </Card>

            <Card className="dash-animate p-5">
              <p className="text-xs font-medium text-slate-500">Latest Resume Quality Score</p>
              <p className="mt-1.5 text-2xl font-bold text-navy-900">
                {latestAnalysis ? `${latestAnalysis.overallScore} / 100` : '--'}
              </p>
              <p className="mt-1 text-xs text-slate-500 truncate">
                {latestAnalysis?.resume?.title || 'No analysis completed yet'}
              </p>
            </Card>

            <Card className="dash-animate p-5">
              <p className="text-xs font-medium text-slate-500">Latest Job Compatibility Score</p>
              <p className="mt-1.5 text-2xl font-bold text-blue-700">
                {latestMatch ? `${latestMatch.matchScore} / 100` : '--'}
              </p>
              <p className="mt-1 text-xs text-slate-500 truncate">
                {latestMatch?.jobDescription?.title || 'No job match recorded yet'}
              </p>
            </Card>
          </section>

          {/* Row 1: Saved Resumes + Analysis Overview Chart */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <Card className="lg:col-span-5 flex flex-col justify-between">
              <CardHeader
                title="Saved Resumes"
                subtitle="Your latest uploaded and builder resumes"
                action={
                  <Link
                    to="/dashboard/resumes"
                    className="text-xs font-semibold text-blue-700 hover:text-blue-800"
                  >
                    View All
                  </Link>
                }
              />

              <div className="mt-4 flex-1">
                {resumes.length > 0 ? (
                  <div className="divide-y divide-slate-100">
                    {resumes.slice(0, 4).map((resume) => (
                      <div
                        key={resume._id}
                        className="py-3 flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-slate-900 truncate">
                            {resume.title}
                          </p>
                          <p className="text-xs text-slate-500">
                            {resume.fileType?.toUpperCase()} • {formatDate(resume.updatedAt || resume.createdAt)}
                          </p>
                        </div>
                        <div className="flex items-center gap-2.5 shrink-0">
                          {resume.latestAnalysis?.overallScore != null && (
                            <span className="text-xs font-semibold text-emerald-700 tabular-nums">
                              {resume.latestAnalysis.overallScore}/100
                            </span>
                          )}
                          <Link to={`/dashboard/builder?resumeId=${resume._id}`}>
                            <Button variant="secondary" size="sm">
                              Edit
                            </Button>
                          </Link>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <EmptyState
                    compact
                    icon={FolderOpen}
                    title="No saved resumes yet"
                    description="Upload a PDF/DOCX or draft a new A4 resume in the builder."
                    action={
                      <Link to="/dashboard/builder">
                        <Button variant="secondary" size="sm">
                          Open Resume Builder
                        </Button>
                      </Link>
                    }
                  />
                )}
              </div>
            </Card>

            <Card className="lg:col-span-7">
              <CardHeader
                title="Latest Resume Quality Breakdown"
                subtitle="Section scores across summary, skills, experience, education, and projects"
                action={
                  latestAnalysis ? (
                    <Link
                      to={`/dashboard/analysis/${latestAnalysis._id}`}
                      className="text-xs font-semibold text-blue-700 hover:text-blue-800"
                    >
                      Open Full Report
                    </Link>
                  ) : null
                }
              />

              <div className="mt-5 h-56 w-full rounded-xl border border-slate-100 bg-slate-50/50 p-3">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={chartData}
                    margin={{ top: 10, right: 12, left: -20, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                    <XAxis
                      dataKey="dimension"
                      tick={{ fill: '#64748B', fontSize: 12 }}
                      axisLine={{ stroke: '#E2E8F0' }}
                      tickLine={false}
                    />
                    <YAxis
                      domain={[0, 100]}
                      tick={{ fill: '#94A3B8', fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    {latestAnalysis && (
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#FFFFFF',
                          borderColor: '#E2E8F0',
                          borderRadius: '8px',
                          fontSize: '12px',
                        }}
                      />
                    )}
                    <Bar
                      dataKey="score"
                      fill={latestAnalysis ? '#102A43' : '#CBD5E1'}
                      radius={[6, 6, 0, 0]}
                      barSize={32}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>
          </div>

          {/* Row 2: Recent Analyses + Resume Improvement History */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader
                title="Recent Analyses"
                subtitle="Reopen any saved AI & ATS evaluation"
                action={
                  <Link
                    to="/dashboard/analysis"
                    className="text-xs font-semibold text-blue-700 hover:text-blue-800"
                  >
                    Open Analysis View
                  </Link>
                }
              />
              <div className="mt-4">
                {recentAnalyses.length > 0 ? (
                  <div className="divide-y divide-slate-100">
                    {recentAnalyses.slice(0, 4).map((item) => (
                      <Link
                        key={item._id}
                        to={`/dashboard/analysis/${item._id}`}
                        className="py-3 flex items-center justify-between gap-3 hover:bg-slate-50/70 rounded-lg px-2 transition-colors"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-slate-900 truncate">
                            {item.resume?.title || 'Resume Report'}
                          </p>
                          <p className="text-xs text-slate-500">
                            {formatDate(item.createdAt)} • ATS {item.atsEvaluation?.score ?? '--'}/100
                          </p>
                        </div>
                        <span className="text-xs font-semibold text-blue-700 tabular-nums shrink-0">
                          {item.overallScore} / 100
                        </span>
                      </Link>
                    ))}
                  </div>
                ) : (
                  <EmptyState
                    compact
                    icon={FileText}
                    title="No analyses recorded yet"
                    description="Upload or build a resume and run an AI evaluation to see results here."
                  />
                )}
              </div>
            </Card>

            <Card className="flex flex-col justify-between">
              <CardHeader
                title="Resume Improvement History"
                subtitle="Most recent fact-grounded rewrite session"
                action={
                  <Link
                    to="/dashboard/improve"
                    className="text-xs font-semibold text-blue-700 hover:text-blue-800"
                  >
                    Open AI Improver
                  </Link>
                }
              />

              <div className="mt-4 flex-1">
                {latestImprovement ? (
                  <div className="space-y-4">
                    <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-sm font-semibold text-slate-900">
                          {latestImprovement.resume?.title || 'Improved Resume'}
                        </p>
                        <span
                          className={`text-xs font-medium ${
                            latestImprovement.appliedSections?.length > 0
                              ? 'text-emerald-700'
                              : 'text-blue-700'
                          }`}
                        >
                          {latestImprovement.appliedSections?.length > 0
                            ? `${latestImprovement.appliedSections.length} section(s) applied`
                            : 'Ready to apply'}
                        </span>
                      </div>
                      {latestImprovement.summaryImprovement?.improved && (
                        <p className="text-xs text-slate-600 line-clamp-3 leading-relaxed">
                          {latestImprovement.summaryImprovement.improved}
                        </p>
                      )}
                      <p className="text-[11px] text-slate-500">
                        Generated {formatDate(latestImprovement.createdAt)}
                      </p>
                    </div>

                    <Link to={`/dashboard/improve?resumeId=${latestImprovement.resume?._id || ''}`}>
                      <Button variant="secondary" className="w-full">
                        Review &amp; Apply Changes
                      </Button>
                    </Link>
                  </div>
                ) : (
                  <EmptyState
                    compact
                    icon={Wand2}
                    title="No improvement sessions yet"
                    description="Generate side-by-side summary, experience, project, and skill refinements."
                    action={
                      <Link to="/dashboard/improve">
                        <Button variant="secondary" size="sm">
                          Open AI Improver
                        </Button>
                      </Link>
                    }
                  />
                )}
              </div>
            </Card>
          </div>

          {/* Row 3: Skill Gap Overview + Recent Activity */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <Card className="lg:col-span-7">
              <CardHeader
                title="Skill Gap Overview"
                subtitle={
                  latestMatch
                    ? `Latest job match: ${latestMatch.jobDescription?.title || 'Target Role'}`
                    : 'Run a job match to inspect existing and missing skills'
                }
                action={
                  latestMatch ? (
                    <Link
                      to={`/dashboard/job-matcher?reportId=${latestMatch._id}`}
                      className="text-xs font-semibold text-blue-700 hover:text-blue-800"
                    >
                      Open Match Report
                    </Link>
                  ) : null
                }
              />

              <div className="mt-5">
                {skillGap ? (
                  <div className="space-y-4">
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3">
                        <p className="text-[11px] font-medium text-slate-500">Existing</p>
                        <p className="mt-1 text-xl font-bold text-navy-900">
                          {skillGap.existingSkills?.length || 0}
                        </p>
                      </div>
                      <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3">
                        <p className="text-[11px] font-medium text-slate-500">Partial</p>
                        <p className="mt-1 text-xl font-bold text-blue-700">
                          {skillGap.partiallyDemonstratedSkills?.length || 0}
                        </p>
                      </div>
                      <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3">
                        <p className="text-[11px] font-medium text-slate-500">Missing</p>
                        <p className="mt-1 text-xl font-bold text-amber-600">
                          {skillGap.missingSkillsDetailed?.length || 0}
                        </p>
                      </div>
                      <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3">
                        <p className="text-[11px] font-medium text-slate-500">Recommended</p>
                        <p className="mt-1 text-xl font-bold text-slate-900">
                          {skillGap.recommendedSkills?.length || 0}
                        </p>
                      </div>
                    </div>

                    {(skillGap.missingSkillsDetailed || []).length > 0 ? (
                      <div className="space-y-2">
                        {skillGap.missingSkillsDetailed.slice(0, 3).map((item) => (
                          <div
                            key={item.skill}
                            className="rounded-lg border border-slate-200/80 bg-slate-50/60 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                          >
                            <div className="min-w-0">
                              <p className="text-xs font-semibold text-slate-900">{item.skill}</p>
                              <p className="text-xs text-slate-600 truncate">{item.whatToLearn}</p>
                            </div>
                            <span
                              className={`text-xs font-semibold capitalize shrink-0 ${
                                item.priority === 'high' ? 'text-amber-700' : 'text-blue-700'
                              }`}
                            >
                              {item.priority}
                            </span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800">
                        <CheckCircle2 className="h-4 w-4 shrink-0" />
                        <span>No critical skill gaps detected for your latest matched role.</span>
                      </div>
                    )}
                  </div>
                ) : (
                  <EmptyState
                    compact
                    icon={Layers}
                    title="Skill gap overview will appear after matching a job"
                    description="Compare your resume against a job posting in Job Matcher to uncover gaps."
                  />
                )}
              </div>
            </Card>

            <Card className="lg:col-span-5">
              <CardHeader
                title="Recent Activity"
                subtitle="Latest workspace events"
                action={<Activity className="h-4 w-4 text-slate-400" aria-hidden="true" />}
              />

              <div className="mt-5 space-y-3">
                {latestMatch && (
                  <div className="flex items-start gap-3 rounded-lg border border-slate-200/80 bg-slate-50/70 p-3">
                    <Briefcase className="h-4 w-4 text-blue-700 shrink-0 mt-0.5" />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-slate-900 truncate">
                        Matched {latestMatch.jobDescription?.title || 'Target Role'}
                      </p>
                      <p className="text-xs text-slate-500">
                        Score {latestMatch.matchScore}/100 • {formatDate(latestMatch.createdAt)}
                      </p>
                    </div>
                  </div>
                )}

                {latestImprovement && (
                  <div className="flex items-start gap-3 rounded-lg border border-slate-200/80 bg-slate-50/70 p-3">
                    <Wand2 className="h-4 w-4 text-navy-900 shrink-0 mt-0.5" />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-slate-900 truncate">
                        Improved {latestImprovement.resume?.title || 'resume'}
                      </p>
                      <p className="text-xs text-slate-500">
                        {formatDate(latestImprovement.createdAt)}
                      </p>
                    </div>
                  </div>
                )}

                {latestAnalysis && (
                  <div className="flex items-start gap-3 rounded-lg border border-slate-200/80 bg-slate-50/70 p-3">
                    <Sparkles className="h-4 w-4 text-blue-700 shrink-0 mt-0.5" />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-slate-900 truncate">
                        Analyzed {latestAnalysis.resume?.title || 'resume'}
                      </p>
                      <p className="text-xs text-slate-500">
                        Score {latestAnalysis.overallScore}/100 •{' '}
                        {formatDate(latestAnalysis.createdAt)}
                      </p>
                    </div>
                  </div>
                )}

                <div className="flex items-start gap-3 rounded-lg border border-slate-200/80 bg-slate-50/70 p-3">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-slate-900">Workspace account active</p>
                    <p className="text-xs text-slate-500">Created {formatDate(user?.createdAt)}</p>
                  </div>
                </div>

                {user?.lastLoginAt && (
                  <div className="flex items-start gap-3 rounded-lg border border-slate-200/80 bg-slate-50/70 p-3">
                    <Clock className="h-4 w-4 text-blue-700 shrink-0 mt-0.5" />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-slate-900">
                        Latest authenticated session
                      </p>
                      <p className="text-xs text-slate-500">{formatDate(user.lastLoginAt)}</p>
                    </div>
                  </div>
                )}
              </div>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
