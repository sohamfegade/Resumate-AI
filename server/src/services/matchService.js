import { JobDescription } from '../models/JobDescription.js';
import { MatchReport } from '../models/MatchReport.js';
import { Resume } from '../models/Resume.js';
import { ApiError } from '../utils/ApiError.js';
import { analyzeJobMatchWithGemini } from './geminiService.js';
import { extractJobSkills, runRuleBasedMatch } from './matchingRuleService.js';

export const MATCH_SCORE_DISCLAIMER =
  'Application-generated alignment estimate based on keyword coverage and AI role comparison. This score does not guarantee shortlisting or interview selection.';

/**
 * Run combined rule-based and Gemini AI matching, then persist JobDescription and MatchReport.
 */
export async function createJobMatch(
  { userId, resumeId, jobTitle = '', company = '', employmentType = 'full-time', jobDescriptionText },
  geminiClientOverride = null
) {
  const resume = await Resume.findOne({ _id: resumeId, user: userId });
  if (!resume) {
    throw new ApiError(404, 'Resume not found.');
  }

  if (!resume.rawText || !resume.rawText.trim()) {
    throw new ApiError(400, 'Selected resume has no extracted text to match against.');
  }

  const cleanJobText = jobDescriptionText.trim();
  const { requiredSkills, preferredSkills } = extractJobSkills(cleanJobText);
  const ruleMatch = runRuleBasedMatch(resume, cleanJobText);

  const aiMatch = await analyzeJobMatchWithGemini(
    {
      resumeText: resume.rawText,
      jobTitle: jobTitle.trim(),
      company: company.trim(),
      jobDescriptionText: cleanJobText,
      ruleMatchSummary: ruleMatch,
    },
    geminiClientOverride
  );

  const hasExtractedSkills = requiredSkills.length + preferredSkills.length > 0;
  const ruleWeight = hasExtractedSkills ? 0.45 : 0.25;
  const aiWeight = hasExtractedSkills ? 0.55 : 0.75;
  const matchScore = Math.max(
    0,
    Math.min(100, Math.round(ruleMatch.ruleScore * ruleWeight + aiMatch.aiMatchScore * aiWeight))
  );

  // Merge AI missing skills guide with rule-based missing skills without duplicating matched skills
  const matchedSet = new Set(ruleMatch.matchingSkills.map((s) => s.toLowerCase()));
  const partialSet = new Set(aiMatch.partiallyDemonstratedSkills.map((p) => p.skill.toLowerCase()));

  const missingGuideMap = new Map();
  for (const item of aiMatch.missingSkillsDetailed) {
    const key = item.skill.toLowerCase();
    if (!matchedSet.has(key) && !partialSet.has(key)) {
      missingGuideMap.set(key, item);
    }
  }
  for (const missingSkill of ruleMatch.missingSkills) {
    const key = missingSkill.toLowerCase();
    if (!missingGuideMap.has(key) && !partialSet.has(key)) {
      missingGuideMap.set(key, {
        skill: missingSkill,
        importance: ruleMatch.missingRequiredSkills.includes(missingSkill) ? 'required' : 'preferred',
        whyItMatters: `${missingSkill} is referenced in the target job posting.`,
        whatToLearn: `Core concepts and practical workflow patterns for ${missingSkill}.`,
        suggestedProject: `Build a focused portfolio module demonstrating ${missingSkill} in context.`,
        priority: ruleMatch.missingRequiredSkills.includes(missingSkill) ? 'high' : 'medium',
      });
    }
  }

  const missingSkillsDetailed = [...missingGuideMap.values()];
  const finalMissingSkills = missingSkillsDetailed.map((item) => item.skill);

  const jobDescription = await JobDescription.create({
    user: userId,
    title: jobTitle.trim() || 'Target Position',
    company: company.trim(),
    employmentType,
    rawText: cleanJobText,
    requiredSkills,
    preferredSkills,
  });

  const matchReport = await MatchReport.create({
    user: userId,
    resume: resume._id,
    jobDescription: jobDescription._id,
    matchScore,
    scoreBreakdown: {
      ruleScore: ruleMatch.ruleScore,
      aiScore: aiMatch.aiMatchScore,
      ruleWeight,
      aiWeight,
      experienceRelevanceScore: aiMatch.experienceRelevanceScore,
      projectRelevanceScore: aiMatch.projectRelevanceScore,
    },
    disclaimer: MATCH_SCORE_DISCLAIMER,
    matchingSkills: ruleMatch.matchingSkills,
    missingSkills: finalMissingSkills,
    matchedKeywords: ruleMatch.matchedKeywords,
    missingKeywords: ruleMatch.missingKeywords,
    keywordCoverage: ruleMatch.keywordCoverage,
    relevantExperience: aiMatch.relevantExperience,
    projectRelevance: aiMatch.projectRelevance,
    transferableSkills: aiMatch.transferableSkills,
    suitabilitySummary: aiMatch.suitabilitySummary,
    improvementSuggestions: aiMatch.improvementSuggestions,
    skillGapAnalysis: {
      existingSkills: ruleMatch.candidateSkills,
      partiallyDemonstratedSkills: aiMatch.partiallyDemonstratedSkills,
      missingSkillsDetailed,
      recommendedSkills: aiMatch.recommendedSkills,
    },
    modelUsed: aiMatch.modelUsed,
    status: 'completed',
  });

  const populatedReport = await MatchReport.findById(matchReport._id)
    .populate('resume', 'title targetRole fileName fileType createdAt')
    .populate('jobDescription', 'title company employmentType requiredSkills preferredSkills rawText createdAt')
    .lean();

  return { matchReport: populatedReport };
}

/**
 * List saved job match reports for the authenticated user.
 */
export async function listMatchHistory(userId, limit = 25) {
  return MatchReport.find({ user: userId })
    .populate('resume', 'title targetRole fileName fileType')
    .populate('jobDescription', 'title company employmentType requiredSkills')
    .sort({ createdAt: -1 })
    .limit(Math.min(Number(limit) || 25, 50))
    .lean();
}

/**
 * Retrieve a single match report owned by the authenticated user.
 */
export async function getMatchReportById(userId, matchId) {
  const matchReport = await MatchReport.findOne({ _id: matchId, user: userId })
    .populate('resume', 'title targetRole fileName fileType createdAt')
    .populate('jobDescription', 'title company employmentType requiredSkills preferredSkills rawText createdAt')
    .lean();

  if (!matchReport) {
    throw new ApiError(404, 'Match report not found.');
  }

  return { matchReport };
}

/**
 * Delete a match report owned by the authenticated user (and orphaned JD if unused).
 */
export async function deleteMatchReport(userId, matchId) {
  const report = await MatchReport.findOne({ _id: matchId, user: userId });
  if (!report) {
    throw new ApiError(404, 'Match report not found.');
  }

  const jdId = report.jobDescription;
  await MatchReport.deleteOne({ _id: report._id, user: userId });

  if (jdId) {
    const remainingRefs = await MatchReport.countDocuments({ jobDescription: jdId });
    if (remainingRefs === 0) {
      await JobDescription.deleteOne({ _id: jdId, user: userId });
    }
  }

  return { deletedMatchId: matchId };
}
