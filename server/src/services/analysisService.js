import { Analysis } from '../models/Analysis.js';
import { Resume } from '../models/Resume.js';
import { ApiError } from '../utils/ApiError.js';
import { evaluateResumeAtsRules } from './atsService.js';
import { analyzeResumeWithGemini } from './geminiService.js';

/**
 * Run rule-based ATS evaluation and Gemini AI analysis for a user's resume, then persist the report.
 */
export async function runResumeAnalysis(userId, resumeId, geminiClientOverride = null) {
  const resume = await Resume.findOne({ _id: resumeId, user: userId });
  if (!resume) {
    throw new ApiError(404, 'Resume not found.');
  }

  if (!resume.rawText || !resume.rawText.trim()) {
    throw new ApiError(
      400,
      'This resume does not contain extracted text to analyze. Please re-upload a text-based PDF or DOCX.'
    );
  }

  const atsEvaluation = evaluateResumeAtsRules(resume.rawText, resume.parsedData);

  const aiResult = await analyzeResumeWithGemini(
    {
      rawText: resume.rawText,
      targetRole: resume.targetRole,
    },
    geminiClientOverride
  );

  const analysis = await Analysis.create({
    user: userId,
    resume: resume._id,
    overallScore: aiResult.overallScore,
    sectionScores: aiResult.sectionScores,
    strengths: aiResult.strengths,
    weaknesses: aiResult.weaknesses,
    missingElements: aiResult.missingElements,
    suggestions: aiResult.suggestions,
    missingKeywords: aiResult.missingKeywords,
    improvedSummary: aiResult.improvedSummary,
    bulletImprovements: aiResult.bulletImprovements,
    atsEvaluation,
    modelUsed: aiResult.modelUsed,
    status: 'completed',
    engineVersion: '2.0',
  });

  resume.latestAnalysis = analysis._id;
  resume.status = 'parsed';
  await resume.save();

  const populated = await Analysis.findById(analysis._id)
    .populate('resume', 'title targetRole fileName fileType fileSizeBytes createdAt parsedData')
    .lean();

  const history = await Analysis.find({ resume: resume._id, user: userId })
    .select('overallScore atsEvaluation.score status modelUsed createdAt')
    .sort({ createdAt: -1 })
    .lean();

  return { analysis: populated, history };
}

/**
 * Fetch an analysis report by analysis ID, or fall back to the latest analysis for a resume ID.
 */
export async function getAnalysisById(userId, id) {
  let analysis = await Analysis.findOne({ _id: id, user: userId })
    .populate('resume', 'title targetRole fileName fileType fileSizeBytes createdAt parsedData')
    .lean();

  if (!analysis) {
    analysis = await Analysis.findOne({ resume: id, user: userId })
      .sort({ createdAt: -1 })
      .populate('resume', 'title targetRole fileName fileType fileSizeBytes createdAt parsedData')
      .lean();
  }

  if (!analysis) {
    throw new ApiError(404, 'Analysis report not found.');
  }

  const resumeId = analysis.resume?._id || analysis.resume;
  const history = await Analysis.find({ resume: resumeId, user: userId })
    .select('overallScore atsEvaluation.score status modelUsed createdAt')
    .sort({ createdAt: -1 })
    .lean();

  return { analysis, history };
}

/**
 * List recent analyses belonging to the authenticated user for dashboard and history views.
 */
export async function listUserAnalyses(userId, limit = 10) {
  return Analysis.find({ user: userId, status: 'completed' })
    .populate('resume', 'title targetRole fileName fileType createdAt')
    .sort({ createdAt: -1 })
    .limit(Math.min(Number(limit) || 10, 50))
    .lean();
}

