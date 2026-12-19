import mongoose from 'mongoose';

const checkInSchema = new mongoose.Schema(
  {
    note: { type: String, trim: true, maxlength: 200, default: '' },
    loggedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const userChallengeSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    challengeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Challenge',
      required: true,
      index: true,
    },
    progressCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    targetCount: {
      type: Number,
      required: true,
      min: 1,
    },
    status: {
      type: String,
      enum: ['active', 'completed'],
      default: 'active',
    },
    pointsAwarded: {
      type: Number,
      default: 0,
      min: 0,
    },
    badgeEarned: {
      type: String,
      default: null,
    },
    isSelfReported: {
      type: Boolean,
      default: true,
      immutable: true,
    },
    checkIns: {
      type: [checkInSchema],
      default: [],
    },
    completedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        ret.id = ret._id.toString();
        ret.userId = ret.userId.toString();
        ret.challengeId = ret.challengeId.toString();
        delete ret._id;
        delete ret.__v;
        return ret;
      },
    },
  }
);

userChallengeSchema.index({ userId: 1, challengeId: 1 }, { unique: true });

const UserChallenge = mongoose.model('UserChallenge', userChallengeSchema);

export default UserChallenge;
