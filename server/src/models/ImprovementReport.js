import mongoose from 'mongoose';

const sectionRewriteSchema = new mongoose.Schema(
  {
    title: { type: String, trim: true, default: '' },
    subtitle: { type: String, trim: true, default: '' },
    original: { type: String, trim: true, default: '' },
    improved: { type: String, trim: true, required: true },
    rationale: { type: String, trim: true, default: '' },
  },
  { _id: false }
);

const improvementReportSchema = new mongoose.Schema(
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
    matchReport: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'MatchReport',
      default: null,
    },
    targetRole: { type: String, trim: true, default: '' },
    summaryImprovement: {
      original: { type: String, trim: true, default: '' },
      improved: { type: String, trim: true, default: '' },
      rationale: { type: String, trim: true, default: '' },
    },
    experienceImprovements: {
      type: [sectionRewriteSchema],
      default: [],
    },
    projectImprovements: {
      type: [sectionRewriteSchema],
      default: [],
    },
    skillsImprovement: {
      original: { type: [String], default: [] },
      improved: { type: [String], default: [] },
      rationale: { type: String, trim: true, default: '' },
    },
    appliedSections: {
      type: [String],
      default: [],
    },
    modelUsed: { type: String, default: '' },
  },
  {
    timestamps: true,
  }
);

improvementReportSchema.index({ user: 1, createdAt: -1 });

export const ImprovementReport = mongoose.model('ImprovementReport', improvementReportSchema);
