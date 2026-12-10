import { GoogleGenAI, Type } from '@google/genai';
import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';

const RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    overallScore: {
      type: Type.NUMBER,
      description: 'Overall resume quality score from 0 to 100.',
    },
    sectionScores: {
      type: Type.OBJECT,
      properties: {
        summary: { type: Type.NUMBER, description: 'Summary quality score 0-100.' },
        skills: { type: Type.NUMBER, description: 'Skills section score 0-100.' },
        experience: { type: Type.NUMBER, description: 'Work experience score 0-100.' },
        education: { type: Type.NUMBER, description: 'Education section score 0-100.' },
        projects: { type: Type.NUMBER, description: 'Projects section score 0-100.' },
      },
      required: ['summary', 'skills', 'experience', 'education', 'projects'],
    },
    strengths: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: 'Specific strengths observed in the resume.',
    },
    weaknesses: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: 'Specific weaknesses or areas needing improvement.',
    },
    missingElements: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: 'Important resume elements or details missing from the document.',
    },
    suggestions: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: 'Actionable recommendations covering structure, grammar, achievements, and ATS readability.',
    },
    missingKeywords: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: 'Relevant role keywords missing or underrepresented based on the target role or field.',
    },
    improvedSummary: {
      type: Type.STRING,
      description: 'An improved professional summary strictly grounded in the candidate facts present in the resume.',
    },
    bulletImprovements: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          original: { type: Type.STRING, description: 'Original bullet text from the resume.' },
          improved: { type: Type.STRING, description: 'Rewritten bullet preserving factual accuracy.' },
          reason: { type: Type.STRING, description: 'Why the rewrite improves clarity or impact.' },
        },
        required: ['original', 'improved', 'reason'],
      },
      description: 'Rewritten experience or project bullet points based solely on existing resume statements.',
    },
  },
  required: [
    'overallScore',
    'sectionScores',
    'strengths',
    'weaknesses',
    'missingElements',
    'suggestions',
    'missingKeywords',
    'improvedSummary',
    'bulletImprovements',
  ],
};

function assertFiniteScore(value, fieldName) {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0 || value > 100) {
    throw new ApiError(
      502,
      `AI analysis returned an invalid score for "${fieldName}". Expected a number between 0 and 100.`,
      null,
      'AI_INVALID_RESPONSE'
    );
  }
  return Math.round(value);
}

function normalizeStringArray(value, fieldName) {
  if (!Array.isArray(value)) {
    throw new ApiError(
      502,
      `AI analysis returned an invalid format for "${fieldName}". Expected an array.`,
      null,
      'AI_INVALID_RESPONSE'
    );
  }
  return value.map((item) => String(item).trim()).filter(Boolean);
}

function normalizeBulletImprovements(value) {
  if (!Array.isArray(value)) {
    throw new ApiError(
      502,
      'AI analysis returned an invalid format for "bulletImprovements". Expected an array.',
      null,
      'AI_INVALID_RESPONSE'
    );
  }

  return value
    .map((item) => {
      if (typeof item === 'string') {
        const cleaned = item.trim();
        return cleaned ? { original: '', improved: cleaned, reason: '' } : null;
      }
      if (item && typeof item === 'object' && typeof item.improved === 'string' && item.improved.trim()) {
        return {
          original: typeof item.original === 'string' ? item.original.trim() : '',
          improved: item.improved.trim(),
          reason: typeof item.reason === 'string' ? item.reason.trim() : '',
        };
      }
      return null;
    })
    .filter(Boolean);
}

/**
 * Validate and normalize Gemini JSON output before persisting to MongoDB.
 */
export function validateAiAnalysisPayload(payload) {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    throw new ApiError(
      502,
      'AI analysis response was empty or not a JSON object.',
      null,
      'AI_INVALID_RESPONSE'
    );
  }

  if (!payload.sectionScores || typeof payload.sectionScores !== 'object') {
    throw new ApiError(
      502,
      'AI analysis response is missing "sectionScores".',
      null,
      'AI_INVALID_RESPONSE'
    );
  }

  if (typeof payload.improvedSummary !== 'string') {
    throw new ApiError(
      502,
      'AI analysis response is missing "improvedSummary".',
      null,
      'AI_INVALID_RESPONSE'
    );
  }

  return {
    overallScore: assertFiniteScore(payload.overallScore, 'overallScore'),
    sectionScores: {
      summary: assertFiniteScore(payload.sectionScores.summary, 'sectionScores.summary'),
      skills: assertFiniteScore(payload.sectionScores.skills, 'sectionScores.skills'),
      experience: assertFiniteScore(payload.sectionScores.experience, 'sectionScores.experience'),
      education: assertFiniteScore(payload.sectionScores.education, 'sectionScores.education'),
      projects: assertFiniteScore(payload.sectionScores.projects, 'sectionScores.projects'),
    },
    strengths: normalizeStringArray(payload.strengths, 'strengths'),
    weaknesses: normalizeStringArray(payload.weaknesses, 'weaknesses'),
    missingElements: normalizeStringArray(payload.missingElements, 'missingElements'),
    suggestions: normalizeStringArray(payload.suggestions, 'suggestions'),
    missingKeywords: normalizeStringArray(payload.missingKeywords, 'missingKeywords'),
    improvedSummary: payload.improvedSummary.trim(),
    bulletImprovements: normalizeBulletImprovements(payload.bulletImprovements),
  };
}

function buildAnalysisPrompt({ rawText, targetRole }) {
  const roleContext = targetRole
    ? `Target Role Provided by User: ${targetRole}\n`
    : 'Target Role Provided by User: Not specified (evaluate for general professional clarity and role readiness).\n';

  return `You are a senior technical recruiter and career coach evaluating a candidate resume.

STRICT GROUNDING RULES:
1. Analyze ONLY the extracted resume text below.
2. NEVER invent candidate experience, job titles, employers, degrees, projects, metrics, skills, or certifications that are not present in the resume text.
3. In "improvedSummary" and "bulletImprovements", preserve factual accuracy. If quantification is missing from a bullet point, you may use a bracketed placeholder like [X%] or [N users] rather than fabricating a number.
4. Evaluate: resume structure, professional summary, skills, work experience, education, projects, grammar, achievement descriptions, and ATS readability.
5. Score missing sections honestly (e.g. if there is no Projects section or Summary section, give a low score and list it in missingElements).

${roleContext}
EXTRACTED RESUME TEXT:
"""
${rawText.slice(0, 24000)}
"""`;
}

/**
 * Analyze resume content using Google Gemini via @google/genai SDK.
 * @param {{ rawText: string, targetRole?: string }} params
 * @param {object} [clientOverride] Optional injected Gemini client for testing.
 */
export async function analyzeResumeWithGemini({ rawText, targetRole = '' }, clientOverride = null) {
  if (!rawText || !rawText.trim()) {
    throw new ApiError(400, 'Resume has no extracted text to analyze.');
  }

  let aiClient = clientOverride;
  if (!aiClient) {
    if (!env.geminiApiKey) {
      throw new ApiError(
        503,
        'Gemini AI service is not configured. Please set GEMINI_API_KEY in server/.env.',
        null,
        'GEMINI_NOT_CONFIGURED'
      );
    }
    aiClient = new GoogleGenAI({ apiKey: env.geminiApiKey });
  }

  const model = env.geminiModel || 'gemini-3.5-flash-lite';

  let response;
  try {
    response = await aiClient.models.generateContent({
      model,
      contents: buildAnalysisPrompt({ rawText, targetRole }),
      config: {
        temperature: 0.2,
        responseMimeType: 'application/json',
        responseSchema: RESPONSE_SCHEMA,
      },
    });
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }
    const status = error?.status === 429 ? 429 : 502;
    throw new ApiError(
      status,
      `Gemini AI request failed: ${error?.message || 'Unknown provider error'}`,
      null,
      'AI_PROVIDER_ERROR'
    );
  }

  const rawJsonText = typeof response?.text === 'function' ? response.text() : response?.text;
  if (!rawJsonText || typeof rawJsonText !== 'string') {
    throw new ApiError(
      502,
      'Gemini AI returned an empty response.',
      null,
      'AI_INVALID_RESPONSE'
    );
  }

  let parsedJson;
  try {
    parsedJson = JSON.parse(rawJsonText);
  } catch {
    throw new ApiError(
      502,
      'Gemini AI returned malformed JSON that could not be parsed.',
      null,
      'AI_INVALID_RESPONSE'
    );
  }

  const validated = validateAiAnalysisPayload(parsedJson);

  return {
    ...validated,
    modelUsed: model,
  };
}

const MAX_RESUME_PROMPT_CHARS = 16000;
const MAX_JD_PROMPT_CHARS = 12000;

const JOB_MATCH_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    aiMatchScore: { type: Type.NUMBER, description: 'Overall AI alignment score 0-100.' },
    experienceRelevanceScore: { type: Type.NUMBER, description: 'Experience relevance 0-100.' },
    projectRelevanceScore: { type: Type.NUMBER, description: 'Project relevance 0-100.' },
    suitabilitySummary: {
      type: Type.STRING,
      description: 'Honest explanation of candidate suitability for the target role.',
    },
    relevantExperience: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          role: { type: Type.STRING },
          relevance: { type: Type.STRING, description: 'high, medium, or low' },
          matchedResponsibilities: { type: Type.ARRAY, items: { type: Type.STRING } },
          explanation: { type: Type.STRING },
        },
        required: ['role', 'relevance', 'matchedResponsibilities', 'explanation'],
      },
    },
    projectRelevance: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          projectName: { type: Type.STRING },
          relevance: { type: Type.STRING, description: 'high, medium, or low' },
          explanation: { type: Type.STRING },
        },
        required: ['projectName', 'relevance', 'explanation'],
      },
    },
    transferableSkills: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          skill: { type: Type.STRING },
          howItApplies: { type: Type.STRING },
        },
        required: ['skill', 'howItApplies'],
      },
    },
    improvementSuggestions: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
    partiallyDemonstratedSkills: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          skill: { type: Type.STRING },
          evidence: { type: Type.STRING },
          gap: { type: Type.STRING },
        },
        required: ['skill', 'evidence', 'gap'],
      },
    },
    missingSkillsDetailed: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          skill: { type: Type.STRING },
          importance: { type: Type.STRING, description: 'required or preferred' },
          whyItMatters: { type: Type.STRING },
          whatToLearn: { type: Type.STRING },
          suggestedProject: { type: Type.STRING },
          priority: { type: Type.STRING, description: 'high, medium, or low' },
        },
        required: [
          'skill',
          'importance',
          'whyItMatters',
          'whatToLearn',
          'suggestedProject',
          'priority',
        ],
      },
    },
    recommendedSkills: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
  },
  required: [
    'aiMatchScore',
    'experienceRelevanceScore',
    'projectRelevanceScore',
    'suitabilitySummary',
    'relevantExperience',
    'projectRelevance',
    'transferableSkills',
    'improvementSuggestions',
    'partiallyDemonstratedSkills',
    'missingSkillsDetailed',
    'recommendedSkills',
  ],
};

const RESUME_IMPROVEMENT_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    summaryImprovement: {
      type: Type.OBJECT,
      properties: {
        original: { type: Type.STRING },
        improved: { type: Type.STRING },
        rationale: { type: Type.STRING },
      },
      required: ['original', 'improved', 'rationale'],
    },
    experienceImprovements: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          subtitle: { type: Type.STRING },
          original: { type: Type.STRING },
          improved: { type: Type.STRING },
          rationale: { type: Type.STRING },
        },
        required: ['title', 'subtitle', 'original', 'improved', 'rationale'],
      },
    },
    projectImprovements: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          subtitle: { type: Type.STRING },
          original: { type: Type.STRING },
          improved: { type: Type.STRING },
          rationale: { type: Type.STRING },
        },
        required: ['title', 'subtitle', 'original', 'improved', 'rationale'],
      },
    },
    skillsImprovement: {
      type: Type.OBJECT,
      properties: {
        original: { type: Type.ARRAY, items: { type: Type.STRING } },
        improved: { type: Type.ARRAY, items: { type: Type.STRING } },
        rationale: { type: Type.STRING },
      },
      required: ['original', 'improved', 'rationale'],
    },
  },
  required: [
    'summaryImprovement',
    'experienceImprovements',
    'projectImprovements',
    'skillsImprovement',
  ],
};

function resolveAiClient(clientOverride) {
  if (clientOverride) return clientOverride;
  if (!env.geminiApiKey) {
    throw new ApiError(
      503,
      'Gemini AI service is not configured. Please set GEMINI_API_KEY in server/.env.',
      null,
      'GEMINI_NOT_CONFIGURED'
    );
  }
  return new GoogleGenAI({ apiKey: env.geminiApiKey });
}

async function callGeminiJson({ prompt, schema, clientOverride }) {
  const aiClient = resolveAiClient(clientOverride);
  const model = env.geminiModel || 'gemini-3.5-flash-lite';

  let response;
  try {
    response = await aiClient.models.generateContent({
      model,
      contents: prompt,
      config: {
        temperature: 0.2,
        responseMimeType: 'application/json',
        responseSchema: schema,
      },
    });
  } catch (error) {
    if (error instanceof ApiError) throw error;
    const status = error?.status === 429 ? 429 : 502;
    throw new ApiError(
      status,
      `Gemini AI request failed: ${error?.message || 'Unknown provider error'}`,
      null,
      'AI_PROVIDER_ERROR'
    );
  }

  const rawJsonText = typeof response?.text === 'function' ? response.text() : response?.text;
  if (!rawJsonText || typeof rawJsonText !== 'string') {
    throw new ApiError(502, 'Gemini AI returned an empty response.', null, 'AI_INVALID_RESPONSE');
  }

  try {
    return { parsed: JSON.parse(rawJsonText), modelUsed: model };
  } catch {
    throw new ApiError(
      502,
      'Gemini AI returned malformed JSON that could not be parsed.',
      null,
      'AI_INVALID_RESPONSE'
    );
  }
}

function normalizeRelevanceLevel(value) {
  const normalized = String(value || '').toLowerCase().trim();
  if (['high', 'medium', 'low'].includes(normalized)) return normalized;
  return 'medium';
}

function normalizeImportance(value) {
  return String(value || '').toLowerCase().trim() === 'preferred' ? 'preferred' : 'required';
}

/**
 * Validate and normalize Gemini job-matching output before saving to MongoDB.
 */
export function validateJobMatchAiPayload(payload) {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    throw new ApiError(502, 'AI job match response was not a JSON object.', null, 'AI_INVALID_RESPONSE');
  }

  if (typeof payload.suitabilitySummary !== 'string') {
    throw new ApiError(502, 'AI job match response is missing "suitabilitySummary".', null, 'AI_INVALID_RESPONSE');
  }

  const relevantExperience = Array.isArray(payload.relevantExperience)
    ? payload.relevantExperience
        .filter((item) => item && typeof item === 'object')
        .map((item) => ({
          role: String(item.role || '').trim(),
          relevance: normalizeRelevanceLevel(item.relevance),
          matchedResponsibilities: Array.isArray(item.matchedResponsibilities)
            ? item.matchedResponsibilities.map((r) => String(r).trim()).filter(Boolean)
            : [],
          explanation: String(item.explanation || '').trim(),
        }))
    : [];

  const projectRelevance = Array.isArray(payload.projectRelevance)
    ? payload.projectRelevance
        .filter((item) => item && typeof item === 'object')
        .map((item) => ({
          projectName: String(item.projectName || '').trim(),
          relevance: normalizeRelevanceLevel(item.relevance),
          explanation: String(item.explanation || '').trim(),
        }))
    : [];

  const transferableSkills = Array.isArray(payload.transferableSkills)
    ? payload.transferableSkills
        .filter((item) => item && typeof item === 'object' && item.skill)
        .map((item) => ({
          skill: String(item.skill).trim(),
          howItApplies: String(item.howItApplies || '').trim(),
        }))
    : [];

  const partiallyDemonstratedSkills = Array.isArray(payload.partiallyDemonstratedSkills)
    ? payload.partiallyDemonstratedSkills
        .filter((item) => item && typeof item === 'object' && item.skill)
        .map((item) => ({
          skill: String(item.skill).trim(),
          evidence: String(item.evidence || '').trim(),
          gap: String(item.gap || '').trim(),
        }))
    : [];

  const missingSkillsDetailed = Array.isArray(payload.missingSkillsDetailed)
    ? payload.missingSkillsDetailed
        .filter((item) => item && typeof item === 'object' && item.skill)
        .map((item) => ({
          skill: String(item.skill).trim(),
          importance: normalizeImportance(item.importance),
          whyItMatters: String(item.whyItMatters || '').trim(),
          whatToLearn: String(item.whatToLearn || '').trim(),
          suggestedProject: String(item.suggestedProject || '').trim(),
          priority: normalizeRelevanceLevel(item.priority),
        }))
    : [];

  return {
    aiMatchScore: assertFiniteScore(payload.aiMatchScore, 'aiMatchScore'),
    experienceRelevanceScore: assertFiniteScore(
      payload.experienceRelevanceScore,
      'experienceRelevanceScore'
    ),
    projectRelevanceScore: assertFiniteScore(
      payload.projectRelevanceScore,
      'projectRelevanceScore'
    ),
    suitabilitySummary: payload.suitabilitySummary.trim(),
    relevantExperience,
    projectRelevance,
    transferableSkills,
    improvementSuggestions: normalizeStringArray(
      payload.improvementSuggestions,
      'improvementSuggestions'
    ),
    partiallyDemonstratedSkills,
    missingSkillsDetailed,
    recommendedSkills: normalizeStringArray(payload.recommendedSkills, 'recommendedSkills'),
  };
}

/**
 * Evaluate resume-to-job alignment, skill gaps, and transferable experience using Gemini.
 */
export async function analyzeJobMatchWithGemini(
  { resumeText, jobTitle = '', company = '', jobDescriptionText, ruleMatchSummary },
  clientOverride = null
) {
  if (!resumeText?.trim() || !jobDescriptionText?.trim()) {
    throw new ApiError(400, 'Both resume text and job description text are required for matching.');
  }

  const prompt = `You are a senior career advisor and technical hiring specialist comparing a candidate's resume to a target job description.

STRICT RULES:
1. Base all claims strictly on the provided resume and job description. NEVER invent candidate experience, titles, metrics, or certifications.
2. Recognize equivalent terminology: do NOT classify a skill as missing if the candidate expresses the same capability using different words (e.g., "JS" vs "JavaScript", "GitHub Actions" vs "CI/CD", "Postgres" vs "SQL/PostgreSQL", "Unit Testing" vs "Jest/Automated Testing").
3. Evaluate job responsibilities, relevant work experience, project relevance, transferable skills, and honest suitability.
4. For each genuinely missing skill, explain why it matters for this job, what to learn, a practical project idea, and learning priority (high/medium/low).
5. Never guarantee shortlisting or hiring outcomes.

JOB TITLE: ${jobTitle || 'Not specified'}
COMPANY: ${company || 'Not specified'}

RULE-BASED PRE-CHECK SUMMARY:
- Matched Skills: ${(ruleMatchSummary?.matchingSkills || []).join(', ') || 'None detected'}
- Potentially Missing Skills: ${(ruleMatchSummary?.missingSkills || []).join(', ') || 'None'}

JOB DESCRIPTION:
"""
${jobDescriptionText.slice(0, MAX_JD_PROMPT_CHARS)}
"""

CANDIDATE RESUME:
"""
${resumeText.slice(0, MAX_RESUME_PROMPT_CHARS)}
"""`;

  const { parsed, modelUsed } = await callGeminiJson({
    prompt,
    schema: JOB_MATCH_SCHEMA,
    clientOverride,
  });

  const validated = validateJobMatchAiPayload(parsed);
  return { ...validated, modelUsed };
}

/**
 * Validate and normalize Gemini resume improvement output before saving.
 */
export function validateImprovementAiPayload(payload) {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    throw new ApiError(
      502,
      'AI improvement response was not a JSON object.',
      null,
      'AI_INVALID_RESPONSE'
    );
  }

  if (!payload.summaryImprovement || typeof payload.summaryImprovement !== 'object') {
    throw new ApiError(
      502,
      'AI improvement response is missing "summaryImprovement".',
      null,
      'AI_INVALID_RESPONSE'
    );
  }

  if (!payload.skillsImprovement || typeof payload.skillsImprovement !== 'object') {
    throw new ApiError(
      502,
      'AI improvement response is missing "skillsImprovement".',
      null,
      'AI_INVALID_RESPONSE'
    );
  }

  const normalizeRewriteList = (list) =>
    Array.isArray(list)
      ? list
          .filter((item) => item && typeof item === 'object' && typeof item.improved === 'string' && item.improved.trim())
          .map((item) => ({
            title: String(item.title || '').trim(),
            subtitle: String(item.subtitle || '').trim(),
            original: String(item.original || '').trim(),
            improved: item.improved.trim(),
            rationale: String(item.rationale || '').trim(),
          }))
      : [];

  return {
    summaryImprovement: {
      original: String(payload.summaryImprovement.original || '').trim(),
      improved: String(payload.summaryImprovement.improved || '').trim(),
      rationale: String(payload.summaryImprovement.rationale || '').trim(),
    },
    experienceImprovements: normalizeRewriteList(payload.experienceImprovements),
    projectImprovements: normalizeRewriteList(payload.projectImprovements),
    skillsImprovement: {
      original: normalizeStringArray(payload.skillsImprovement.original || [], 'skillsImprovement.original'),
      improved: normalizeStringArray(payload.skillsImprovement.improved || [], 'skillsImprovement.improved'),
      rationale: String(payload.skillsImprovement.rationale || '').trim(),
    },
  };
}

/**
 * Generate truthful side-by-side improvements for summary, experience, projects, and skills.
 */
export async function improveResumeContentWithGemini(
  { resume, targetRole = '', jobDescriptionText = '' },
  clientOverride = null
) {
  const rawText = resume?.rawText || '';
  if (!rawText.trim()) {
    throw new ApiError(400, 'Resume has no extracted text to improve.');
  }

  const parsed = resume?.parsedData || {};
  const prompt = `You are an executive resume editor helping a candidate strengthen wording and clarity.

STRICT GROUNDING RULES:
1. NEVER invent metrics, percentages, dollar figures, job titles, employers, dates, projects, or certifications.
2. Preserve all factual details of the candidate's actual background. If quantification is helpful where none exists, use a placeholder like [X%] or [N users] rather than fabricating a number.
3. Improve four areas based strictly on what is present:
   - summaryImprovement: refine the professional summary (or synthesize a concise summary strictly from existing resume facts if none exists).
   - experienceImprovements: rewrite work experience descriptions cleanly.
   - projectImprovements: rewrite project descriptions cleanly.
   - skillsImprovement: reorganize and normalize the existing skills (do not add skills the candidate has never demonstrated).

TARGET ROLE CONTEXT: ${targetRole || resume?.targetRole || 'General professional alignment'}
${
  jobDescriptionText
    ? `OPTIONAL JOB CONTEXT:\n"""\n${jobDescriptionText.slice(0, 5000)}\n"""\n`
    : ''
}
CURRENT STRUCTURED DATA:
- Summary: ${parsed.summary || '(Not explicitly separated)'}
- Skills: ${(parsed.skills || []).join(', ') || '(See full text)'}

FULL EXTRACTED RESUME TEXT:
"""
${rawText.slice(0, MAX_RESUME_PROMPT_CHARS)}
"""`;

  const { parsed: rawAiJson, modelUsed } = await callGeminiJson({
    prompt,
    schema: RESUME_IMPROVEMENT_SCHEMA,
    clientOverride,
  });

  const validated = validateImprovementAiPayload(rawAiJson);
  return { ...validated, modelUsed };
}

