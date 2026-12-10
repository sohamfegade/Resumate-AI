import path from 'node:path';
import { detectValidatedFileType } from '../middleware/uploadMiddleware.js';
import { Analysis } from '../models/Analysis.js';
import { ImprovementReport } from '../models/ImprovementReport.js';
import { MatchReport } from '../models/MatchReport.js';
import { DEFAULT_SECTION_ORDER, Resume } from '../models/Resume.js';
import { ApiError } from '../utils/ApiError.js';
import { extractTextFromFile, parseResumeSections } from './extractionService.js';

const ALLOWED_TEMPLATES = new Set(['modern', 'minimal', 'student']);
const ALLOWED_SECTIONS = new Set(DEFAULT_SECTION_ORDER);

/**
 * Synthesize clean plain text from structured builder sections so builder resumes
 * can be evaluated by the ATS rules engine, Gemini AI analyzer, and Job Matcher.
 */
export function buildRawTextFromParsedData(parsedData = {}, sectionOrder = DEFAULT_SECTION_ORDER) {
  const lines = [];
  if (parsedData.name) lines.push(parsedData.name);
  if (parsedData.headline) lines.push(parsedData.headline);

  const contactParts = [
    parsedData.email,
    parsedData.phone,
    parsedData.location,
    parsedData.linkedinUrl,
    parsedData.portfolioUrl,
  ].filter(Boolean);
  if (contactParts.length > 0) lines.push(contactParts.join(' | '));

  const order = Array.isArray(sectionOrder) && sectionOrder.length > 0 ? sectionOrder : DEFAULT_SECTION_ORDER;

  for (const sectionKey of order) {
    if (sectionKey === 'summary' && parsedData.summary?.trim()) {
      lines.push('', 'Summary', parsedData.summary.trim());
    } else if (sectionKey === 'experience' && parsedData.experience?.length > 0) {
      lines.push('', 'Experience');
      for (const exp of parsedData.experience) {
        const dateSpan = [exp.startDate, exp.isCurrent ? 'Present' : exp.endDate].filter(Boolean).join(' - ');
        lines.push(`${exp.title || 'Role'}${exp.company ? ` - ${exp.company}` : ''}${dateSpan ? ` | ${dateSpan}` : ''}`);
        for (const bullet of exp.bullets || []) {
          if (bullet.trim()) lines.push(`- ${bullet.trim()}`);
        }
      }
    } else if (sectionKey === 'education' && parsedData.education?.length > 0) {
      lines.push('', 'Education');
      for (const edu of parsedData.education) {
        const eduParts = [edu.degree, edu.fieldOfStudy, edu.institution, edu.graduationYear].filter(Boolean);
        if (eduParts.length > 0) lines.push(eduParts.join(', '));
      }
    } else if (sectionKey === 'skills') {
      const mergedSkills = [
        ...(parsedData.skills || []),
        ...(parsedData.technicalSkills || []),
        ...(parsedData.softSkills || []),
      ];
      const uniqueSkills = [...new Set(mergedSkills.map((s) => String(s).trim()).filter(Boolean))];
      if (uniqueSkills.length > 0) {
        lines.push('', 'Skills', uniqueSkills.join(', '));
      }
    } else if (sectionKey === 'projects' && parsedData.projects?.length > 0) {
      lines.push('', 'Projects');
      for (const proj of parsedData.projects) {
        const tech = proj.technologies?.length ? ` (${proj.technologies.join(', ')})` : '';
        lines.push(`${proj.name || 'Project'}${tech}${proj.description ? ` | ${proj.description}` : ''}`);
      }
    } else if (sectionKey === 'certifications' && parsedData.certifications?.length > 0) {
      lines.push('', 'Certifications');
      for (const cert of parsedData.certifications) {
        if (cert.trim()) lines.push(`- ${cert.trim()}`);
      }
    } else if (sectionKey === 'achievements' && parsedData.achievements?.length > 0) {
      lines.push('', 'Achievements');
      for (const ach of parsedData.achievements) {
        if (ach.trim()) lines.push(`- ${ach.trim()}`);
      }
    }
  }

  return lines.join('\n').trim();
}

function sanitizeParsedData(input = {}) {
  const cleanString = (val, max = 500) => (typeof val === 'string' ? val.trim().slice(0, max) : '');
  const cleanArray = (arr, maxItems = 40, maxLen = 180) =>
    Array.isArray(arr)
      ? arr.map((item) => cleanString(item, maxLen)).filter(Boolean).slice(0, maxItems)
      : [];

  const skills = cleanArray(input.skills, 80, 60);
  const technicalSkills = cleanArray(input.technicalSkills, 60, 60);
  const softSkills = cleanArray(input.softSkills, 30, 60);
  const combinedSkills =
    skills.length > 0 ? skills : [...new Set([...technicalSkills, ...softSkills])];

  return {
    name: cleanString(input.name, 100),
    headline: cleanString(input.headline, 140),
    email: cleanString(input.email, 140),
    phone: cleanString(input.phone, 40),
    location: cleanString(input.location, 120),
    linkedinUrl: cleanString(input.linkedinUrl, 250),
    portfolioUrl: cleanString(input.portfolioUrl, 250),
    summary: cleanString(input.summary, 2500),
    experience: Array.isArray(input.experience)
      ? input.experience.slice(0, 15).map((exp) => ({
          company: cleanString(exp?.company, 120),
          title: cleanString(exp?.title, 120),
          location: cleanString(exp?.location, 100),
          startDate: cleanString(exp?.startDate, 40),
          endDate: cleanString(exp?.endDate, 40),
          isCurrent: Boolean(exp?.isCurrent),
          bullets: cleanArray(exp?.bullets, 15, 400),
        }))
      : [],
    education: Array.isArray(input.education)
      ? input.education.slice(0, 8).map((edu) => ({
          institution: cleanString(edu?.institution, 150),
          degree: cleanString(edu?.degree, 120),
          fieldOfStudy: cleanString(edu?.fieldOfStudy, 120),
          graduationYear: cleanString(edu?.graduationYear, 20),
          gpa: cleanString(edu?.gpa, 20),
        }))
      : [],
    technicalSkills,
    softSkills,
    skills: combinedSkills,
    projects: Array.isArray(input.projects)
      ? input.projects.slice(0, 12).map((proj) => ({
          name: cleanString(proj?.name, 120),
          description: cleanString(proj?.description, 1000),
          technologies: cleanArray(proj?.technologies, 20, 50),
        }))
      : [],
    certifications: cleanArray(input.certifications, 20, 200),
    achievements: cleanArray(input.achievements, 20, 250),
  };
}

function sanitizeSectionOrder(order) {
  if (!Array.isArray(order) || order.length === 0) {
    return [...DEFAULT_SECTION_ORDER];
  }
  const filtered = [...new Set(order.filter((item) => ALLOWED_SECTIONS.has(item)))];
  for (const key of DEFAULT_SECTION_ORDER) {
    if (!filtered.includes(key)) {
      filtered.push(key);
    }
  }
  return filtered;
}

/**
 * Create a structured resume from the Resume Builder.
 */
export async function createBuilderResume({
  userId,
  title,
  targetRole = '',
  template = 'modern',
  sectionOrder,
  parsedData = {},
}) {
  if (!title || typeof title !== 'string' || title.trim().length < 2) {
    throw new ApiError(400, 'Resume title must be at least 2 characters.');
  }

  const resolvedTemplate = ALLOWED_TEMPLATES.has(template) ? template : 'modern';
  const resolvedOrder = sanitizeSectionOrder(sectionOrder);
  const cleanParsed = sanitizeParsedData(parsedData);
  const rawText = buildRawTextFromParsedData(cleanParsed, resolvedOrder);
  const existingCount = await Resume.countDocuments({ user: userId });

  const resume = await Resume.create({
    user: userId,
    title: title.trim().slice(0, 120),
    targetRole: (targetRole || '').trim().slice(0, 100),
    template: resolvedTemplate,
    sectionOrder: resolvedOrder,
    fileName: `${title.trim().replace(/\s+/g, '-').toLowerCase()}.pdf`,
    fileType: 'builder',
    fileSizeBytes: Buffer.byteLength(rawText, 'utf8'),
    rawText,
    parsedData: cleanParsed,
    extractionMeta: {
      method: 'builder',
      pageCount: 1,
      characterCount: rawText.length,
      wordCount: rawText.split(/\s+/).filter(Boolean).length,
      warnings: [],
    },
    version: existingCount + 1,
    isPrimary: existingCount === 0,
    status: 'draft',
  });

  return resume;
}

/**
 * Update a resume's builder content, template, or section order.
 */
export async function updateResumeById({
  userId,
  resumeId,
  title,
  targetRole,
  template,
  sectionOrder,
  parsedData,
}) {
  const resume = await Resume.findOne({ _id: resumeId, user: userId });
  if (!resume) {
    throw new ApiError(404, 'Resume not found.');
  }

  if (typeof title === 'string' && title.trim().length >= 2) {
    resume.title = title.trim().slice(0, 120);
  }
  if (typeof targetRole === 'string') {
    resume.targetRole = targetRole.trim().slice(0, 100);
  }
  if (template && ALLOWED_TEMPLATES.has(template)) {
    resume.template = template;
  }
  if (sectionOrder) {
    resume.sectionOrder = sanitizeSectionOrder(sectionOrder);
  }
  if (parsedData && typeof parsedData === 'object') {
    resume.parsedData = sanitizeParsedData(parsedData);
    const rebuiltText = buildRawTextFromParsedData(resume.parsedData, resume.sectionOrder);
    if (rebuiltText) {
      resume.rawText = rebuiltText;
      resume.extractionMeta = {
        ...resume.extractionMeta,
        characterCount: rebuiltText.length,
        wordCount: rebuiltText.split(/\s+/).filter(Boolean).length,
      };
    }
  }

  await resume.save();
  return resume;
}

/**
 * Validate, extract text from, parse, and persist an uploaded PDF/DOCX resume in MongoDB.
 */
export async function uploadAndProcessResume({ userId, file, title, targetRole = '' }) {
  const fileType = detectValidatedFileType(file);
  const { rawText, extractionMeta } = await extractTextFromFile(file.buffer, fileType);
  const parsedData = parseResumeSections(rawText);

  const fallbackTitle = path.basename(
    file.originalname || 'Resume',
    path.extname(file.originalname || '')
  );
  const resolvedTitle = (title || '').trim() || fallbackTitle || 'Uploaded Resume';

  const existingCount = await Resume.countDocuments({ user: userId });

  const resume = await Resume.create({
    user: userId,
    title: resolvedTitle.slice(0, 120),
    targetRole: (targetRole || '').trim().slice(0, 100),
    fileName: file.originalname || `${resolvedTitle}.${fileType}`,
    fileType,
    fileSizeBytes: file.size || file.buffer.length,
    rawText,
    parsedData,
    extractionMeta,
    version: existingCount + 1,
    isPrimary: existingCount === 0,
    status: 'uploaded',
  });

  return resume;
}

/**
 * List all resumes owned by the authenticated user.
 */
export async function listUserResumes(userId, { search = '', status = 'all' } = {}) {
  const query = { user: userId };

  if (status && status !== 'all') {
    query.status = status;
  }

  if (search && search.trim()) {
    const escaped = search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const pattern = new RegExp(escaped, 'i');
    query.$or = [{ title: pattern }, { targetRole: pattern }, { fileName: pattern }];
  }

  return Resume.find(query)
    .select('-rawText')
    .populate('latestAnalysis', 'overallScore atsEvaluation.score status createdAt')
    .sort({ createdAt: -1 })
    .lean();
}

/**
 * Fetch a single resume owned by the user along with its analysis history.
 */
export async function getUserResumeById(userId, resumeId) {
  const resume = await Resume.findOne({ _id: resumeId, user: userId }).lean();
  if (!resume) {
    throw new ApiError(404, 'Resume not found.');
  }

  const analyses = await Analysis.find({ resume: resume._id, user: userId })
    .select('overallScore sectionScores atsEvaluation.score status modelUsed createdAt')
    .sort({ createdAt: -1 })
    .lean();

  return { resume, analyses };
}

/**
 * Delete a resume and all associated analysis, match, and improvement reports owned by the user.
 */
export async function deleteUserResume(userId, resumeId) {
  const resume = await Resume.findOne({ _id: resumeId, user: userId });
  if (!resume) {
    throw new ApiError(404, 'Resume not found.');
  }

  await Promise.all([
    Analysis.deleteMany({ resume: resume._id, user: userId }),
    MatchReport.deleteMany({ resume: resume._id, user: userId }),
    ImprovementReport.deleteMany({ resume: resume._id, user: userId }),
    Resume.deleteOne({ _id: resume._id, user: userId }),
  ]);

  return { deletedResumeId: resumeId };
}
