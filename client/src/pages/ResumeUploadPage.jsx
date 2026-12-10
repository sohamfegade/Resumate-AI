import {
  AlertCircle,
  CheckCircle2,
  Eye,
  FileText,
  ScanText,
  Sparkles,
  UploadCloud,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import { Badge } from '../components/common/Badge';
import { Button } from '../components/common/Button';
import { Card, CardHeader } from '../components/common/Card';
import { Input } from '../components/common/Input';
import { extractApiError } from '../services/api';
import { runResumeAnalysis, uploadResumeFile } from '../services/resumeService';

const MAX_SIZE_BYTES = 5 * 1024 * 1024;
const ALLOWED_EXTENSIONS = /\.(pdf|docx)$/i;

export function ResumeUploadPage() {
  const navigate = useNavigate();
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [showPreview, setShowPreview] = useState(false);
  const [fileError, setFileError] = useState('');
  const [isDragging, setIsDragging] = useState(false);

  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [serverError, setServerError] = useState('');
  const [isOcrError, setIsOcrError] = useState(false);

  const [uploadedResume, setUploadedResume] = useState(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisError, setAnalysisError] = useState('');

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm({
    defaultValues: {
      title: '',
      targetRole: '',
    },
  });

  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  const clearSelectedFile = () => {
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }
    setSelectedFile(null);
    setPreviewUrl('');
    setShowPreview(false);
    setFileError('');
    setServerError('');
    setIsOcrError(false);
    setUploadProgress(0);
  };

  const validateAndSetFile = (file) => {
    setServerError('');
    setIsOcrError(false);
    setUploadedResume(null);
    setAnalysisError('');
    setUploadProgress(0);

    if (!file) return;

    if (!ALLOWED_EXTENSIONS.test(file.name)) {
      setFileError('Unsupported file format. Please upload a PDF (.pdf) or Word (.docx) resume.');
      setSelectedFile(null);
      return;
    }

    if (file.size === 0) {
      setFileError('The selected file is empty (0 bytes). Please choose a valid resume file.');
      setSelectedFile(null);
      return;
    }

    if (file.size > MAX_SIZE_BYTES) {
      setFileError('File exceeds the 5 MB maximum upload limit.');
      setSelectedFile(null);
      return;
    }

    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }

    const isPdf = /\.pdf$/i.test(file.name) || file.type === 'application/pdf';
    if (isPdf) {
      const objectUrl = URL.createObjectURL(file);
      setPreviewUrl(objectUrl);
      setShowPreview(true);
    } else {
      setPreviewUrl('');
      setShowPreview(false);
    }

    setFileError('');
    setSelectedFile(file);

    const baseName = file.name.replace(/\.(pdf|docx)$/i, '');
    setValue('title', baseName.slice(0, 120), { shouldValidate: true });
  };

  const onSubmit = async (values) => {
    setServerError('');
    setIsOcrError(false);
    setAnalysisError('');

    if (!selectedFile) {
      setFileError('Please select a PDF or DOCX resume before uploading.');
      return;
    }

    setIsUploading(true);
    setUploadProgress(5);

    try {
      const savedResume = await uploadResumeFile({
        file: selectedFile,
        title: values.title.trim(),
        targetRole: values.targetRole.trim(),
        onUploadProgress: (percent) => setUploadProgress(percent),
      });
      setUploadProgress(100);
      setUploadedResume(savedResume);
    } catch (error) {
      const parsed = extractApiError(error, 'Failed to upload and process your resume.');
      const code = error.response?.data?.code;
      setIsOcrError(code === 'OCR_REQUIRED');
      setServerError(parsed.message);
      setUploadProgress(0);
    } finally {
      setIsUploading(false);
    }
  };

  const handleAnalyzeNow = async () => {
    if (!uploadedResume?._id) return;
    setIsAnalyzing(true);
    setAnalysisError('');

    try {
      const { analysis } = await runResumeAnalysis(uploadedResume._id);
      navigate(`/dashboard/analysis/${analysis._id}`);
    } catch (error) {
      const parsed = extractApiError(error, 'AI analysis failed. Please try again.');
      setAnalysisError(parsed.message);
      setIsAnalyzing(false);
    }
  };

  const parsed = uploadedResume?.parsedData || {};

  return (
    <div className="max-w-5xl space-y-6">
      <Card>
        <CardHeader
          title="Upload Resume"
          subtitle="Import a text-based PDF or DOCX resume to extract structured sections and run ATS + AI analysis."
          action={<Badge variant="blue">PDF &amp; DOCX • Max 5 MB</Badge>}
        />

        <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-5" noValidate>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Resume title"
              placeholder="e.g. Full-Stack Engineer Resume"
              error={errors.title?.message}
              {...register('title', {
                required: 'Please provide a title for this resume',
                minLength: { value: 2, message: 'Title must be at least 2 characters' },
                maxLength: { value: 120, message: 'Title cannot exceed 120 characters' },
              })}
            />

            <Input
              label="Target role (optional)"
              placeholder="e.g. Backend Engineer"
              error={errors.targetRole?.message}
              {...register('targetRole', {
                maxLength: { value: 100, message: 'Target role cannot exceed 100 characters' },
              })}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              Resume document
            </label>
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragging(false);
                validateAndSetFile(e.dataTransfer.files?.[0]);
              }}
              className={`rounded-xl border-2 border-dashed p-8 text-center transition-colors ${
                isDragging
                  ? 'border-blue-600 bg-blue-50/60'
                  : 'border-slate-200 bg-slate-50/70 hover:border-slate-300'
              }`}
            >
              <UploadCloud className="mx-auto h-9 w-9 text-navy-800" aria-hidden="true" />
              <p className="mt-3 text-sm font-semibold text-slate-900">
                Drag and drop your resume here
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Supports text-selectable PDF or DOCX files up to 5 MB. Files are processed in memory
                and not stored on local disk.
              </p>
              <label className="mt-4 inline-flex cursor-pointer items-center justify-center rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 shadow-xs hover:bg-slate-50">
                Browse Files
                <input
                  type="file"
                  accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                  className="sr-only"
                  onChange={(e) => validateAndSetFile(e.target.files?.[0])}
                />
              </label>
            </div>

            {fileError && (
              <div
                className="mt-3 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-xs font-medium text-red-700"
                role="alert"
              >
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{fileError}</span>
              </div>
            )}

            {selectedFile && (
              <div className="mt-3 rounded-lg border border-slate-200 bg-white p-4 space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <FileText className="h-5 w-5 text-blue-700 shrink-0" />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-slate-900">
                        {selectedFile.name}
                      </p>
                      <p className="text-xs text-slate-500">
                        {(selectedFile.size / 1024).toFixed(1)} KB
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {previewUrl && (
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        onClick={() => setShowPreview((prev) => !prev)}
                      >
                        <Eye className="h-3.5 w-3.5" />
                        <span>{showPreview ? 'Hide Preview' : 'Preview PDF'}</span>
                      </Button>
                    )}
                    <button
                      type="button"
                      onClick={clearSelectedFile}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                      aria-label="Remove selected file"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {isUploading && (
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs text-slate-600">
                      <span>Uploading &amp; extracting text...</span>
                      <span className="font-semibold">{uploadProgress}%</span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full bg-navy-900 transition-all duration-200"
                        style={{ width: `${uploadProgress}%` }}
                      />
                    </div>
                  </div>
                )}

                {previewUrl && showPreview && (
                  <div className="overflow-hidden rounded-lg border border-slate-200 bg-slate-50">
                    <iframe
                      title="PDF Resume Preview"
                      src={previewUrl}
                      className="h-80 w-full"
                    />
                  </div>
                )}
              </div>
            )}
          </div>

          {serverError && (
            <div
              className={`flex items-start gap-2.5 rounded-lg border p-4 text-sm ${
                isOcrError
                  ? 'border-amber-200 bg-amber-50 text-amber-900'
                  : 'border-red-200 bg-red-50 text-red-700'
              }`}
              role="alert"
            >
              {isOcrError ? (
                <ScanText className="h-5 w-5 shrink-0 mt-0.5 text-amber-700" />
              ) : (
                <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" />
              )}
              <div>
                <p className="font-semibold">
                  {isOcrError ? 'OCR Required for Scanned PDF' : 'Upload Could Not Be Completed'}
                </p>
                <p className="mt-0.5 text-xs leading-relaxed">{serverError}</p>
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-end gap-3">
            <Link to="/dashboard/resumes">
              <Button type="button" variant="secondary">
                View My Resumes
              </Button>
            </Link>
            <Button type="submit" variant="primary" isLoading={isUploading}>
              {isUploading ? 'Processing Resume...' : 'Upload & Extract Resume'}
            </Button>
          </div>
        </form>
      </Card>

      {/* Extracted Resume Summary & Analyze CTA */}
      {uploadedResume && (
        <Card className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-4">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
              <div>
                <h3 className="text-base font-semibold text-slate-900">
                  Resume Saved &amp; Text Extracted
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {uploadedResume.extractionMeta?.wordCount || 0} words extracted via{' '}
                  {uploadedResume.extractionMeta?.method} ({uploadedResume.extractionMeta?.pageCount || 1}{' '}
                  page{uploadedResume.extractionMeta?.pageCount === 1 ? '' : 's'})
                </p>
              </div>
            </div>

            <Button
              type="button"
              variant="accent"
              size="lg"
              isLoading={isAnalyzing}
              onClick={handleAnalyzeNow}
            >
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              <span>{isAnalyzing ? 'Analyzing with Gemini AI...' : 'Run AI & ATS Analysis'}</span>
            </Button>
          </div>

          {analysisError && (
            <div
              className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 p-3.5 text-xs text-red-700"
              role="alert"
            >
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{analysisError}</span>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
            <div className="rounded-lg border border-slate-200/80 bg-slate-50/70 p-3.5">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Detected Candidate
              </p>
              <p className="mt-1 font-medium text-slate-900">
                {parsed.name || 'Not detected'}
              </p>
              <p className="text-xs text-slate-600 mt-0.5">{parsed.email || 'No email detected'}</p>
              <p className="text-xs text-slate-600">{parsed.phone || 'No phone detected'}</p>
            </div>

            <div className="rounded-lg border border-slate-200/80 bg-slate-50/70 p-3.5">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Sections Detected
              </p>
              <ul className="mt-1.5 space-y-1 text-xs text-slate-700">
                <li>Experience entries: {parsed.experience?.length || 0}</li>
                <li>Education entries: {parsed.education?.length || 0}</li>
                <li>Projects: {parsed.projects?.length || 0}</li>
                <li>Certifications: {parsed.certifications?.length || 0}</li>
              </ul>
            </div>

            <div className="rounded-lg border border-slate-200/80 bg-slate-50/70 p-3.5">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Extracted Skills
              </p>
              <p className="mt-1 text-xs text-slate-700">
                Technical: {parsed.technicalSkills?.length || 0} • Soft:{' '}
                {parsed.softSkills?.length || 0}
              </p>
              {parsed.skills?.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1">
                  {parsed.skills.slice(0, 8).map((skill) => (
                    <span
                      key={skill}
                      className="rounded border border-slate-200 bg-white px-1.5 py-0.5 text-[11px] text-slate-700"
                    >
                      {skill}
                    </span>
                  ))}
                  {parsed.skills.length > 8 && (
                    <span className="text-[11px] text-slate-500">
                      +{parsed.skills.length - 8} more
                    </span>
                  )}
                </div>
              )}
            </div>
          </div>

          {parsed.summary && (
            <div className="rounded-lg border border-slate-200/80 bg-slate-50/50 p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Extracted Summary
              </p>
              <p className="mt-1.5 text-xs text-slate-700 leading-relaxed">{parsed.summary}</p>
            </div>
          )}
        </Card>
      )}
    </div>
  );
}
