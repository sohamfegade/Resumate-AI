import {
  AlertCircle,
  AlertTriangle,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  FileSearch,
  Info,
  Lightbulb,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  UploadCloud,
  XCircle,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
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
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import { extractApiError } from '../services/api';
import {
  getAnalysisReport,
  listResumes,
  runResumeAnalysis,
} from '../services/resumeService';

function getScoreBadge(score) {
  if (score >= 80) return { label: 'Strong', variant: 'emerald' };
  if (score >= 60) return { label: 'Needs Refinement', variant: 'blue' };
  return { label: 'Needs Major Work', variant: 'amber' };
}

function formatDateTime(value) {
  if (!value) return '';
  return new Date(value).toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function ProgressBar({ value, label }) {
  const clamped = Math.max(0, Math.min(100, Number(value) || 0));
  const colorClass =
    clamped >= 80 ? 'bg-emerald-600' : clamped >= 60 ? 'bg-blue-700' : 'bg-amber-500';

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-xs">
        <span className="font-medium text-slate-700">{label}</span>
        <span className="font-semibold text-slate-900">{clamped} / 100</span>
      </div>
      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
        <div
          className={`h-full transition-all duration-300 ${colorClass}`}
          style={{ width: `${clamped}%` }}
        />
      </div>
    </div>
  );
}

export function ResumeAnalysisPage() {
  const { id: routeId } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const [resumes, setResumes] = useState([]);
  const [selectedResumeId, setSelectedResumeId] = useState(searchParams.get('resumeId') || '');
  const [analysis, setAnalysis] = useState(null);
  const [history, setHistory] = useState([]);

  const [isLoadingPage, setIsLoadingPage] = useState(true);
  const [isRunningAnalysis, setIsRunningAnalysis] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [copiedSummary, setCopiedSummary] = useState(false);

  const loadAnalysisAndResumes = useCallback(async () => {
    setIsLoadingPage(true);
    setErrorMessage('');

    try {
      const userResumes = await listResumes();
      setResumes(userResumes);

      const targetId = routeId || searchParams.get('resumeId') || '';

      if (targetId) {
        try {
          const result = await getAnalysisReport(targetId);
          setAnalysis(result.analysis);
          setHistory(result.history || []);
          const linkedResumeId = result.analysis?.resume?._id || targetId;
          setSelectedResumeId(linkedResumeId);
        } catch (err) {
          if (err.response?.status === 404) {
            setAnalysis(null);
            setHistory([]);
            setSelectedResumeId(targetId);
          } else {
            throw err;
          }
        }
      } else {
        const firstAnalyzed = userResumes.find((r) => r.latestAnalysis);
        if (firstAnalyzed?.latestAnalysis?._id) {
          const result = await getAnalysisReport(firstAnalyzed.latestAnalysis._id);
          setAnalysis(result.analysis);
          setHistory(result.history || []);
          setSelectedResumeId(firstAnalyzed._id);
        } else if (userResumes[0]?._id) {
          setSelectedResumeId(userResumes[0]._id);
          setAnalysis(null);
          setHistory([]);
        }
      }
    } catch (error) {
      const parsed = extractApiError(error, 'Failed to load resume analysis workspace.');
      setErrorMessage(parsed.message);
    } finally {
      setIsLoadingPage(false);
    }
  }, [routeId, searchParams]);

  useEffect(() => {
    loadAnalysisAndResumes();
  }, [loadAnalysisAndResumes]);

  const handleResumeSelectionChange = async (nextResumeId) => {
    setSelectedResumeId(nextResumeId);
    setErrorMessage('');
    if (!nextResumeId) {
      setAnalysis(null);
      setHistory([]);
      return;
    }

    const chosen = resumes.find((r) => r._id === nextResumeId);
    if (chosen?.latestAnalysis?._id) {
      navigate(`/dashboard/analysis/${chosen.latestAnalysis._id}`);
    } else {
      setAnalysis(null);
      setHistory([]);
      navigate(`/dashboard/analysis?resumeId=${nextResumeId}`);
    }
  };

  const handleRunAnalysis = async () => {
    const resumeId = selectedResumeId || analysis?.resume?._id;
    if (!resumeId) return;

    setIsRunningAnalysis(true);
    setErrorMessage('');

    try {
      const result = await runResumeAnalysis(resumeId);
      setAnalysis(result.analysis);
      setHistory(result.history || []);
      navigate(`/dashboard/analysis/${result.analysis._id}`, { replace: true });
    } catch (error) {
      const parsed = extractApiError(error, 'Unable to complete resume analysis.');
      setErrorMessage(parsed.message);
    } finally {
      setIsRunningAnalysis(false);
    }
  };

  const handleCopySummary = async () => {
    if (!analysis?.improvedSummary) return;
    try {
      await navigator.clipboard.writeText(analysis.improvedSummary);
      setCopiedSummary(true);
      setTimeout(() => setCopiedSummary(false), 2000);
    } catch {
      // Clipboard API unavailable in restricted context
    }
  };

  const sectionChartData = useMemo(() => {
    if (!analysis?.sectionScores) return [];
    return [
      { section: 'Summary', score: analysis.sectionScores.summary ?? 0 },
      { section: 'Skills', score: analysis.sectionScores.skills ?? 0 },
      { section: 'Experience', score: analysis.sectionScores.experience ?? 0 },
      { section: 'Education', score: analysis.sectionScores.education ?? 0 },
      { section: 'Projects', score: analysis.sectionScores.projects ?? 0 },
    ];
  }, [analysis]);

  if (isLoadingPage) {
    return <LoadingSpinner label="Loading resume diagnostics..." />;
  }

  if (resumes.length === 0) {
    return (
      <Card>
        <EmptyState
          icon={FileSearch}
          badgeText="No Resumes Uploaded"
          title="Upload a resume to run AI & ATS analysis"
          description="You don't have any uploaded PDF or DOCX resumes yet. Upload your resume first to extract its sections and generate a detailed diagnostic report."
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

  const overallBadge = analysis ? getScoreBadge(analysis.overallScore) : null;
  const atsBadge = analysis?.atsEvaluation ? getScoreBadge(analysis.atsEvaluation.score) : null;

  return (
    <div className="space-y-6">
      {/* Control Bar */}
      <Card className="p-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex flex-col sm:flex-row sm:items-center gap-3 flex-1">
            <label htmlFor="analysis-resume-select" className="text-sm font-medium text-slate-700 shrink-0">
              Active resume:
            </label>
            <select
              id="analysis-resume-select"
              value={selectedResumeId}
              onChange={(e) => handleResumeSelectionChange(e.target.value)}
              className="w-full max-w-md rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-navy-700 focus:outline-none focus:ring-2 focus:ring-blue-100"
            >
              {resumes.map((r) => (
                <option key={r._id} value={r._id}>
                  {r.title} ({r.fileType?.toUpperCase()})
                  {r.latestAnalysis?.overallScore != null
                    ? ` — Score ${r.latestAnalysis.overallScore}/100`
                    : ' — Not analyzed'}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Link to="/dashboard/upload">
              <Button variant="secondary" size="md">
                <UploadCloud className="h-4 w-4" />
                <span>Upload New</span>
              </Button>
            </Link>
            <Button
              type="button"
              variant="primary"
              size="md"
              disabled={!selectedResumeId}
              isLoading={isRunningAnalysis}
              onClick={handleRunAnalysis}
            >
              {analysis ? (
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Sparkles className="h-4 w-4" aria-hidden="true" />
              )}
              <span>
                {isRunningAnalysis
                  ? 'Analyzing Resume...'
                  : analysis
                  ? 'Re-run AI & ATS Analysis'
                  : 'Run AI & ATS Analysis'}
              </span>
            </Button>
          </div>
        </div>
      </Card>

      {/* AI Loading State */}
      {isRunningAnalysis && (
        <Card className="border-blue-200 bg-blue-50/40">
          <div className="flex items-center gap-4">
            <LoadingSpinner label="Evaluating transparent ATS rules and analyzing resume content with Google Gemini..." />
          </div>
        </Card>
      )}

      {/* Error State */}
      {errorMessage && (
        <div
          className="flex items-start justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800"
          role="alert"
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle className="h-5 w-5 shrink-0 mt-0.5 text-red-600" />
            <div>
              <p className="font-semibold">Analysis Error</p>
              <p className="mt-0.5 text-xs leading-relaxed">{errorMessage}</p>
            </div>
          </div>
          {selectedResumeId && (
            <Button variant="secondary" size="sm" onClick={handleRunAnalysis}>
              Retry
            </Button>
          )}
        </div>
      )}

      {/* Empty state if selected resume hasn't been analyzed yet */}
      {!analysis && !isRunningAnalysis && (
        <Card>
          <EmptyState
            icon={Sparkles}
            badgeText="Ready for Analysis"
            title="This resume has not been analyzed yet"
            description="Click Run AI & ATS Analysis above to evaluate section quality, grammar, bullet impact, missing keywords, and transparent formatting rules."
            action={
              <Button variant="primary" onClick={handleRunAnalysis} disabled={!selectedResumeId}>
                <Sparkles className="h-4 w-4" />
                <span>Run AI &amp; ATS Analysis</span>
              </Button>
            }
          />
        </Card>
      )}

      {/* Full Analysis Report */}
      {analysis && (
        <>
          {/* Top Summary Row */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <Card className="lg:col-span-4 flex flex-col justify-between space-y-5">
              <div>
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Overall Quality Score
                  </p>
                  {overallBadge && (
                    <span
                      className={`text-xs font-semibold ${
                        overallBadge.variant === 'emerald'
                          ? 'text-emerald-700'
                          : overallBadge.variant === 'blue'
                          ? 'text-blue-700'
                          : 'text-amber-700'
                      }`}
                    >
                      {overallBadge.label}
                    </span>
                  )}
                </div>
                <div className="mt-3 flex items-baseline gap-2">
                  <span className="text-4xl font-bold tracking-tight text-navy-900">
                    {analysis.overallScore}
                  </span>
                  <span className="text-sm font-medium text-slate-500">/ 100</span>
                </div>
                <div className="mt-4">
                  <ProgressBar value={analysis.overallScore} label="Composite AI Evaluation" />
                </div>
              </div>

              <div className="border-t border-slate-200 pt-4 space-y-2 text-xs text-slate-600">
                <div className="flex items-center justify-between">
                  <span>Application ATS Assessment</span>
                  <span className="font-semibold text-navy-900">
                    {analysis.atsEvaluation?.score ?? '--'} / 100
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span>Evaluated</span>
                  <span>{formatDateTime(analysis.createdAt)}</span>
                </div>
                {analysis.modelUsed && (
                  <div className="flex items-center justify-between">
                    <span>AI Model</span>
                    <span className="font-mono text-[11px]">{analysis.modelUsed}</span>
                  </div>
                )}
              </div>
            </Card>

            <Card className="lg:col-span-8">
              <CardHeader
                title="Section-Wise Quality Breakdown"
                subtitle="Evaluated across summary, skills, experience, education, and projects"
              />

              <div className="mt-5 grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
                <div className="md:col-span-7 h-56">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={sectionChartData}
                      margin={{ top: 8, right: 8, left: -20, bottom: 0 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                      <XAxis
                        dataKey="section"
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

                <div className="md:col-span-5 space-y-3">
                  {sectionChartData.map((item) => (
                    <ProgressBar key={item.section} label={item.section} value={item.score} />
                  ))}
                </div>
              </div>
            </Card>
          </div>

          {/* Strengths, Weaknesses, Missing Info */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            <Card>
              <CardHeader title="Resume Strengths" subtitle="What works well today" />
              <ul className="mt-4 space-y-2.5 text-sm text-slate-700">
                {(analysis.strengths || []).length > 0 ? (
                  analysis.strengths.map((item, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                      <span className="text-xs leading-relaxed">{item}</span>
                    </li>
                  ))
                ) : (
                  <li className="text-xs text-slate-500">No strengths recorded.</li>
                )}
              </ul>
            </Card>

            <Card>
              <CardHeader title="Weaknesses" subtitle="Areas lowering clarity or impact" />
              <ul className="mt-4 space-y-2.5 text-sm text-slate-700">
                {(analysis.weaknesses || []).length > 0 ? (
                  analysis.weaknesses.map((item, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <AlertTriangle className="h-4 w-4 text-amber-500 shrink-0 mt-0.5" />
                      <span className="text-xs leading-relaxed">{item}</span>
                    </li>
                  ))
                ) : (
                  <li className="text-xs text-slate-500">No major weaknesses flagged.</li>
                )}
              </ul>
            </Card>

            <Card>
              <CardHeader title="Missing Information" subtitle="Elements and keywords to consider" />
              <div className="mt-4 space-y-4">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Missing Elements
                  </p>
                  <ul className="mt-2 space-y-1.5">
                    {(analysis.missingElements || []).length > 0 ? (
                      analysis.missingElements.map((item, idx) => (
                        <li key={idx} className="flex items-start gap-2 text-xs text-slate-700">
                          <XCircle className="h-3.5 w-3.5 text-red-500 shrink-0 mt-0.5" />
                          <span>{item}</span>
                        </li>
                      ))
                    ) : (
                      <li className="text-xs text-slate-500">Core elements are present.</li>
                    )}
                  </ul>
                </div>

                {(analysis.missingKeywords || []).length > 0 && (
                  <div className="border-t border-slate-100 pt-3">
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Suggested Keywords
                    </p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {analysis.missingKeywords.map((kw) => (
                        <span
                          key={kw}
                          className="rounded-md border border-blue-200 bg-blue-50/70 px-2 py-0.5 text-xs font-medium text-navy-900"
                        >
                          {kw}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </Card>
          </div>

          {/* Improved Summary & AI Recommendations */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <Card className="lg:col-span-6">
              <CardHeader
                title="Improved Professional Summary"
                subtitle="Grounded strictly in facts present in your resume"
                action={
                  <Button variant="secondary" size="sm" onClick={handleCopySummary}>
                    {copiedSummary ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-600" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        <span>Copy</span>
                      </>
                    )}
                  </Button>
                }
              />
              <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                <p className="text-sm text-slate-800 leading-relaxed">
                  {analysis.improvedSummary || 'No summary rewrite generated.'}
                </p>
              </div>
            </Card>

            <Card className="lg:col-span-6">
              <CardHeader
                title="AI Recommendations"
                subtitle="Prioritized improvements for structure, grammar, and impact"
              />
              <ul className="mt-4 space-y-2.5">
                {(analysis.suggestions || []).length > 0 ? (
                  analysis.suggestions.map((suggestion, idx) => (
                    <li
                      key={idx}
                      className="flex items-start gap-2.5 rounded-lg border border-slate-200/80 bg-slate-50/50 p-3 text-xs text-slate-700 leading-relaxed"
                    >
                      <Lightbulb className="h-4 w-4 text-blue-700 shrink-0 mt-0.5" />
                      <span>{suggestion}</span>
                    </li>
                  ))
                ) : (
                  <li className="text-xs text-slate-500">No suggestions returned.</li>
                )}
              </ul>
            </Card>
          </div>

          {/* Rewritten Bullet Points */}
          <Card>
            <CardHeader
              title="Rewritten Bullet Points"
              subtitle="Stronger action verbs and measurable framing without fabricated experience"
            />
            <div className="mt-4 space-y-4">
              {(analysis.bulletImprovements || []).length > 0 ? (
                analysis.bulletImprovements.map((item, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl border border-slate-200 bg-slate-50/50 p-4 space-y-2.5"
                  >
                    {item.original && (
                      <div>
                        <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                          Original
                        </span>
                        <p className="mt-0.5 text-xs text-slate-600 line-through decoration-slate-300">
                          {item.original}
                        </p>
                      </div>
                    )}
                    <div>
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-blue-700">
                        Suggested Rewrite
                      </span>
                      <p className="mt-0.5 text-sm font-medium text-slate-900">{item.improved}</p>
                    </div>
                    {item.reason && (
                      <p className="text-xs text-slate-500">Why: {item.reason}</p>
                    )}
                  </div>
                ))
              ) : (
                <p className="text-xs text-slate-500">
                  No bullet rewrites were needed or available for this document.
                </p>
              )}
            </div>
          </Card>

          {/* Transparent Rule-Based ATS Evaluation */}
          <Card>
            <CardHeader
              title="Transparent Rule-Based ATS Quality Evaluation"
              subtitle="Deterministic checks across headings, contact info, readability, bullets, keywords, and consistency"
              action={
                atsBadge && (
                  <span className="text-xs font-semibold text-navy-900 tabular-nums">
                    Assessment Score: {analysis.atsEvaluation?.score}/100
                  </span>
                )
              }
            />

            <div className="mt-4 flex items-start gap-2.5 rounded-lg border border-blue-200/80 bg-blue-50/70 p-3.5 text-xs text-navy-900">
              <Info className="h-4 w-4 text-blue-700 shrink-0 mt-0.5" aria-hidden="true" />
              <span>
                {analysis.atsEvaluation?.disclaimer ||
                  'Application-generated resume quality assessment based on transparent structure and readability rules. This score does not predict actual employer ATS outcomes.'}
              </span>
            </div>

            <div className="mt-4 divide-y divide-slate-100">
              {(analysis.atsEvaluation?.checks || []).map((check) => (
                <div
                  key={check.key}
                  className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="flex items-start gap-3">
                    {check.status === 'pass' ? (
                      <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                    ) : check.status === 'warning' ? (
                      <AlertTriangle className="h-4 w-4 text-amber-500 shrink-0 mt-0.5" />
                    ) : (
                      <XCircle className="h-4 w-4 text-red-500 shrink-0 mt-0.5" />
                    )}
                    <div>
                      <p className="text-sm font-medium text-slate-900">{check.label}</p>
                      <p className="text-xs text-slate-500 mt-0.5">{check.detail}</p>
                    </div>
                  </div>
                  <span
                    className={`shrink-0 self-start sm:self-center text-xs font-semibold tabular-nums ${
                      check.status === 'pass'
                        ? 'text-emerald-700'
                        : check.status === 'warning'
                        ? 'text-amber-700'
                        : 'text-slate-500'
                    }`}
                  >
                    {check.score} / {check.maxScore} pts
                  </span>
                </div>
              ))}
            </div>
          </Card>

          {/* Analysis History */}
          {history.length > 0 && (
            <Card>
              <CardHeader
                title="Analysis History for This Resume"
                subtitle="Reopen any previous evaluation snapshot"
                action={<Clock className="h-4 w-4 text-slate-400" />}
              />
              <div className="mt-4 divide-y divide-slate-100">
                {history.map((item) => {
                  const isCurrent = item._id === analysis._id;
                  return (
                    <div
                      key={item._id}
                      className="py-3 flex flex-wrap items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3">
                        <span
                          className={`text-xs font-semibold ${
                            isCurrent ? 'text-blue-700' : 'text-slate-400'
                          }`}
                        >
                          {isCurrent ? 'Current' : 'Snapshot'}
                        </span>
                        <div>
                          <p className="text-sm font-medium text-slate-900">
                            Overall {item.overallScore}/100 • ATS Assessment{' '}
                            {item.atsEvaluation?.score ?? '--'}/100
                          </p>
                          <p className="text-xs text-slate-500">
                            {formatDateTime(item.createdAt)}
                          </p>
                        </div>
                      </div>
                      {!isCurrent && (
                        <Link to={`/dashboard/analysis/${item._id}`}>
                          <Button variant="secondary" size="sm">
                            Reopen Report
                          </Button>
                        </Link>
                      )}
                    </div>
                  );
                })}
              </div>
            </Card>
          )}
        </>
      )}
    </div>
  );
}
