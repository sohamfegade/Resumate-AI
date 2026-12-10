import { pdf } from '@react-pdf/renderer';
import {
  ArrowDown,
  ArrowUp,
  Download,
  Eye,
  FilePlus2,
  Plus,
  Save,
  Trash2,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ResumeHtmlPreview } from '../components/builder/ResumeHtmlPreview';
import { ResumePdfDocument } from '../components/builder/ResumePdfDocument';
import { Badge } from '../components/common/Badge';
import { Button } from '../components/common/Button';
import { Card, CardHeader } from '../components/common/Card';
import { Input } from '../components/common/Input';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { extractApiError } from '../services/api';
import {
  createBuilderResume,
  getResumeById,
  listResumes,
  updateBuilderResume,
} from '../services/resumeService';

const ALL_SECTIONS = [
  { key: 'summary', label: 'Summary' },
  { key: 'experience', label: 'Work Experience' },
  { key: 'education', label: 'Education' },
  { key: 'skills', label: 'Skills' },
  { key: 'projects', label: 'Projects' },
  { key: 'certifications', label: 'Certifications' },
  { key: 'achievements', label: 'Achievements' },
];

const STUDENT_ORDER = [
  'summary',
  'education',
  'projects',
  'skills',
  'experience',
  'certifications',
  'achievements',
];

const TEMPLATES = [
  { id: 'modern', name: 'Modern Professional', description: 'Navy header accent & balanced hierarchy' },
  { id: 'minimal', name: 'Minimal ATS-Friendly', description: 'Clean monochrome layout for parsers' },
  { id: 'student', name: 'Student / Fresher', description: 'Highlights education, GPA & projects' },
];

function buildInitialParsedData(user) {
  return {
    name: user?.name || '',
    headline: user?.profile?.headline || user?.profile?.targetRole || user?.profile?.currentRole || '',
    email: user?.email || '',
    phone: user?.profile?.phone || '',
    location: user?.profile?.location || '',
    linkedinUrl: user?.profile?.linkedinUrl || '',
    portfolioUrl: user?.profile?.portfolioUrl || '',
    summary: user?.profile?.bio || '',
    experience: [],
    education: [],
    skills: [...(user?.profile?.skills || [])],
    projects: [],
    certifications: [],
    achievements: [],
  };
}

export function ResumeBuilderPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const [savedResumes, setSavedResumes] = useState([]);
  const [activeResumeId, setActiveResumeId] = useState(searchParams.get('resumeId') || '');
  const [title, setTitle] = useState('My Professional Resume');
  const [targetRole, setTargetRole] = useState(user?.profile?.targetRole || '');
  const [template, setTemplate] = useState('modern');
  const [sectionOrder, setSectionOrder] = useState(ALL_SECTIONS.map((s) => s.key));
  const [parsedData, setParsedData] = useState(() => buildInitialParsedData(user));

  const [activeTab, setActiveTab] = useState('personal');
  const [skillInput, setSkillInput] = useState('');
  const [certInput, setCertInput] = useState('');
  const [achievementInput, setAchievementInput] = useState('');
  const [formError, setFormError] = useState('');

  const [previewMode, setPreviewMode] = useState('html'); // 'html' | 'pdf'
  const [pdfPreviewUrl, setPdfPreviewUrl] = useState('');
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  const loadBuilderContext = useCallback(async () => {
    setIsLoading(true);
    try {
      const resumes = await listResumes();
      setSavedResumes(resumes);

      const requestedId = searchParams.get('resumeId');
      if (requestedId) {
        const { resume } = await getResumeById(requestedId);
        setActiveResumeId(resume._id);
        setTitle(resume.title || 'My Resume');
        setTargetRole(resume.targetRole || '');
        setTemplate(resume.template || 'modern');
        setSectionOrder(
          resume.sectionOrder?.length ? resume.sectionOrder : ALL_SECTIONS.map((s) => s.key)
        );
        setParsedData({
          ...buildInitialParsedData(user),
          ...(resume.parsedData || {}),
        });
      }
    } catch (error) {
      const parsed = extractApiError(error, 'Failed to load Resume Builder data.');
      showToast({ title: 'Load Error', message: parsed.message, type: 'error' });
    } finally {
      setIsLoading(false);
    }
  }, [searchParams, user, showToast]);

  useEffect(() => {
    loadBuilderContext();
  }, [loadBuilderContext]);

  useEffect(() => {
    return () => {
      if (pdfPreviewUrl) {
        URL.revokeObjectURL(pdfPreviewUrl);
      }
    };
  }, [pdfPreviewUrl]);

  const handleLoadResume = async (nextId) => {
    if (!nextId) {
      handleStartNew();
      return;
    }
    setSearchParams({ resumeId: nextId });
  };

  const handleStartNew = () => {
    setActiveResumeId('');
    setSearchParams({});
    setTitle('New Resume Draft');
    setTargetRole(user?.profile?.targetRole || '');
    setTemplate('modern');
    setSectionOrder(ALL_SECTIONS.map((s) => s.key));
    setParsedData(buildInitialParsedData(user));
    setPreviewMode('html');
    setFormError('');
  };

  const handleTemplateSelect = (nextTemplate) => {
    setTemplate(nextTemplate);
    if (nextTemplate === 'student' && !activeResumeId) {
      setSectionOrder(STUDENT_ORDER);
    }
  };

  const handlePersonalChange = (field) => (e) => {
    setParsedData((prev) => ({ ...prev, [field]: e.target.value }));
  };

  // Section ordering & add/delete section controls
  const moveSection = (index, direction) => {
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= sectionOrder.length) return;
    const copy = [...sectionOrder];
    [copy[index], copy[targetIdx]] = [copy[targetIdx], copy[index]];
    setSectionOrder(copy);
  };

  const removeSectionFromOrder = (key) => {
    setSectionOrder((prev) => prev.filter((item) => item !== key));
    if (activeTab === key) setActiveTab('personal');
  };

  const addSectionToOrder = (key) => {
    if (!sectionOrder.includes(key)) {
      setSectionOrder((prev) => [...prev, key]);
      setActiveTab(key);
    }
  };

  // Experience handlers
  const addExperience = () => {
    setParsedData((prev) => ({
      ...prev,
      experience: [
        ...(prev.experience || []),
        {
          title: '',
          company: '',
          location: '',
          startDate: '',
          endDate: '',
          isCurrent: false,
          bullets: [''],
        },
      ],
    }));
  };

  const updateExperience = (idx, field, value) => {
    setParsedData((prev) => ({
      ...prev,
      experience: prev.experience.map((item, i) => (i === idx ? { ...item, [field]: value } : item)),
    }));
  };

  const removeExperience = (idx) => {
    setParsedData((prev) => ({
      ...prev,
      experience: prev.experience.filter((_, i) => i !== idx),
    }));
  };

  // Education handlers
  const addEducation = () => {
    setParsedData((prev) => ({
      ...prev,
      education: [
        ...(prev.education || []),
        { institution: '', degree: '', fieldOfStudy: '', graduationYear: '', gpa: '' },
      ],
    }));
  };

  const updateEducation = (idx, field, value) => {
    setParsedData((prev) => ({
      ...prev,
      education: prev.education.map((item, i) => (i === idx ? { ...item, [field]: value } : item)),
    }));
  };

  const removeEducation = (idx) => {
    setParsedData((prev) => ({
      ...prev,
      education: prev.education.filter((_, i) => i !== idx),
    }));
  };

  // Project handlers
  const addProject = () => {
    setParsedData((prev) => ({
      ...prev,
      projects: [
        ...(prev.projects || []),
        { name: '', description: '', technologies: [] },
      ],
    }));
  };

  const updateProject = (idx, field, value) => {
    setParsedData((prev) => ({
      ...prev,
      projects: prev.projects.map((item, i) => (i === idx ? { ...item, [field]: value } : item)),
    }));
  };

  const removeProject = (idx) => {
    setParsedData((prev) => ({
      ...prev,
      projects: prev.projects.filter((_, i) => i !== idx),
    }));
  };

  // List helpers for Skills, Certifications, Achievements
  const addListTag = (field, rawValue, clearSetter) => {
    const items = rawValue
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (items.length === 0) return;
    setParsedData((prev) => {
      const existing = prev[field] || [];
      const merged = [...existing];
      for (const item of items) {
        if (!merged.some((e) => e.toLowerCase() === item.toLowerCase())) {
          merged.push(item);
        }
      }
      return { ...prev, [field]: merged };
    });
    clearSetter('');
  };

  const removeListTag = (field, index) => {
    setParsedData((prev) => ({
      ...prev,
      [field]: (prev[field] || []).filter((_, i) => i !== index),
    }));
  };

  const handleSave = async () => {
    setFormError('');
    if (!title.trim() || title.trim().length < 2) {
      setFormError('Please provide a resume title (at least 2 characters).');
      return;
    }
    if (!parsedData.name?.trim()) {
      setFormError('Please enter your full name under Personal Info.');
      setActiveTab('personal');
      return;
    }

    setIsSaving(true);
    try {
      const payload = {
        title: title.trim(),
        targetRole: targetRole.trim(),
        template,
        sectionOrder,
        parsedData,
      };

      const saved = activeResumeId
        ? await updateBuilderResume(activeResumeId, payload)
        : await createBuilderResume(payload);

      setActiveResumeId(saved._id);
      setSearchParams({ resumeId: saved._id });
      const refreshedList = await listResumes();
      setSavedResumes(refreshedList);

      showToast({
        title: 'Resume Saved',
        message: `"${saved.title}" was saved to your MongoDB workspace.`,
        type: 'success',
      });
    } catch (error) {
      const parsed = extractApiError(error, 'Unable to save resume changes.');
      setFormError(parsed.message);
      showToast({ title: 'Save Failed', message: parsed.message, type: 'error' });
    } finally {
      setIsSaving(false);
    }
  };

  const generatePdfBlob = async () => {
    const doc = (
      <ResumePdfDocument
        resumeData={parsedData}
        template={template}
        sectionOrder={sectionOrder}
      />
    );
    return pdf(doc).toBlob();
  };

  const handleTogglePdfPreview = async () => {
    if (previewMode === 'pdf') {
      setPreviewMode('html');
      return;
    }

    setIsGeneratingPdf(true);
    try {
      const blob = await generatePdfBlob();
      if (pdfPreviewUrl) URL.revokeObjectURL(pdfPreviewUrl);
      const url = URL.createObjectURL(blob);
      setPdfPreviewUrl(url);
      setPreviewMode('pdf');
    } catch (error) {
      showToast({
        title: 'PDF Preview Error',
        message: error?.message || 'Could not generate PDF preview.',
        type: 'error',
      });
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  const handleDownloadPdf = async () => {
    setIsGeneratingPdf(true);
    try {
      const blob = await generatePdfBlob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      const fileSlug = (parsedData.name || title || 'resumate-resume')
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');
      link.href = url;
      link.download = `${fileSlug || 'resume'}.pdf`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);

      showToast({
        title: 'PDF Downloaded',
        message: 'Your A4 ATS-friendly PDF resume has been downloaded.',
        type: 'success',
      });
    } catch (error) {
      showToast({
        title: 'PDF Export Failed',
        message: error?.message || 'Unable to generate PDF download.',
        type: 'error',
      });
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  if (isLoading) {
    return <LoadingSpinner label="Loading Resume Builder..." />;
  }

  const hiddenSections = ALL_SECTIONS.filter((s) => !sectionOrder.includes(s.key));

  return (
    <div className="space-y-6">
      {/* Top Toolbar */}
      <Card className="p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3 flex-1">
            <select
              aria-label="Load existing resume"
              value={activeResumeId}
              onChange={(e) => handleLoadResume(e.target.value)}
              className="w-full sm:w-64 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-navy-700 focus:outline-none focus:ring-2 focus:ring-blue-100"
            >
              <option value="">New Unsaved Draft</option>
              {savedResumes.map((r) => (
                <option key={r._id} value={r._id}>
                  {r.title} ({r.fileType?.toUpperCase()})
                </option>
              ))}
            </select>

            <Button variant="secondary" size="sm" onClick={handleStartNew}>
              <FilePlus2 className="h-3.5 w-3.5" />
              <span>New Resume</span>
            </Button>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Button
              variant="secondary"
              size="md"
              isLoading={isGeneratingPdf && previewMode !== 'pdf'}
              onClick={handleTogglePdfPreview}
            >
              <Eye className="h-4 w-4" />
              <span>{previewMode === 'pdf' ? 'Live HTML View' : 'Preview A4 PDF'}</span>
            </Button>

            <Button
              variant="secondary"
              size="md"
              isLoading={isGeneratingPdf}
              onClick={handleDownloadPdf}
            >
              <Download className="h-4 w-4" />
              <span>Download PDF</span>
            </Button>

            <Button variant="primary" size="md" isLoading={isSaving} onClick={handleSave}>
              <Save className="h-4 w-4" />
              <span>{activeResumeId ? 'Save Changes' : 'Save Resume'}</span>
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 pt-2 border-t border-slate-100">
          <div className="md:col-span-4">
            <Input
              label="Resume title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Software Engineer Resume"
            />
          </div>
          <div className="md:col-span-3">
            <Input
              label="Target role"
              value={targetRole}
              onChange={(e) => setTargetRole(e.target.value)}
              placeholder="e.g. Backend Engineer"
            />
          </div>
          <div className="md:col-span-5 space-y-1.5">
            <span className="block text-sm font-medium text-slate-700">A4 Template</span>
            <div className="grid grid-cols-3 gap-2">
              {TEMPLATES.map((tpl) => (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => handleTemplateSelect(tpl.id)}
                  className={`rounded-lg border px-2.5 py-2 text-left transition-colors ${
                    template === tpl.id
                      ? 'border-navy-900 bg-blue-50/70 text-navy-900'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <p className="text-xs font-semibold truncate">{tpl.name}</p>
                </button>
              ))}
            </div>
          </div>
        </div>

        {formError && (
          <p className="text-xs font-medium text-red-600" role="alert">
            {formError}
          </p>
        )}
      </Card>

      {/* Main Split Editor + A4 Preview */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Left: Section Manager & Editor */}
        <Card className="xl:col-span-5 space-y-5">
          <CardHeader
            title="Sections &amp; Content"
            subtitle="Edit fields or reorder sections in the live resume"
          />

          {/* Section Order & Tab Switcher */}
          <div className="space-y-2">
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setActiveTab('personal')}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                  activeTab === 'personal'
                    ? 'bg-navy-900 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                Personal Info
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('order')}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                  activeTab === 'order'
                    ? 'bg-navy-900 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                Arrange Sections
              </button>
            </div>

            <div className="flex flex-wrap gap-1.5 pt-1 border-b border-slate-200 pb-3">
              {sectionOrder.map((key) => {
                const meta = ALL_SECTIONS.find((s) => s.key === key);
                if (!meta) return null;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setActiveTab(key)}
                    className={`rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
                      activeTab === key
                        ? 'bg-blue-700 text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200/80 hover:text-slate-900'
                    }`}
                  >
                    {meta.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Active Tab Content */}
          <div className="space-y-4">
            {activeTab === 'personal' && (
              <>
                <Input
                  label="Full name"
                  value={parsedData.name || ''}
                  onChange={handlePersonalChange('name')}
                  placeholder="Alex Morgan"
                />
                <Input
                  label="Professional headline"
                  value={parsedData.headline || ''}
                  onChange={handlePersonalChange('headline')}
                  placeholder="e.g. Full-Stack Software Engineer"
                />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <Input
                    label="Email"
                    type="email"
                    value={parsedData.email || ''}
                    onChange={handlePersonalChange('email')}
                  />
                  <Input
                    label="Phone"
                    value={parsedData.phone || ''}
                    onChange={handlePersonalChange('phone')}
                  />
                </div>
                <Input
                  label="Location"
                  value={parsedData.location || ''}
                  onChange={handlePersonalChange('location')}
                  placeholder="City, State"
                />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <Input
                    label="LinkedIn URL"
                    value={parsedData.linkedinUrl || ''}
                    onChange={handlePersonalChange('linkedinUrl')}
                    placeholder="https://linkedin.com/in/..."
                  />
                  <Input
                    label="Portfolio / GitHub"
                    value={parsedData.portfolioUrl || ''}
                    onChange={handlePersonalChange('portfolioUrl')}
                    placeholder="https://github.com/..."
                  />
                </div>
              </>
            )}

            {activeTab === 'order' && (
              <div className="space-y-4">
                <p className="text-xs text-slate-600">
                  Move sections up or down, or remove optional sections from this resume.
                </p>
                <div className="space-y-2">
                  {sectionOrder.map((key, idx) => {
                    const meta = ALL_SECTIONS.find((s) => s.key === key);
                    return (
                      <div
                        key={key}
                        className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2"
                      >
                        <span className="text-xs font-semibold text-slate-800">
                          {meta?.label || key}
                        </span>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => moveSection(idx, -1)}
                            className="rounded p-1 text-slate-500 hover:bg-white disabled:opacity-30"
                            aria-label={`Move ${meta?.label} up`}
                          >
                            <ArrowUp className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === sectionOrder.length - 1}
                            onClick={() => moveSection(idx, 1)}
                            className="rounded p-1 text-slate-500 hover:bg-white disabled:opacity-30"
                            aria-label={`Move ${meta?.label} down`}
                          >
                            <ArrowDown className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => removeSectionFromOrder(key)}
                            className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600"
                            aria-label={`Remove ${meta?.label}`}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {hiddenSections.length > 0 && (
                  <div className="pt-2 border-t border-slate-200 space-y-2">
                    <p className="text-xs font-semibold text-slate-600">Add removed section:</p>
                    <div className="flex flex-wrap gap-1.5">
                      {hiddenSections.map((sec) => (
                        <Button
                          key={sec.key}
                          variant="secondary"
                          size="sm"
                          onClick={() => addSectionToOrder(sec.key)}
                        >
                          <Plus className="h-3.5 w-3.5" />
                          <span>{sec.label}</span>
                        </Button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {activeTab === 'summary' && (
              <div className="space-y-1.5">
                <label htmlFor="builder-summary" className="block text-sm font-medium text-slate-700">
                  Professional summary
                </label>
                <textarea
                  id="builder-summary"
                  rows={6}
                  value={parsedData.summary || ''}
                  onChange={handlePersonalChange('summary')}
                  placeholder="Concise 2-3 sentence summary highlighting your core stack, experience, and measurable impact..."
                  className="block w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-navy-700 focus:outline-none focus:ring-2 focus:ring-blue-100"
                />
              </div>
            )}

            {activeTab === 'experience' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <p className="text-xs text-slate-600">Add and manage work experience entries.</p>
                  <Button variant="secondary" size="sm" onClick={addExperience}>
                    <Plus className="h-3.5 w-3.5" />
                    <span>Add Role</span>
                  </Button>
                </div>

                {(parsedData.experience || []).map((exp, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl border border-slate-200 bg-slate-50/50 p-4 space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-slate-700">Role #{idx + 1}</span>
                      <button
                        type="button"
                        onClick={() => removeExperience(idx)}
                        className="text-xs text-red-600 hover:underline flex items-center gap-1"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>Remove</span>
                      </button>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <Input
                        label="Job title"
                        value={exp.title || ''}
                        onChange={(e) => updateExperience(idx, 'title', e.target.value)}
                      />
                      <Input
                        label="Company"
                        value={exp.company || ''}
                        onChange={(e) => updateExperience(idx, 'company', e.target.value)}
                      />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <Input
                        label="Start"
                        placeholder="Jan 2023"
                        value={exp.startDate || ''}
                        onChange={(e) => updateExperience(idx, 'startDate', e.target.value)}
                      />
                      <Input
                        label="End"
                        placeholder="Present"
                        disabled={exp.isCurrent}
                        value={exp.isCurrent ? 'Present' : exp.endDate || ''}
                        onChange={(e) => updateExperience(idx, 'endDate', e.target.value)}
                      />
                      <Input
                        label="Location"
                        value={exp.location || ''}
                        onChange={(e) => updateExperience(idx, 'location', e.target.value)}
                      />
                    </div>
                    <label className="inline-flex items-center gap-2 text-xs text-slate-700">
                      <input
                        type="checkbox"
                        checked={Boolean(exp.isCurrent)}
                        onChange={(e) => updateExperience(idx, 'isCurrent', e.target.checked)}
                        className="rounded border-slate-300 text-navy-900 focus:ring-blue-500"
                      />
                      <span>I currently work in this role</span>
                    </label>
                    <div className="space-y-1">
                      <label className="block text-xs font-medium text-slate-700">
                        Achievement bullets (one per line)
                      </label>
                      <textarea
                        rows={3}
                        value={(exp.bullets || []).join('\n')}
                        onChange={(e) =>
                          updateExperience(idx, 'bullets', e.target.value.split('\n'))
                        }
                        placeholder="Built REST APIs serving..."
                        className="block w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-navy-700 focus:outline-none focus:ring-2 focus:ring-blue-100"
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}

            {activeTab === 'education' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <p className="text-xs text-slate-600">Add degrees or academic credentials.</p>
                  <Button variant="secondary" size="sm" onClick={addEducation}>
                    <Plus className="h-3.5 w-3.5" />
                    <span>Add Education</span>
                  </Button>
                </div>

                {(parsedData.education || []).map((edu, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl border border-slate-200 bg-slate-50/50 p-4 space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-slate-700">
                        Education #{idx + 1}
                      </span>
                      <button
                        type="button"
                        onClick={() => removeEducation(idx)}
                        className="text-xs text-red-600 hover:underline flex items-center gap-1"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>Remove</span>
                      </button>
                    </div>
                    <Input
                      label="Institution"
                      value={edu.institution || ''}
                      onChange={(e) => updateEducation(idx, 'institution', e.target.value)}
                    />
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <Input
                        label="Degree"
                        placeholder="B.S."
                        value={edu.degree || ''}
                        onChange={(e) => updateEducation(idx, 'degree', e.target.value)}
                      />
                      <Input
                        label="Field of study"
                        placeholder="Computer Science"
                        value={edu.fieldOfStudy || ''}
                        onChange={(e) => updateEducation(idx, 'fieldOfStudy', e.target.value)}
                      />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <Input
                        label="Graduation year"
                        placeholder="2025"
                        value={edu.graduationYear || ''}
                        onChange={(e) => updateEducation(idx, 'graduationYear', e.target.value)}
                      />
                      <Input
                        label="GPA (optional)"
                        placeholder="3.8 / 4.0"
                        value={edu.gpa || ''}
                        onChange={(e) => updateEducation(idx, 'gpa', e.target.value)}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}

            {activeTab === 'skills' && (
              <div className="space-y-3">
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={skillInput}
                    onChange={(e) => setSkillInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        addListTag('skills', skillInput, setSkillInput);
                      }
                    }}
                    placeholder="Add skills (comma-separated, e.g. React, Node.js)"
                    className="flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-navy-700 focus:outline-none focus:ring-2 focus:ring-blue-100"
                  />
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => addListTag('skills', skillInput, setSkillInput)}
                  >
                    Add
                  </Button>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {(parsedData.skills || []).map((skill, idx) => (
                    <span
                      key={skill}
                      className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700"
                    >
                      <span>{skill}</span>
                      <button
                        type="button"
                        onClick={() => removeListTag('skills', idx)}
                        className="text-slate-400 hover:text-red-600"
                        aria-label={`Remove ${skill}`}
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
              </div>
            )}

            {activeTab === 'projects' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <p className="text-xs text-slate-600">Highlight technical or academic projects.</p>
                  <Button variant="secondary" size="sm" onClick={addProject}>
                    <Plus className="h-3.5 w-3.5" />
                    <span>Add Project</span>
                  </Button>
                </div>

                {(parsedData.projects || []).map((proj, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl border border-slate-200 bg-slate-50/50 p-4 space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-slate-700">
                        Project #{idx + 1}
                      </span>
                      <button
                        type="button"
                        onClick={() => removeProject(idx)}
                        className="text-xs text-red-600 hover:underline flex items-center gap-1"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>Remove</span>
                      </button>
                    </div>
                    <Input
                      label="Project name"
                      value={proj.name || ''}
                      onChange={(e) => updateProject(idx, 'name', e.target.value)}
                    />
                    <Input
                      label="Technologies (comma-separated)"
                      value={(proj.technologies || []).join(', ')}
                      onChange={(e) =>
                        updateProject(
                          idx,
                          'technologies',
                          e.target.value
                            .split(',')
                            .map((t) => t.trim())
                            .filter(Boolean)
                        )
                      }
                    />
                    <div className="space-y-1">
                      <label className="block text-xs font-medium text-slate-700">
                        Description &amp; outcome
                      </label>
                      <textarea
                        rows={3}
                        value={proj.description || ''}
                        onChange={(e) => updateProject(idx, 'description', e.target.value)}
                        className="block w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-navy-700 focus:outline-none focus:ring-2 focus:ring-blue-100"
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}

            {activeTab === 'certifications' && (
              <div className="space-y-3">
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={certInput}
                    onChange={(e) => setCertInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        addListTag('certifications', certInput, setCertInput);
                      }
                    }}
                    placeholder="e.g. AWS Certified Developer – Associate"
                    className="flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-navy-700 focus:outline-none focus:ring-2 focus:ring-blue-100"
                  />
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => addListTag('certifications', certInput, setCertInput)}
                  >
                    Add
                  </Button>
                </div>
                <ul className="space-y-2">
                  {(parsedData.certifications || []).map((cert, idx) => (
                    <li
                      key={idx}
                      className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-800"
                    >
                      <span>{cert}</span>
                      <button
                        type="button"
                        onClick={() => removeListTag('certifications', idx)}
                        className="text-slate-400 hover:text-red-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {activeTab === 'achievements' && (
              <div className="space-y-3">
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={achievementInput}
                    onChange={(e) => setAchievementInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        addListTag('achievements', achievementInput, setAchievementInput);
                      }
                    }}
                    placeholder="e.g. Winner, University Hackathon 2025"
                    className="flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-navy-700 focus:outline-none focus:ring-2 focus:ring-blue-100"
                  />
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() =>
                      addListTag('achievements', achievementInput, setAchievementInput)
                    }
                  >
                    Add
                  </Button>
                </div>
                <ul className="space-y-2">
                  {(parsedData.achievements || []).map((ach, idx) => (
                    <li
                      key={idx}
                      className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-800"
                    >
                      <span>{ach}</span>
                      <button
                        type="button"
                        onClick={() => removeListTag('achievements', idx)}
                        className="text-slate-400 hover:text-red-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </Card>

        {/* Right: Responsive A4 Preview / PDF Preview */}
        <div className="xl:col-span-7 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 px-1">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                {previewMode === 'pdf' ? 'A4 PDF Export Preview' : 'Live A4 Document Preview'}
              </span>
              <Badge variant="navy">
                {TEMPLATES.find((t) => t.id === template)?.name}
              </Badge>
            </div>
            <span className="text-xs text-slate-500">A4 (210 × 297 mm) • ATS-Readable</span>
          </div>

          {previewMode === 'pdf' && pdfPreviewUrl ? (
            <div className="rounded-xl border border-slate-200 bg-white p-2 shadow-card">
              <iframe
                title="A4 Resume PDF Preview"
                src={pdfPreviewUrl}
                className="h-[760px] w-full rounded-lg"
              />
            </div>
          ) : (
            <ResumeHtmlPreview
              resumeData={parsedData}
              template={template}
              sectionOrder={sectionOrder}
            />
          )}
        </div>
      </div>
    </div>
  );
}
