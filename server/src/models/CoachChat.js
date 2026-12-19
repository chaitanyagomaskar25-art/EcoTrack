import mongoose from 'mongoose';

const coachMessageSchema = new mongoose.Schema(
  {
    role: {
      type: String,
      enum: ['user', 'assistant'],
      required: true,
    },
    content: {
      type: String,
      required: true,
      trim: true,
    },
    source: {
      type: String,
      default: 'rule_based_fallback',
    },
    isWarning: {
      type: Boolean,
      default: false,
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: true }
);

const coachChatSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
      default: 'New Eco Chat',
    },
    messages: {
      type: [coachMessageSchema],
      default: [],
    },
  },
  { timestamps: true }
);

coachChatSchema.index({ userId: 1, updatedAt: -1 });

export default mongoose.model('CoachChat', coachChatSchema);
