import mongoose from 'mongoose';

const jobDescriptionSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    title: {
      type: String,
      trim: true,
      maxlength: 140,
      default: 'Target Position',
    },
    company: {
      type: String,
      trim: true,
      maxlength: 120,
      default: '',
    },
    location: {
      type: String,
      trim: true,
      maxlength: 120,
      default: '',
    },
    employmentType: {
      type: String,
      enum: ['full-time', 'part-time', 'contract', 'internship', 'remote'],
      default: 'full-time',
    },
    rawText: {
      type: String,
      required: [true, 'Job description text is required'],
      maxlength: 20000,
    },
    requiredSkills: { type: [String], default: [] },
    preferredSkills: { type: [String], default: [] },
    experienceRequired: { type: String, trim: true, default: '' },
    sourceUrl: { type: String, trim: true, default: '' },
  },
  {
    timestamps: true,
  }
);

jobDescriptionSchema.index({ user: 1, createdAt: -1 });

export const JobDescription = mongoose.model('JobDescription', jobDescriptionSchema);
