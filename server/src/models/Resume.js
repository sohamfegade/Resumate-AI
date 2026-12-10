import mongoose from 'mongoose';

const experienceItemSchema = new mongoose.Schema(
  {
    company: { type: String, trim: true, default: '' },
    title: { type: String, trim: true, default: '' },
    location: { type: String, trim: true, default: '' },
    startDate: { type: String, trim: true, default: '' },
    endDate: { type: String, trim: true, default: '' },
    isCurrent: { type: Boolean, default: false },
    bullets: { type: [String], default: [] },
  },
  { _id: false }
);

const educationItemSchema = new mongoose.Schema(
  {
    institution: { type: String, trim: true, default: '' },
    degree: { type: String, trim: true, default: '' },
    fieldOfStudy: { type: String, trim: true, default: '' },
    graduationYear: { type: String, trim: true, default: '' },
    gpa: { type: String, trim: true, default: '' },
  },
  { _id: false }
);

const projectItemSchema = new mongoose.Schema(
  {
    name: { type: String, trim: true, default: '' },
    description: { type: String, trim: true, default: '' },
    technologies: { type: [String], default: [] },
  },
  { _id: false }
);

export const DEFAULT_SECTION_ORDER = [
  'summary',
  'experience',
  'education',
  'skills',
  'projects',
  'certifications',
  'achievements',
];

const resumeSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Resume title is required'],
      trim: true,
      maxlength: 120,
    },
    targetRole: {
      type: String,
      trim: true,
      maxlength: 100,
      default: '',
    },
    template: {
      type: String,
      enum: ['modern', 'minimal', 'student'],
      default: 'modern',
    },
    sectionOrder: {
      type: [String],
      default: () => [...DEFAULT_SECTION_ORDER],
    },
    fileName: { type: String, trim: true, default: '' },
    fileUrl: { type: String, trim: true, default: '' },
    fileType: {
      type: String,
      enum: ['pdf', 'docx', 'txt', 'builder'],
      default: 'pdf',
    },
    fileSizeBytes: { type: Number, default: 0 },
    rawText: { type: String, default: '' },
    parsedData: {
      name: { type: String, trim: true, default: '' },
      headline: { type: String, trim: true, default: '' },
      email: { type: String, trim: true, default: '' },
      phone: { type: String, trim: true, default: '' },
      location: { type: String, trim: true, default: '' },
      linkedinUrl: { type: String, trim: true, default: '' },
      portfolioUrl: { type: String, trim: true, default: '' },
      summary: { type: String, default: '' },
      experience: { type: [experienceItemSchema], default: [] },
      education: { type: [educationItemSchema], default: [] },
      technicalSkills: { type: [String], default: [] },
      softSkills: { type: [String], default: [] },
      skills: { type: [String], default: [] },
      projects: { type: [projectItemSchema], default: [] },
      certifications: { type: [String], default: [] },
      achievements: { type: [String], default: [] },
    },
    extractionMeta: {
      method: { type: String, default: '' },
      pageCount: { type: Number, default: 0 },
      characterCount: { type: Number, default: 0 },
      wordCount: { type: Number, default: 0 },
      warnings: { type: [String], default: [] },
    },
    version: { type: Number, default: 1, min: 1 },
    isPrimary: { type: Boolean, default: false },
    status: {
      type: String,
      enum: ['draft', 'uploaded', 'parsed', 'archived'],
      default: 'uploaded',
    },
    latestAnalysis: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Analysis',
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

resumeSchema.index({ user: 1, createdAt: -1 });

export const Resume = mongoose.model('Resume', resumeSchema);
