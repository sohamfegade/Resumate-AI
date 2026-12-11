import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  Info,
  Sparkles,
  UploadCloud,
  Wand2,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Button } from '../components/common/Button';
import { Card, CardHeader } from '../components/common/Card';
import { EmptyState } from '../components/common/EmptyState';
import { Input } from '../components/common/Input';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import { extractApiError } from '../services/api';
import {
  applyImprovement,
  generateResumeImprovement,
  getLatestImprovement,
  getMatchHistory,
} from '../services/matchService';
import { listResumes } from '../services/resumeService';

export function ResumeImproverPage() {
  const [searchParams] = useSearchParams();
  const [resumes, setResumes] = useState([]);
  const [matchHistory, setMatchHistory] = useState([]);

  const [selectedResumeId, setSelectedResumeId] = useState(searchParams.get('resumeId') || '');
  const [selectedMatchId, setSelectedMatchId] = useState(searchParams.get('matchId') || '');
  const [targetRole, setTargetRole] = useState('');

  const [improvement, setImprovement] = useState(null);
  const [isLoadingPage, setIsLoadingPage] = useState(true);
  const [isGenerating, setIsGenerating] = useState(false);
  const [applyingSection, setApplyingSection] = useState('');
  const [copiedKey, setCopiedKey] = useState('');
  const [statusMessage, setStatusMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  const loadData = useCallback(async () => {
    setIsLoadingPage(true);
    setErrorMessage('');
    try {
      const [resumeList, matches, latest] = await Promise.all([
        listResumes(),
        getMatchHistory(20),
        getLatestImprovement(searchParams.get('resumeId') || ''),
      ]);
      setResumes(resumeList);
      setMatchHistory(matches);

      const initialResumeId =
        searchParams.get('resumeId') || latest?.resume?._id || resumeList[0]?._id || '';
      setSelectedResumeId(initialResumeId);
      setImprovement(latest);
    } catch (error) {
      const parsed = extractApiError(error, 'Failed to load AI Resume Improver.');
      setErrorMessage(parsed.message);
    } finally {
      setIsLoadingPage(false);
    }
  }, [searchParams]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleGenerate = async () => {
    if (!selectedResumeId) return;
    setIsGenerating(true);
    setErrorMessage('');
    setStatusMessage('');

    try {
      const generated = await generateResumeImprovement(selectedResumeId, {
        ...(selectedMatchId ? { matchReportId: selectedMatchId } : {}),
        ...(targetRole.trim() ? { targetRole: targetRole.trim() } : {}),
      });
      setImprovement(generated);
    } catch (error) {
      const parsed = extractApiError(error, 'Unable to generate resume improvements.');
      setErrorMessage(parsed.message);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleCopyText = async (key, text) => {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(''), 2000);
    } catch {
      // Clipboard API unavailable
    }
  };

  const handleApply = async (section) => {
    if (!improvement?._id) return;
    setApplyingSection(section);
    setErrorMessage('');
    setStatusMessage('');

    try {
      const result = await applyImprovement(
        improvement._id,
        section === 'all' ? ['all'] : [section]
      );
      setImprovement(result.improvement);
      setStatusMessage(
        `Applied ${result.appliedSections.join(', ')} updates to "${
          result.improvement?.resume?.title || 'your resume'
        }" in MongoDB.`
      );
    } catch (error) {
      const parsed = extractApiError(error, 'Failed to apply improvement changes.');
      setErrorMessage(parsed.message);
    } finally {
      setApplyingSection('');
    }
  };

  if (isLoadingPage) {
    return <LoadingSpinner label="Loading AI Resume Improver..." />;
  }

  if (resumes.length === 0) {
    return (
      <Card>
        <EmptyState
          icon={Wand2}
          badgeText="No Resumes Uploaded"
          title="Upload a resume to generate AI improvements"
          description="Upload a PDF or DOCX resume first so you can compare original and AI-improved wording side by side."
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

  const appliedSet = new Set(improvement?.appliedSections || []);

  return (
    <div className="space-y-6">
      <Card className="p-6 space-y-5">
        <CardHeader
          title="AI Resume Improvement"
          subtitle="Side-by-side refinements for your summary, experience, projects, and skills"
        />

        <div className="flex items-start gap-2.5 rounded-lg border border-blue-200/80 bg-blue-50/70 p-3.5 text-xs text-navy-900">
          <Info className="h-4 w-4 text-blue-700 shrink-0 mt-0.5" aria-hidden="true" />
          <span>
            AI rewrites preserve your actual roles, dates, skills, and accomplishments without
            inventing metrics or certifications. Review each comparison before applying changes.
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="space-y-1.5">
            <label htmlFor="improve-resume" className="block text-sm font-medium text-slate-700">
              Resume to improve
            </label>
            <select
              id="improve-resume"
              value={selectedResumeId}
              onChange={(e) => setSelectedResumeId(e.target.value)}
              className="block w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-navy-700 focus:outline-none focus:ring-2 focus:ring-blue-100"
            >
              {resumes.map((r) => (
                <option key={r._id} value={r._id}>
                  {r.title} ({r.fileType?.toUpperCase()})
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="improve-match" className="block text-sm font-medium text-slate-700">
              Tailor to job match (optional)
            </label>
            <select
              id="improve-match"
              value={selectedMatchId}
              onChange={(e) => setSelectedMatchId(e.target.value)}
              className="block w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-navy-700 focus:outline-none focus:ring-2 focus:ring-blue-100"
            >
              <option value="">General quality &amp; clarity</option>
              {matchHistory.map((m) => (
                <option key={m._id} value={m._id}>
                  {m.jobDescription?.title || 'Job Match'}
                  {m.jobDescription?.company ? ` — ${m.jobDescription.company}` : ''} ({m.matchScore}
                  /100)
                </option>
              ))}
            </select>
          </div>

          <Input
            label="Target role override (optional)"
            placeholder="e.g. Senior Backend Engineer"
            value={targetRole}
            onChange={(e) => setTargetRole(e.target.value)}
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <Button
            variant="primary"
            size="lg"
            isLoading={isGenerating}
            disabled={!selectedResumeId}
            onClick={handleGenerate}
          >
            <Sparkles className="h-4 w-4" />
            <span>{isGenerating ? 'Generating Side-by-Side Rewrites...' : 'Generate Improvements'}</span>
          </Button>

          {improvement && (
            <Button
              variant="secondary"
              size="md"
              isLoading={applyingSection === 'all'}
              onClick={() => handleApply('all')}
            >
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              <span>Apply All Changes to Resume</span>
            </Button>
          )}
        </div>

        {statusMessage && (
          <div
            className="flex items-start gap-2.5 rounded-lg border border-emerald-200 bg-emerald-50 p-3.5 text-xs text-emerald-800"
            role="status"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{statusMessage}</span>
          </div>
        )}

        {errorMessage && (
          <div
            className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 p-3.5 text-xs text-red-700"
            role="alert"
          >
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{errorMessage}</span>
          </div>
        )}
      </Card>

      {isGenerating && (
        <Card>
          <LoadingSpinner label="Drafting fact-grounded summary, experience, project, and skill improvements..." />
        </Card>
      )}

      {!improvement && !isGenerating && (
        <Card>
          <EmptyState
            icon={Wand2}
            badgeText="Ready to Improve"
            title="No resume improvements generated yet"
            description="Choose a resume above and click Generate Improvements to inspect side-by-side rewrites for your summary, work experience, projects, and skills."
          />
        </Card>
      )}

      {improvement && !isGenerating && (
        <div className="space-y-6">
          {/* 1. Professional Summary */}
          <Card className="space-y-4">
            <CardHeader
              title="Professional Summary"
              subtitle={improvement.summaryImprovement?.rationale || 'Clearer positioning and value proposition'}
              action={
                <div className="flex items-center gap-2">
                  {appliedSet.has('summary') && (
                    <span className="text-xs font-semibold text-emerald-700">Applied</span>
                  )}
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() =>
                      handleCopyText('summary', improvement.summaryImprovement?.improved)
                    }
                  >
                    {copiedKey === 'summary' ? (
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
                  <Button
                    variant="primary"
                    size="sm"
                    isLoading={applyingSection === 'summary'}
                    onClick={() => handleApply('summary')}
                  >
                    Apply Changes
                  </Button>
                </div>
              }
            />

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  Original
                </p>
                <p className="mt-2 text-sm text-slate-700 leading-relaxed">
                  {improvement.summaryImprovement?.original || 'No summary section present in original resume.'}
                </p>
              </div>
              <div className="rounded-xl border border-blue-200 bg-blue-50/40 p-4">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-blue-700">
                  AI-Improved Version
                </p>
                <p className="mt-2 text-sm text-slate-900 leading-relaxed">
                  {improvement.summaryImprovement?.improved}
                </p>
              </div>
            </div>
          </Card>

          {/* 2. Work Experience Descriptions */}
          <Card className="space-y-4">
            <CardHeader
              title="Work Experience Descriptions"
              subtitle="Stronger action verbs and impact framing grounded in your original roles"
              action={
                <div className="flex items-center gap-2">
                  {appliedSet.has('experience') && (
                    <span className="text-xs font-semibold text-emerald-700">Applied</span>
                  )}
                  {(improvement.experienceImprovements || []).length > 0 && (
                    <>
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() =>
                          handleCopyText(
                            'experience',
                            improvement.experienceImprovements
                              .map((e) => `${e.title}${e.subtitle ? ` — ${e.subtitle}` : ''}\n${e.improved}`)
                              .join('\n\n')
                          )
                        }
                      >
                        {copiedKey === 'experience' ? (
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
                      <Button
                        variant="primary"
                        size="sm"
                        isLoading={applyingSection === 'experience'}
                        onClick={() => handleApply('experience')}
                      >
                        Apply Changes
                      </Button>
                    </>
                  )}
                </div>
              }
            />

            {(improvement.experienceImprovements || []).length === 0 ? (
              <p className="text-xs text-slate-500">
                No work experience descriptions were found to rewrite in this resume.
              </p>
            ) : (
              <div className="space-y-4">
                {improvement.experienceImprovements.map((item, idx) => (
                  <div key={idx} className="space-y-2 border-t border-slate-100 pt-4 first:border-t-0 first:pt-0">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-sm font-semibold text-slate-900">
                        {item.title || `Role ${idx + 1}`}
                        {item.subtitle ? ` — ${item.subtitle}` : ''}
                      </p>
                      {item.rationale && <span className="text-xs text-slate-500">{item.rationale}</span>}
                    </div>
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                      <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                          Original
                        </p>
                        <p className="mt-1.5 text-xs text-slate-700 whitespace-pre-line leading-relaxed">
                          {item.original || '(Not specified)'}
                        </p>
                      </div>
                      <div className="rounded-xl border border-blue-200 bg-blue-50/40 p-4">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-blue-700">
                          AI-Improved Version
                        </p>
                        <p className="mt-1.5 text-xs text-slate-900 whitespace-pre-line leading-relaxed">
                          {item.improved}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>

          {/* 3. Project Descriptions */}
          <Card className="space-y-4">
            <CardHeader
              title="Project Descriptions"
              subtitle="Highlight architecture, technologies used, and outcomes clearly"
              action={
                <div className="flex items-center gap-2">
                  {appliedSet.has('projects') && (
                    <span className="text-xs font-semibold text-emerald-700">Applied</span>
                  )}
                  {(improvement.projectImprovements || []).length > 0 && (
                    <>
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() =>
                          handleCopyText(
                            'projects',
                            improvement.projectImprovements
                              .map((p) => `${p.title}\n${p.improved}`)
                              .join('\n\n')
                          )
                        }
                      >
                        {copiedKey === 'projects' ? (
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
                      <Button
                        variant="primary"
                        size="sm"
                        isLoading={applyingSection === 'projects'}
                        onClick={() => handleApply('projects')}
                      >
                        Apply Changes
                      </Button>
                    </>
                  )}
                </div>
              }
            />

            {(improvement.projectImprovements || []).length === 0 ? (
              <p className="text-xs text-slate-500">
                No project descriptions were found to rewrite in this resume.
              </p>
            ) : (
              <div className="space-y-4">
                {improvement.projectImprovements.map((item, idx) => (
                  <div key={idx} className="space-y-2 border-t border-slate-100 pt-4 first:border-t-0 first:pt-0">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-sm font-semibold text-slate-900">
                        {item.title || `Project ${idx + 1}`}
                      </p>
                      {item.rationale && <span className="text-xs text-slate-500">{item.rationale}</span>}
                    </div>
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                      <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                          Original
                        </p>
                        <p className="mt-1.5 text-xs text-slate-700 leading-relaxed">
                          {item.original || '(Not specified)'}
                        </p>
                      </div>
                      <div className="rounded-xl border border-blue-200 bg-blue-50/40 p-4">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-blue-700">
                          AI-Improved Version
                        </p>
                        <p className="mt-1.5 text-xs text-slate-900 leading-relaxed">
                          {item.improved}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>

          {/* 4. Skills Section */}
          <Card className="space-y-4">
            <CardHeader
              title="Skills Section"
              subtitle={improvement.skillsImprovement?.rationale || 'Standardized grouping and terminology'}
              action={
                <div className="flex items-center gap-2">
                  {appliedSet.has('skills') && (
                    <span className="text-xs font-semibold text-emerald-700">Applied</span>
                  )}
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() =>
                      handleCopyText(
                        'skills',
                        (improvement.skillsImprovement?.improved || []).join(', ')
                      )
                    }
                  >
                    {copiedKey === 'skills' ? (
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
                  <Button
                    variant="primary"
                    size="sm"
                    isLoading={applyingSection === 'skills'}
                    onClick={() => handleApply('skills')}
                  >
                    Apply Changes
                  </Button>
                </div>
              }
            />

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  Original Skills
                </p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {(improvement.skillsImprovement?.original || []).length > 0 ? (
                    improvement.skillsImprovement.original.map((skill) => (
                      <span
                        key={skill}
                        className="rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700"
                      >
                        {skill}
                      </span>
                    ))
                  ) : (
                    <span className="text-xs text-slate-500">None detected</span>
                  )}
                </div>
              </div>

              <div className="rounded-xl border border-blue-200 bg-blue-50/40 p-4">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-blue-700">
                  AI-Organized Skills
                </p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {(improvement.skillsImprovement?.improved || []).length > 0 ? (
                    improvement.skillsImprovement.improved.map((skill) => (
                      <span
                        key={skill}
                        className="rounded-md border border-blue-200 bg-white px-2.5 py-1 text-xs font-medium text-navy-900"
                      >
                        {skill}
                      </span>
                    ))
                  ) : (
                    <span className="text-xs text-slate-500">None returned</span>
                  )}
                </div>
              </div>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
