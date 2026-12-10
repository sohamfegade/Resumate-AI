import mongoose from 'mongoose';

const partialSkillSchema = new mongoose.Schema(
  {
    skill: { type: String, trim: true, required: true },
    evidence: { type: String, trim: true, default: '' },
    gap: { type: String, trim: true, default: '' },
  },
  { _id: false }
);

const missingSkillGuideSchema = new mongoose.Schema(
  {
    skill: { type: String, trim: true, required: true },
    importance: {
      type: String,
      enum: ['required', 'preferred'],
      default: 'required',
    },
    whyItMatters: { type: String, trim: true, default: '' },
    whatToLearn: { type: String, trim: true, default: '' },
    suggestedProject: { type: String, trim: true, default: '' },
    priority: {
      type: String,
      enum: ['high', 'medium', 'low'],
      default: 'medium',
    },
  },
  { _id: false }
);

const relevantExperienceItemSchema = new mongoose.Schema(
  {
    role: { type: String, trim: true, default: '' },
    relevance: {
      type: String,
      enum: ['high', 'medium', 'low'],
      default: 'medium',
    },
    matchedResponsibilities: { type: [String], default: [] },
    explanation: { type: String, trim: true, default: '' },
  },
  { _id: false }
);

const projectRelevanceItemSchema = new mongoose.Schema(
  {
    projectName: { type: String, trim: true, default: '' },
    relevance: {
      type: String,
      enum: ['high', 'medium', 'low'],
      default: 'medium',
    },
    explanation: { type: String, trim: true, default: '' },
  },
  { _id: false }
);

const transferableSkillSchema = new mongoose.Schema(
  {
    skill: { type: String, trim: true, required: true },
    howItApplies: { type: String, trim: true, default: '' },
  },
  { _id: false }
);

const matchReportSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    resume: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Resume',
      required: true,
      index: true,
    },
    jobDescription: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'JobDescription',
      required: true,
      index: true,
    },
    matchScore: {
      type: Number,
      min: 0,
      max: 100,
      default: null,
    },
    scoreBreakdown: {
      ruleScore: { type: Number, min: 0, max: 100, default: 0 },
      aiScore: { type: Number, min: 0, max: 100, default: 0 },
      ruleWeight: { type: Number, default: 0.45 },
      aiWeight: { type: Number, default: 0.55 },
      experienceRelevanceScore: { type: Number, min: 0, max: 100, default: 0 },
      projectRelevanceScore: { type: Number, min: 0, max: 100, default: 0 },
    },
    disclaimer: {
      type: String,
      default:
        'Application-generated alignment estimate based on keyword coverage and AI role comparison. This score does not guarantee shortlisting or interview selection.',
    },
    matchingSkills: { type: [String], default: [] },
    missingSkills: { type: [String], default: [] },
    matchedKeywords: { type: [String], default: [] },
    missingKeywords: { type: [String], default: [] },
    keywordCoverage: {
      totalRequired: { type: Number, default: 0 },
      matchedCount: { type: Number, default: 0 },
      percentage: { type: Number, min: 0, max: 100, default: 0 },
    },
    relevantExperience: { type: [relevantExperienceItemSchema], default: [] },
    projectRelevance: { type: [projectRelevanceItemSchema], default: [] },
    transferableSkills: { type: [transferableSkillSchema], default: [] },
    suitabilitySummary: { type: String, default: '' },
    improvementSuggestions: { type: [String], default: [] },
    skillGapAnalysis: {
      existingSkills: { type: [String], default: [] },
      partiallyDemonstratedSkills: { type: [partialSkillSchema], default: [] },
      missingSkillsDetailed: { type: [missingSkillGuideSchema], default: [] },
      recommendedSkills: { type: [String], default: [] },
    },
    modelUsed: { type: String, default: '' },
    status: {
      type: String,
      enum: ['pending', 'completed', 'failed'],
      default: 'completed',
    },
  },
  {
    timestamps: true,
  }
);

matchReportSchema.index({ user: 1, createdAt: -1 });

export const MatchReport = mongoose.model('MatchReport', matchReportSchema);
