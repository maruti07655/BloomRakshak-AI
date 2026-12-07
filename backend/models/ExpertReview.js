import mongoose from 'mongoose';

const auditEntrySchema = new mongoose.Schema(
  {
    action: { type: String, required: true },
    actorRole: { type: String, required: true },
    note: { type: String, default: '' },
    at: { type: Date, default: Date.now },
  },
  { _id: false }
);

const expertReviewSchema = new mongoose.Schema(
  {
    scan: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Scan',
      required: true,
      unique: true,
      index: true,
    },
    farmer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    reviewer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    status: {
      type: String,
      enum: ['pending', 'under_review', 'confirmed', 'revised', 'rejected', 'needs_info'],
      default: 'pending',
      index: true,
    },
    farmerNote: { type: String, trim: true, maxlength: 800, default: '' },
    reviewerObservations: { type: String, trim: true, maxlength: 1500, default: '' },
    revisedCondition: { type: String, trim: true, maxlength: 200, default: '' },
    additionalInfoRequest: { type: String, trim: true, maxlength: 600, default: '' },
    reviewedAt: { type: Date, default: null },
    auditTrail: { type: [auditEntrySchema], default: [] },
  },
  {
    timestamps: true,
  }
);

expertReviewSchema.index({ status: 1, updatedAt: -1 });

export const ExpertReview = mongoose.model('ExpertReview', expertReviewSchema);
