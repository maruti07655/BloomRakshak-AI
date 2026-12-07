import mongoose from 'mongoose';

const chatMessageSchema = new mongoose.Schema(
  {
    role: {
      type: String,
      enum: ['user', 'assistant'],
      required: true,
    },
    content: { type: String, required: true, maxlength: 8000 },
    language: {
      type: String,
      enum: ['en', 'hi', 'kn', 'mr', 'ta', 'te', 'kok'],
      default: 'en',
    },
    referencedScanIds: { type: [String], default: [] },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: true }
);

const chatSessionSchema = new mongoose.Schema(
  {
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    title: {
      type: String,
      default: 'Agricultural Assistant Session',
      trim: true,
      maxlength: 140,
    },
    language: {
      type: String,
      enum: ['en', 'hi', 'kn', 'mr', 'ta', 'te', 'kok'],
      default: 'en',
    },
    includeScanContext: { type: Boolean, default: false },
    lastInteractionId: { type: String, default: null },
    messages: { type: [chatMessageSchema], default: [] },
  },
  {
    timestamps: true,
  }
);

chatSessionSchema.index({ owner: 1, updatedAt: -1 });

export const ChatSession = mongoose.model('ChatSession', chatSessionSchema);
