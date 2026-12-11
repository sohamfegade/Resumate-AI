import {
  AlertCircle,
  FileSpreadsheet,
  FileText,
  FolderOpen,
  Pencil,
  Search,
  SearchCheck,
  Sparkles,
  Trash2,
  UploadCloud,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '../components/common/Button';
import { Card } from '../components/common/Card';
import { ConfirmModal } from '../components/common/ConfirmModal';
import { EmptyState } from '../components/common/EmptyState';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import { useToast } from '../context/ToastContext';
import { extractApiError } from '../services/api';
import {
  deleteResumeById,
  listResumes,
  runResumeAnalysis,
} from '../services/resumeService';

function formatDate(value) {
  if (!value) return '';
  return new Date(value).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function MyResumesPage() {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [resumes, setResumes] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [analyzingId, setAnalyzingId] = useState('');
  const [resumeToDelete, setResumeToDelete] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const fetchResumes = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage('');
    try {
      const items = await listResumes({
        search: searchQuery.trim() || undefined,
        status: statusFilter,
      });
      setResumes(items);
    } catch (error) {
      const parsed = extractApiError(error, 'Failed to load your resumes.');
      setErrorMessage(parsed.message);
    } finally {
      setIsLoading(false);
    }
  }, [searchQuery, statusFilter]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchResumes();
    }, 200);
    return () => clearTimeout(timer);
  }, [fetchResumes]);

  const handleAnalyze = async (resumeId) => {
    setAnalyzingId(resumeId);
    setErrorMessage('');
    try {
      const { analysis } = await runResumeAnalysis(resumeId);
      navigate(`/dashboard/analysis/${analysis._id}`);
    } catch (error) {
      const parsed = extractApiError(error, 'Unable to run analysis on this resume.');
      setErrorMessage(parsed.message);
      showToast({ title: 'Analysis Failed', message: parsed.message, type: 'error' });
      setAnalyzingId('');
    }
  };

  const handleConfirmDelete = async () => {
    if (!resumeToDelete) return;
    setIsDeleting(true);
    try {
      await deleteResumeById(resumeToDelete._id);
      setResumes((prev) => prev.filter((item) => item._id !== resumeToDelete._id));
      showToast({
        title: 'Resume Deleted',
        message: `"${resumeToDelete.title}" and all associated reports were permanently deleted.`,
        type: 'success',
      });
      setResumeToDelete(null);
    } catch (error) {
      const parsed = extractApiError(error, 'Failed to delete resume.');
      showToast({ title: 'Delete Failed', message: parsed.message, type: 'error' });
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <Card className="p-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex flex-1 flex-col sm:flex-row gap-3">
            <div className="relative flex-1 max-w-md">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search resumes by title, filename, or target role..."
                className="w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-navy-700 focus:outline-none focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              aria-label="Filter resumes by status"
              className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-700 focus:border-navy-700 focus:outline-none focus:ring-2 focus:ring-blue-100"
            >
              <option value="all">All Statuses</option>
              <option value="uploaded">Uploaded</option>
              <option value="parsed">Analyzed</option>
              <option value="draft">Builder Draft</option>
            </select>
          </div>

          <div className="flex items-center gap-2.5">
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

      {errorMessage && (
        <div
          className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
          role="alert"
        >
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <span>{errorMessage}</span>
        </div>
      )}

      {isLoading ? (
        <Card>
          <LoadingSpinner label="Loading your resume repository..." />
        </Card>
      ) : resumes.length === 0 ? (
        <Card>
          <EmptyState
            icon={FolderOpen}
            badgeText="Empty Repository"
            title={searchQuery ? 'No matching resumes found' : 'No saved resumes yet'}
            description={
              searchQuery
                ? `No resumes matched "${searchQuery}". Try clearing your search filter or upload a new resume.`
                : 'Upload a PDF or DOCX resume, or create a tailored A4 resume from scratch in the Resume Builder.'
            }
            action={
              <div className="flex flex-wrap items-center justify-center gap-3">
                <Link to="/dashboard/upload">
                  <Button variant="primary" size="sm">
                    Upload Resume
                  </Button>
                </Link>
                <Link to="/dashboard/builder">
                  <Button variant="secondary" size="sm">
                    Open Resume Builder
                  </Button>
                </Link>
              </div>
            }
          />
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {resumes.map((resume) => {
            const latestScore = resume.latestAnalysis?.overallScore;
            const latestAnalysisId = resume.latestAnalysis?._id;

            return (
              <Card key={resume._id} className="p-5 transition-shadow hover:shadow-card-hover">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="flex items-start gap-3.5 min-w-0">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-navy-900">
                      <FileText className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-baseline gap-2.5">
                        <h3 className="text-base font-semibold text-slate-900 truncate">
                          {resume.title}
                        </h3>
                        <span
                          className={`text-xs font-semibold ${
                            latestScore != null ? 'text-emerald-700' : 'text-slate-400'
                          }`}
                        >
                          {latestScore != null ? `Score ${latestScore}/100` : 'Not analyzed'}
                        </span>
                        {resume.targetRole && (
                          <span className="text-xs font-medium text-blue-700">
                            · {resume.targetRole}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500">
                        {resume.fileType === 'builder' ? 'Builder Draft' : resume.fileName} •{' '}
                        {resume.fileType?.toUpperCase()} •{' '}
                        {((resume.fileSizeBytes || 0) / 1024).toFixed(1)} KB • Updated{' '}
                        {formatDate(resume.updatedAt || resume.createdAt)}
                      </p>
                      {resume.parsedData?.skills?.length > 0 && (
                        <div className="flex flex-wrap gap-1 pt-1">
                          {resume.parsedData.skills.slice(0, 6).map((skill) => (
                            <span
                              key={skill}
                              className="rounded border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] text-slate-600"
                            >
                              {skill}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <Link to={`/dashboard/builder?resumeId=${resume._id}`}>
                      <Button variant="secondary" size="sm">
                        <Pencil className="h-3.5 w-3.5" />
                        <span>Edit &amp; PDF</span>
                      </Button>
                    </Link>

                    {latestAnalysisId && (
                      <Link to={`/dashboard/analysis/${latestAnalysisId}`}>
                        <Button variant="secondary" size="sm">
                          <SearchCheck className="h-3.5 w-3.5" />
                          <span>Reopen Report</span>
                        </Button>
                      </Link>
                    )}

                    <Button
                      variant={latestAnalysisId ? 'secondary' : 'primary'}
                      size="sm"
                      isLoading={analyzingId === resume._id}
                      onClick={() => handleAnalyze(resume._id)}
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      <span>
                        {analyzingId === resume._id
                          ? 'Analyzing...'
                          : latestAnalysisId
                          ? 'Re-analyze'
                          : 'Analyze'}
                      </span>
                    </Button>

                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setResumeToDelete(resume)}
                      className="text-slate-500 hover:text-red-700 hover:bg-red-50"
                      aria-label={`Delete ${resume.title}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <ConfirmModal
        isOpen={Boolean(resumeToDelete)}
        title="Delete resume permanently?"
        description={
          resumeToDelete
            ? `Deleting "${resumeToDelete.title}" will also permanently remove all associated AI analysis, improvement, and job match reports.`
            : ''
        }
        confirmLabel="Delete Resume"
        isLoading={isDeleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setResumeToDelete(null)}
      />
    </div>
  );
}
