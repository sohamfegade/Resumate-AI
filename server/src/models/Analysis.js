import mongoose from 'mongoose';

const atsCheckSchema = new mongoose.Schema(
  {
    key: { type: String, required: true },
    label: { type: String, required: true },
    category: { type: String, required: true },
    status: {
      type: String,
      enum: ['pass', 'warning', 'fail'],
      required: true,
    },
    score: { type: Number, required: true },
    maxScore: { type: Number, required: true },
    detail: { type: String, required: true },
  },
  { _id: false }
);

const bulletImprovementSchema = new mongoose.Schema(
  {
    original: { type: String, trim: true, default: '' },
    improved: { type: String, trim: true, required: true },
    reason: { type: String, trim: true, default: '' },
  },
  { _id: false }
);

const analysisSchema = new mongoose.Schema(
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
    overallScore: {
      type: Number,
      min: 0,
      max: 100,
      default: null,
    },
    sectionScores: {
      summary: { type: Number, min: 0, max: 100, default: null },
      skills: { type: Number, min: 0, max: 100, default: null },
      experience: { type: Number, min: 0, max: 100, default: null },
      education: { type: Number, min: 0, max: 100, default: null },
      projects: { type: Number, min: 0, max: 100, default: null },
    },
    strengths: { type: [String], default: [] },
    weaknesses: { type: [String], default: [] },
    missingElements: { type: [String], default: [] },
    suggestions: { type: [String], default: [] },
    missingKeywords: { type: [String], default: [] },
    improvedSummary: { type: String, default: '' },
    bulletImprovements: { type: [bulletImprovementSchema], default: [] },
    atsEvaluation: {
      score: { type: Number, min: 0, max: 100, default: null },
      disclaimer: {
        type: String,
        default:
          'Application-generated resume quality assessment based on transparent structure and readability rules. This score does not predict actual employer ATS outcomes.',
      },
      checks: { type: [atsCheckSchema], default: [] },
      passedChecks: { type: [String], default: [] },
      issues: { type: [String], default: [] },
    },
    modelUsed: { type: String, default: '' },
    status: {
      type: String,
      enum: ['pending', 'completed', 'failed'],
      default: 'pending',
    },
    errorMessage: { type: String, default: '' },
    engineVersion: { type: String, default: '2.0' },
  },
  {
    timestamps: true,
  }
);

analysisSchema.index({ user: 1, createdAt: -1 });
analysisSchema.index({ resume: 1, createdAt: -1 });

export const Analysis = mongoose.model('Analysis', analysisSchema);
