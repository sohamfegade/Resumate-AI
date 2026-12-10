import { ImprovementReport } from '../models/ImprovementReport.js';
import { MatchReport } from '../models/MatchReport.js';
import { Resume } from '../models/Resume.js';
import { ApiError } from '../utils/ApiError.js';
import { improveResumeContentWithGemini } from './geminiService.js';

/**
 * Generate truthful side-by-side AI improvements for summary, experience, projects, and skills.
 */
export async function generateResumeImprovements(
  { userId, resumeId, matchReportId = '', targetRole = '' },
  geminiClientOverride = null
) {
  const resume = await Resume.findOne({ _id: resumeId, user: userId });
  if (!resume) {
    throw new ApiError(404, 'Resume not found.');
  }

  let jobDescriptionText = '';
  let resolvedMatchReportId = null;
  let resolvedTargetRole = targetRole.trim() || resume.targetRole || '';

  if (matchReportId) {
    const matchReport = await MatchReport.findOne({ _id: matchReportId, user: userId }).populate(
      'jobDescription',
      'title rawText'
    );
    if (!matchReport) {
      throw new ApiError(404, 'Referenced match report not found.');
    }
    resolvedMatchReportId = matchReport._id;
    jobDescriptionText = matchReport.jobDescription?.rawText || '';
    if (!resolvedTargetRole && matchReport.jobDescription?.title) {
      resolvedTargetRole = matchReport.jobDescription.title;
    }
  }

  const aiImprovements = await improveResumeContentWithGemini(
    {
      resume,
      targetRole: resolvedTargetRole,
      jobDescriptionText,
    },
    geminiClientOverride
  );

  const improvement = await ImprovementReport.create({
    user: userId,
    resume: resume._id,
    matchReport: resolvedMatchReportId,
    targetRole: resolvedTargetRole,
    summaryImprovement: aiImprovements.summaryImprovement,
    experienceImprovements: aiImprovements.experienceImprovements,
    projectImprovements: aiImprovements.projectImprovements,
    skillsImprovement: aiImprovements.skillsImprovement,
    appliedSections: [],
    modelUsed: aiImprovements.modelUsed,
  });

  const populated = await ImprovementReport.findById(improvement._id)
    .populate('resume', 'title targetRole fileName parsedData')
    .lean();

  return { improvement: populated };
}

/**
 * Fetch the latest improvement report for the authenticated user (used on Dashboard & Improver).
 */
export async function getLatestImprovementForUser(userId, resumeId = '') {
  const query = { user: userId };
  if (resumeId) {
    query.resume = resumeId;
  }

  const improvement = await ImprovementReport.findOne(query)
    .sort({ createdAt: -1 })
    .populate('resume', 'title targetRole fileName')
    .lean();

  return { improvement: improvement || null };
}

/**
 * Apply selected AI-improved sections directly onto the user's Resume record in MongoDB.
 */
export async function applyImprovementSections({ userId, improvementId, sections = [] }) {
  const improvement = await ImprovementReport.findOne({ _id: improvementId, user: userId });
  if (!improvement) {
    throw new ApiError(404, 'Improvement report not found.');
  }

  const resume = await Resume.findOne({ _id: improvement.resume, user: userId });
  if (!resume) {
    throw new ApiError(404, 'Associated resume not found.');
  }

  const allowed = new Set(['summary', 'experience', 'projects', 'skills']);
  const targetSections =
    sections.includes('all') || sections.length === 0
      ? ['summary', 'experience', 'projects', 'skills']
      : sections.filter((s) => allowed.has(s));

  if (targetSections.length === 0) {
    throw new ApiError(400, 'Please specify at least one valid section to apply (summary, experience, projects, skills).');
  }

  const appliedNow = [];

  if (targetSections.includes('summary') && improvement.summaryImprovement?.improved) {
    resume.parsedData.summary = improvement.summaryImprovement.improved;
    appliedNow.push('summary');
  }

  if (targetSections.includes('skills') && improvement.skillsImprovement?.improved?.length > 0) {
    resume.parsedData.skills = improvement.skillsImprovement.improved;
    appliedNow.push('skills');
  }

  if (targetSections.includes('experience') && improvement.experienceImprovements?.length > 0) {
    resume.parsedData.experience = improvement.experienceImprovements.map((item, index) => {
      const existing = resume.parsedData.experience?.[index] || {};
      return {
        title: item.title || existing.title || '',
        company: item.subtitle || existing.company || '',
        location: existing.location || '',
        startDate: existing.startDate || '',
        endDate: existing.endDate || '',
        isCurrent: Boolean(existing.isCurrent),
        bullets: item.improved
          .split(/\n+/)
          .map((line) => line.replace(/^[•\-*]\s*/, '').trim())
          .filter(Boolean),
      };
    });
    appliedNow.push('experience');
  }

  if (targetSections.includes('projects') && improvement.projectImprovements?.length > 0) {
    resume.parsedData.projects = improvement.projectImprovements.map((item, index) => {
      const existing = resume.parsedData.projects?.[index] || {};
      return {
        name: item.title || existing.name || `Project ${index + 1}`,
        description: item.improved,
        technologies: existing.technologies || [],
      };
    });
    appliedNow.push('projects');
  }

  improvement.appliedSections = [...new Set([...(improvement.appliedSections || []), ...appliedNow])];

  await Promise.all([resume.save(), improvement.save()]);

  const populated = await ImprovementReport.findById(improvement._id)
    .populate('resume', 'title targetRole fileName parsedData')
    .lean();

  return {
    improvement: populated,
    appliedSections: appliedNow,
  };
}
