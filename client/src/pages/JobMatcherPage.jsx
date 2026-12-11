import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  BookOpen,
  Briefcase,
  CheckCircle2,
  Clock,
  FolderGit2,
  GitCompare,
  Info,
  Lightbulb,
  Sparkles,
  Trash2,
  UploadCloud,
  XCircle,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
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
import { Input } from '../components/common/Input';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import { extractApiError } from '../services/api';
import {
  deleteMatchReport,
  getMatchHistory,
  getMatchReport,
  runJobMatch,
} from '../services/matchService';
import { listResumes } from '../services/resumeService';

function getScoreBadge(score) {
  if (score >= 80) return { label: 'Strong Alignment', variant: 'emerald' };
  if (score >= 60) return { label: 'Moderate Alignment', variant: 'blue' };
  return { label: 'Low Alignment', variant: 'amber' };
}

function formatDate(value) {
  if (!value) return '';
  return new Date(value).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function JobMatcherPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [resumes, setResumes] = useState([]);
  const [history, setHistory] = useState([]);
  const [activeReport, setActiveReport] = useState(null);
  const [compareIds, setCompareIds] = useState([]);
  const [compareReports, setCompareReports] = useState([]);

  const [isLoadingPage, setIsLoadingPage] = useState(true);
  const [isMatching, setIsMatching] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState('');
  const [deletingId, setDeletingId] = useState('');
  const [activeGapTab, setActiveGapTab] = useState('missing');

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm({
    defaultValues: {
      resumeId: '',
      jobTitle: '',
      company: '',
      employmentType: 'full-time',
      jobDescriptionText: '',
    },
  });

  const loadInitialData = useCallback(async () => {
    setIsLoadingPage(true);
    setErrorMessage('');

    try {
      const [resumeList, matchHistory] = await Promise.all([
        listResumes(),
        getMatchHistory(25),
      ]);
      setResumes(resumeList);
      setHistory(matchHistory);

      if (resumeList[0]?._id) {
        setValue('resumeId', resumeList[0]._id);
      }

      const requestedMatchId = searchParams.get('reportId');
      if (requestedMatchId) {
        const report = await getMatchReport(requestedMatchId);
        setActiveReport(report);
      } else if (matchHistory[0]?._id) {
        const latest = await getMatchReport(matchHistory[0]._id);
        setActiveReport(latest);
      }
    } catch (error) {
      const parsed = extractApiError(error, 'Failed to load Job Matcher workspace.');
      setErrorMessage(parsed.message);
    } finally {
      setIsLoadingPage(false);
    }
  }, [searchParams, setValue]);

  useEffect(() => {
    loadInitialData();
  }, [loadInitialData]);

  const onSubmit = async (values) => {
    setIsMatching(true);
    setErrorMessage('');

    try {
      const report = await runJobMatch({
        resumeId: values.resumeId,
        jobTitle: values.jobTitle.trim(),
        company: values.company.trim(),
        employmentType: values.employmentType,
        jobDescriptionText: values.jobDescriptionText.trim(),
      });

      setActiveReport(report);
      const updatedHistory = await getMatchHistory(25);
      setHistory(updatedHistory);
    } catch (error) {
      const parsed = extractApiError(error, 'Failed to match resume against job description.');
      setErrorMessage(parsed.message);
    } finally {
      setIsMatching(false);
    }
  };

  const handleOpenReport = async (matchId) => {
    setErrorMessage('');
    try {
      const report = await getMatchReport(matchId);
      setActiveReport(report);
    } catch (error) {
      const parsed = extractApiError(error, 'Could not reopen selected match report.');
      setErrorMessage(parsed.message);
    }
  };

  const handleDeleteReport = async (matchId) => {
    setDeletingId(matchId);
    setErrorMessage('');
    try {
      await deleteMatchReport(matchId);
      setHistory((prev) => prev.filter((item) => item._id !== matchId));
      setCompareIds((prev) => prev.filter((id) => id !== matchId));
      setCompareReports((prev) => prev.filter((item) => item._id !== matchId));
      if (activeReport?._id === matchId) {
        setActiveReport(null);
      }
      setConfirmDeleteId('');
    } catch (error) {
      const parsed = extractApiError(error, 'Failed to delete match report.');
      setErrorMessage(parsed.message);
    } finally {
      setDeletingId('');
    }
  };

  const toggleCompareSelection = async (matchId) => {
    const exists = compareIds.includes(matchId);
    let nextIds;
    if (exists) {
      nextIds = compareIds.filter((id) => id !== matchId);
    } else {
      nextIds = [...compareIds.slice(-1), matchId];
    }
    setCompareIds(nextIds);

    if (nextIds.length === 2) {
      try {
        const fetched = await Promise.all(nextIds.map((id) => getMatchReport(id)));
        setCompareReports(fetched);
      } catch {
        setCompareReports([]);
      }
    } else {
      setCompareReports([]);
    }
  };

  const scoreChartData = useMemo(() => {
    if (!activeReport) return [];
    return [
      { metric: 'Overall Match', score: activeReport.matchScore ?? 0 },
      { metric: 'Keyword Coverage', score: activeReport.keywordCoverage?.percentage ?? 0 },
      { metric: 'Experience Fit', score: activeReport.scoreBreakdown?.experienceRelevanceScore ?? 0 },
      { metric: 'Project Fit', score: activeReport.scoreBreakdown?.projectRelevanceScore ?? 0 },
    ];
  }, [activeReport]);

  if (isLoadingPage) {
    return <LoadingSpinner label="Loading Job Matcher & history..." />;
  }

  if (resumes.length === 0) {
    return (
      <Card>
        <EmptyState
          icon={Briefcase}
          badgeText="No Resumes Uploaded"
          title="Upload a resume before matching jobs"
          description="Select an uploaded PDF or DOCX resume to run rule-based skill extraction, AI role alignment, and personalized skill gap analysis."
          action={
            <Link to="/dashboard/upload">
              <Button variant="primary">
                <UploadCloud className="h-4 w-4" />
                <span>Upload Resume</span>
              </Button>
            </Link>
          }
        />
      </Card>
    );
  }

  const scoreBadge = activeReport ? getScoreBadge(activeReport.matchScore) : null;
  const gap = activeReport?.skillGapAnalysis || {};

  return (
    <div className="space-y-6">
      {/* Input Form + Active Score Summary */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-5">
          <CardHeader
            title="Match Resume to Job"
            subtitle="Combine keyword coverage with AI responsibility & experience analysis"
          />

          <form onSubmit={handleSubmit(onSubmit)} className="mt-5 space-y-4" noValidate>
            <div className="space-y-1.5">
              <label htmlFor="match-resume" className="block text-sm font-medium text-slate-700">
                Select uploaded resume
              </label>
              <select
                id="match-resume"
                className="block w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-navy-700 focus:outline-none focus:ring-2 focus:ring-blue-100"
                {...register('resumeId', { required: 'Please select a resume' })}
              >
                {resumes.map((resume) => (
                  <option key={resume._id} value={resume._id}>
                    {resume.title} ({resume.fileType?.toUpperCase()})
                  </option>
                ))}
              </select>
              {errors.resumeId && (
                <p className="text-xs font-medium text-red-600">{errors.resumeId.message}</p>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <Input
                label="Job title (optional)"
                placeholder="e.g. Backend Engineer"
                error={errors.jobTitle?.message}
                {...register('jobTitle', {
                  maxLength: { value: 140, message: 'Max 140 characters' },
                })}
              />

              <Input
                label="Company (optional)"
                placeholder="e.g. Stripe"
                error={errors.company?.message}
                {...register('company', {
                  maxLength: { value: 120, message: 'Max 120 characters' },
                })}
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="employmentType" className="block text-sm font-medium text-slate-700">
                Employment type
              </label>
              <select
                id="employmentType"
                className="block w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-navy-700 focus:outline-none focus:ring-2 focus:ring-blue-100"
                {...register('employmentType')}
              >
                <option value="full-time">Full-time</option>
                <option value="part-time">Part-time</option>
                <option value="contract">Contract</option>
                <option value="internship">Internship</option>
                <option value="remote">Remote</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="jobDescriptionText" className="block text-sm font-medium text-slate-700">
                Job description
              </label>
              <textarea
                id="jobDescriptionText"
                rows={7}
                placeholder="Paste the full job responsibilities, required skills, and qualifications..."
                className={`block w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
                  errors.jobDescriptionText
                    ? 'border-red-300 focus:border-red-500 focus:ring-red-100'
                    : 'border-slate-200 focus:border-navy-700 focus:ring-blue-100'
                }`}
                {...register('jobDescriptionText', {
                  required: 'Please paste a job description',
                  minLength: {
                    value: 30,
                    message: 'Job description must be at least 30 characters',
                  },
                  maxLength: {
                    value: 15000,
                    message: 'Job description cannot exceed 15,000 characters',
                  },
                })}
              />
              {errors.jobDescriptionText && (
                <p className="text-xs font-medium text-red-600" role="alert">
                  {errors.jobDescriptionText.message}
                </p>
              )}
            </div>

            {errorMessage && (
              <div
                className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700"
                role="alert"
              >
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{errorMessage}</span>
              </div>
            )}

            <Button type="submit" variant="primary" size="lg" isLoading={isMatching} className="w-full">
              <Sparkles className="h-4 w-4" />
              <span>{isMatching ? 'Analyzing Match & Skill Gaps...' : 'Analyze Job Match'}</span>
            </Button>
          </form>
        </Card>

        {/* Active Match Overview */}
        <div className="lg:col-span-7 space-y-6">
          {isMatching ? (
            <Card className="h-full flex items-center justify-center py-16">
              <LoadingSpinner label="Evaluating terminology-normalized skills and Gemini role alignment..." />
            </Card>
          ) : !activeReport ? (
            <Card className="h-full flex items-center">
              <div className="w-full">
                <EmptyState
                  icon={Briefcase}
                  badgeText="Ready to Match"
                  title="No match report open"
                  description="Select a resume and paste a job description on the left, or reopen any saved match from your history below."
                />
              </div>
            </Card>
          ) : (
            <Card className="space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-baseline gap-2">
                    <h2 className="text-lg font-bold text-slate-900">
                      {activeReport.jobDescription?.title || 'Target Position'}
                    </h2>
                    {activeReport.jobDescription?.company && (
                      <span className="text-xs font-medium text-slate-600">
                        · {activeReport.jobDescription.company}
                      </span>
                    )}
                    {scoreBadge && (
                      <span
                        className={`text-xs font-semibold ${
                          scoreBadge.variant === 'emerald'
                            ? 'text-emerald-700'
                            : scoreBadge.variant === 'blue'
                            ? 'text-blue-700'
                            : 'text-amber-700'
                        }`}
                      >
                        · {scoreBadge.label}
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-xs text-slate-500">
                    Matched against <span className="font-medium text-slate-700">{activeReport.resume?.title}</span>{' '}
                    • {formatDate(activeReport.createdAt)}
                  </p>
                </div>

                <Button
                  variant="accent"
                  size="sm"
                  onClick={() =>
                    navigate(
                      `/dashboard/improve?resumeId=${activeReport.resume?._id}&matchId=${activeReport._id}`
                    )
                  }
                >
                  <span>Improve Resume for This Job</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-5 items-center">
                <div className="sm:col-span-5 rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Weighted Match Score
                  </p>
                  <div className="flex items-baseline gap-2">
                    <span className="text-4xl font-bold text-navy-900">
                      {activeReport.matchScore}
                    </span>
                    <span className="text-sm text-slate-500">/ 100</span>
                  </div>
                  <div className="space-y-1 text-xs text-slate-600 border-t border-slate-200 pt-2.5">
                    <div className="flex justify-between">
                      <span>Rule-Based Coverage ({Math.round((activeReport.scoreBreakdown?.ruleWeight || 0.45) * 100)}%)</span>
                      <span className="font-semibold text-slate-900">
                        {activeReport.scoreBreakdown?.ruleScore ?? 0}/100
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>AI Role Alignment ({Math.round((activeReport.scoreBreakdown?.aiWeight || 0.55) * 100)}%)</span>
                      <span className="font-semibold text-slate-900">
                        {activeReport.scoreBreakdown?.aiScore ?? 0}/100
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>Keyword Coverage</span>
                      <span className="font-semibold text-blue-700">
                        {activeReport.keywordCoverage?.percentage ?? 0}%
                      </span>
                    </div>
                  </div>
                </div>

                <div className="sm:col-span-7 h-48">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={scoreChartData}
                      margin={{ top: 8, right: 8, left: -22, bottom: 0 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                      <XAxis
                        dataKey="metric"
                        tick={{ fill: '#475569', fontSize: 11 }}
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
                      <Bar dataKey="score" fill="#102A43" radius={[6, 6, 0, 0]} barSize={28} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="flex items-start gap-2 rounded-lg border border-blue-200/80 bg-blue-50/70 p-3 text-xs text-navy-900">
                <Info className="h-4 w-4 text-blue-700 shrink-0 mt-0.5" />
                <span>
                  {activeReport.disclaimer ||
                    'Application-generated alignment estimate based on keyword coverage and AI role comparison. This score does not guarantee shortlisting.'}
                </span>
              </div>

              <div className="rounded-lg border border-slate-200 bg-slate-50/50 p-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Suitability Summary
                </p>
                <p className="mt-1.5 text-sm text-slate-700 leading-relaxed">
                  {activeReport.suitabilitySummary}
                </p>
              </div>
            </Card>
          )}
        </div>
      </div>

      {/* Detailed Match Report Sections */}
      {activeReport && (
        <>
          {/* Matching vs Missing Skills */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader
                title="Matching Skills &amp; Keywords"
                subtitle="Includes equivalent terminology normalized across resume &amp; job posting"
                action={
                  <span className="text-xs font-semibold text-emerald-700">
                    {activeReport.matchingSkills?.length || 0} Matched
                  </span>
                }
              />
              <div className="mt-4 flex flex-wrap gap-2">
                {(activeReport.matchingSkills || []).length > 0 ? (
                  activeReport.matchingSkills.map((skill) => (
                    <span
                      key={skill}
                      className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50/70 px-2.5 py-1 text-xs font-medium text-emerald-800"
                    >
                      <CheckCircle2 className="h-3 w-3" />
                      <span>{skill}</span>
                    </span>
                  ))
                ) : (
                  <p className="text-xs text-slate-500">
                    No direct canonical skill overlaps were detected in the rule check.
                  </p>
                )}
              </div>
            </Card>

            <Card>
              <CardHeader
                title="Missing Skills &amp; Keywords"
                subtitle="Capabilities requested in the job posting not yet evidenced"
                action={
                  <span className="text-xs font-semibold text-amber-700">
                    {activeReport.missingSkills?.length || 0} Missing
                  </span>
                }
              />
              <div className="mt-4 flex flex-wrap gap-2">
                {(activeReport.missingSkills || []).length > 0 ? (
                  activeReport.missingSkills.map((skill) => (
                    <span
                      key={skill}
                      className="inline-flex items-center gap-1 rounded-md border border-amber-200 bg-amber-50/70 px-2.5 py-1 text-xs font-medium text-amber-900"
                    >
                      <XCircle className="h-3 w-3" />
                      <span>{skill}</span>
                    </span>
                  ))
                ) : (
                  <p className="text-xs text-slate-500">
                    No missing required skills detected!
                  </p>
                )}
              </div>
            </Card>
          </div>

          {/* Skill Gap Analyzer */}
          <Card>
            <CardHeader
              title="Skill Gap Analyzer"
              subtitle="Categorized breakdown with practical learning paths and portfolio project ideas"
            />

            <div className="mt-4 flex flex-wrap gap-2 border-b border-slate-200 pb-3">
              {[
                { id: 'missing', label: `Missing Skills (${gap.missingSkillsDetailed?.length || 0})` },
                { id: 'partial', label: `Partially Demonstrated (${gap.partiallyDemonstratedSkills?.length || 0})` },
                { id: 'existing', label: `Existing Skills (${gap.existingSkills?.length || 0})` },
                { id: 'recommended', label: `Recommended (${gap.recommendedSkills?.length || 0})` },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveGapTab(tab.id)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                    activeGapTab === tab.id
                      ? 'bg-navy-900 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="mt-5">
              {activeGapTab === 'missing' && (
                <div className="space-y-4">
                  {(gap.missingSkillsDetailed || []).length > 0 ? (
                    gap.missingSkillsDetailed.map((item) => (
                      <div
                        key={item.skill}
                        className="rounded-xl border border-slate-200 bg-slate-50/50 p-4 space-y-2.5"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <h4 className="text-sm font-semibold text-slate-900">{item.skill}</h4>
                          <div className="flex items-center gap-3 text-xs">
                            <span className="capitalize font-medium text-slate-500">
                              {item.importance}
                            </span>
                            <span
                              className={`capitalize font-semibold ${
                                item.priority === 'high'
                                  ? 'text-amber-700'
                                  : item.priority === 'medium'
                                  ? 'text-blue-700'
                                  : 'text-slate-500'
                              }`}
                            >
                              {item.priority} priority
                            </span>
                          </div>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                          <div className="rounded-lg bg-white border border-slate-200/80 p-3">
                            <p className="font-semibold text-slate-700">Why it matters</p>
                            <p className="mt-1 text-slate-600 leading-relaxed">{item.whyItMatters}</p>
                          </div>
                          <div className="rounded-lg bg-white border border-slate-200/80 p-3">
                            <p className="font-semibold text-slate-700 flex items-center gap-1.5">
                              <BookOpen className="h-3.5 w-3.5 text-blue-700" />
                              <span>What to learn</span>
                            </p>
                            <p className="mt-1 text-slate-600 leading-relaxed">{item.whatToLearn}</p>
                          </div>
                          <div className="rounded-lg bg-white border border-slate-200/80 p-3">
                            <p className="font-semibold text-slate-700 flex items-center gap-1.5">
                              <FolderGit2 className="h-3.5 w-3.5 text-navy-900" />
                              <span>Suggested project</span>
                            </p>
                            <p className="mt-1 text-slate-600 leading-relaxed">
                              {item.suggestedProject}
                            </p>
                          </div>
                        </div>
                      </div>
                    ))
                  ) : (
                    <p className="text-xs text-slate-500">No missing skills flagged for this role.</p>
                  )}
                </div>
              )}

              {activeGapTab === 'partial' && (
                <div className="space-y-3">
                  {(gap.partiallyDemonstratedSkills || []).length > 0 ? (
                    gap.partiallyDemonstratedSkills.map((item) => (
                      <div
                        key={item.skill}
                        className="rounded-xl border border-slate-200 bg-slate-50/50 p-4"
                      >
                        <div className="flex items-center gap-2">
                          <AlertTriangle className="h-4 w-4 text-amber-500" />
                          <h4 className="text-sm font-semibold text-slate-900">{item.skill}</h4>
                        </div>
                        <p className="mt-1.5 text-xs text-slate-700">
                          <span className="font-semibold">Evidence in resume:</span> {item.evidence}
                        </p>
                        <p className="mt-1 text-xs text-slate-600">
                          <span className="font-semibold">Gap to close:</span> {item.gap}
                        </p>
                      </div>
                    ))
                  ) : (
                    <p className="text-xs text-slate-500">
                      No partially demonstrated skills were identified.
                    </p>
                  )}
                </div>
              )}

              {activeGapTab === 'existing' && (
                <div className="flex flex-wrap gap-2">
                  {(gap.existingSkills || []).length > 0 ? (
                    gap.existingSkills.map((skill) => (
                      <span
                        key={skill}
                        className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-800"
                      >
                        {skill}
                      </span>
                    ))
                  ) : (
                    <p className="text-xs text-slate-500">No skills extracted from resume.</p>
                  )}
                </div>
              )}

              {activeGapTab === 'recommended' && (
                <div className="flex flex-wrap gap-2">
                  {(gap.recommendedSkills || []).length > 0 ? (
                    gap.recommendedSkills.map((skill) => (
                      <span
                        key={skill}
                        className="rounded-md border border-blue-200 bg-blue-50/60 px-2.5 py-1 text-xs font-medium text-navy-900"
                      >
                        {skill}
                      </span>
                    ))
                  ) : (
                    <p className="text-xs text-slate-500">No additional skills recommended.</p>
                  )}
                </div>
              )}
            </div>
          </Card>

          {/* Experience, Projects, Transferable Skills & Suggestions */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader
                title="Relevant Experience"
                subtitle="How past roles align with the job's responsibilities"
              />
              <div className="mt-4 space-y-3">
                {(activeReport.relevantExperience || []).length > 0 ? (
                  activeReport.relevantExperience.map((exp, idx) => (
                    <div key={idx} className="rounded-lg border border-slate-200 bg-slate-50/50 p-3.5">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-semibold text-slate-900">
                          {exp.role || `Role ${idx + 1}`}
                        </p>
                        <span
                          className={`text-xs font-semibold capitalize ${
                            exp.relevance === 'high'
                              ? 'text-emerald-700'
                              : exp.relevance === 'medium'
                              ? 'text-blue-700'
                              : 'text-slate-500'
                          }`}
                        >
                          {exp.relevance} relevance
                        </span>
                      </div>
                      <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">
                        {exp.explanation}
                      </p>
                      {exp.matchedResponsibilities?.length > 0 && (
                        <ul className="mt-2 list-disc pl-4 space-y-1 text-xs text-slate-700">
                          {exp.matchedResponsibilities.map((r, rIdx) => (
                            <li key={rIdx}>{r}</li>
                          ))}
                        </ul>
                      )}
                    </div>
                  ))
                ) : (
                  <p className="text-xs text-slate-500">No relevant work experience entries mapped.</p>
                )}
              </div>
            </Card>

            <Card>
              <CardHeader
                title="Project Relevance &amp; Transferable Skills"
                subtitle="Projects and adjacent capabilities applicable to this role"
              />
              <div className="mt-4 space-y-4">
                {(activeReport.projectRelevance || []).length > 0 && (
                  <div className="space-y-2.5">
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Projects
                    </p>
                    {activeReport.projectRelevance.map((proj, idx) => (
                      <div
                        key={idx}
                        className="rounded-lg border border-slate-200 bg-slate-50/50 p-3"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-slate-900">
                            {proj.projectName || `Project ${idx + 1}`}
                          </span>
                          <span
                            className={`text-xs font-semibold capitalize ${
                              proj.relevance === 'high' ? 'text-emerald-700' : 'text-blue-700'
                            }`}
                          >
                            {proj.relevance}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-slate-600">{proj.explanation}</p>
                      </div>
                    ))}
                  </div>
                )}

                {(activeReport.transferableSkills || []).length > 0 && (
                  <div className="space-y-2">
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Transferable Skills
                    </p>
                    {activeReport.transferableSkills.map((item, idx) => (
                      <div key={idx} className="rounded-lg border border-slate-200/80 p-2.5 text-xs">
                        <span className="font-semibold text-navy-900">{item.skill}: </span>
                        <span className="text-slate-600">{item.howItApplies}</span>
                      </div>
                    ))}
                  </div>
                )}

                {(activeReport.improvementSuggestions || []).length > 0 && (
                  <div className="space-y-2 border-t border-slate-100 pt-3">
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Tailoring Suggestions
                    </p>
                    {activeReport.improvementSuggestions.map((tip, idx) => (
                      <div
                        key={idx}
                        className="flex items-start gap-2 text-xs text-slate-700 leading-relaxed"
                      >
                        <Lightbulb className="h-3.5 w-3.5 text-blue-700 shrink-0 mt-0.5" />
                        <span>{tip}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </Card>
          </div>
        </>
      )}

      {/* Side-by-Side Comparison of 2 Job Descriptions */}
      {compareReports.length === 2 && (
        <Card>
          <CardHeader
            title="Job Description Comparison"
            subtitle="Side-by-side comparison of two saved match reports"
            action={
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setCompareIds([]);
                  setCompareReports([]);
                }}
              >
                Clear Comparison
              </Button>
            }
          />
          <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
            {compareReports.map((rep) => (
              <div key={rep._id} className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h4 className="text-sm font-semibold text-slate-900">
                      {rep.jobDescription?.title || 'Target Position'}
                    </h4>
                    <p className="text-xs text-slate-500">
                      {rep.jobDescription?.company || 'Company not specified'} • Resume:{' '}
                      {rep.resume?.title}
                    </p>
                  </div>
                  <span className="text-sm font-bold text-navy-900 tabular-nums shrink-0">
                    {rep.matchScore} / 100
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="rounded-lg bg-white border border-slate-200 p-2.5">
                    <span className="text-slate-500">Keyword Coverage</span>
                    <p className="font-semibold text-slate-900 mt-0.5">
                      {rep.keywordCoverage?.percentage ?? 0}%
                    </p>
                  </div>
                  <div className="rounded-lg bg-white border border-slate-200 p-2.5">
                    <span className="text-slate-500">Experience Fit</span>
                    <p className="font-semibold text-slate-900 mt-0.5">
                      {rep.scoreBreakdown?.experienceRelevanceScore ?? 0} / 100
                    </p>
                  </div>
                </div>
                <div className="text-xs">
                  <p className="font-semibold text-emerald-700">
                    Matching ({rep.matchingSkills?.length || 0}):
                  </p>
                  <p className="text-slate-600 mt-0.5">
                    {(rep.matchingSkills || []).join(', ') || 'None'}
                  </p>
                </div>
                <div className="text-xs">
                  <p className="font-semibold text-amber-700">
                    Missing ({rep.missingSkills?.length || 0}):
                  </p>
                  <p className="text-slate-600 mt-0.5">
                    {(rep.missingSkills || []).join(', ') || 'None'}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Job Match History */}
      <Card>
        <CardHeader
          title="Job Match History"
          subtitle="Reopen previous reports, compare two roles side-by-side, or delete old matches"
          action={<Clock className="h-4 w-4 text-slate-400" />}
        />

        {history.length === 0 ? (
          <div className="mt-4">
            <EmptyState
              compact
              icon={GitCompare}
              title="No match history yet"
              description="Submitted job matches are saved automatically so you can compare roles and track progress."
            />
          </div>
        ) : (
          <div className="mt-4 divide-y divide-slate-100">
            {history.map((item) => {
              const isSelected = activeReport?._id === item._id;
              const isCompared = compareIds.includes(item._id);
              const isConfirming = confirmDeleteId === item._id;

              return (
                <div
                  key={item._id}
                  className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex flex-wrap items-baseline gap-2">
                      <p className="text-sm font-semibold text-slate-900 truncate">
                        {item.jobDescription?.title || 'Target Position'}
                      </p>
                      {item.jobDescription?.company && (
                        <span className="text-xs text-slate-500">
                          · {item.jobDescription.company}
                        </span>
                      )}
                      <span className="text-xs font-semibold text-blue-700 tabular-nums">
                        · {item.matchScore} / 100
                      </span>
                    </div>
                    <p className="text-xs text-slate-500">
                      Resume: {item.resume?.title || 'Resume'} • Coverage{' '}
                      {item.keywordCoverage?.percentage ?? 0}% • {formatDate(item.createdAt)}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <Button
                      variant={isCompared ? 'accent' : 'secondary'}
                      size="sm"
                      onClick={() => toggleCompareSelection(item._id)}
                    >
                      <GitCompare className="h-3.5 w-3.5" />
                      <span>{isCompared ? 'Selected' : 'Compare'}</span>
                    </Button>

                    <Button
                      variant={isSelected ? 'primary' : 'secondary'}
                      size="sm"
                      onClick={() => handleOpenReport(item._id)}
                    >
                      <span>{isSelected ? 'Viewing' : 'Reopen'}</span>
                    </Button>

                    {isConfirming ? (
                      <div className="flex items-center gap-1">
                        <Button
                          variant="danger"
                          size="sm"
                          isLoading={deletingId === item._id}
                          onClick={() => handleDeleteReport(item._id)}
                        >
                          Confirm
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setConfirmDeleteId('')}
                        >
                          Cancel
                        </Button>
                      </div>
                    ) : (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setConfirmDeleteId(item._id)}
                        className="text-slate-500 hover:text-red-700 hover:bg-red-50"
                        aria-label="Delete match report"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>
    </div>
  );
}
