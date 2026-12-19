import mongoose from 'mongoose';

const challengeSchema = new mongoose.Schema(
  {
    slug: {
      type: String,
      trim: true,
      sparse: true,
      unique: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 100,
    },
    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: 300,
    },
    category: {
      type: String,
      required: true,
      enum: [
        'public_transport',
        'electricity_saving',
        'waste_segregation',
        'walking_cycling',
        'custom',
      ],
    },
    targetCount: {
      type: Number,
      required: true,
      min: 1,
      max: 365,
    },
    unitLabel: {
      type: String,
      default: 'days',
      trim: true,
    },
    pointsReward: {
      type: Number,
      required: true,
      min: 5,
      max: 1000,
    },
    badgeName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 60,
    },
    isCustom: {
      type: Boolean,
      default: false,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    isSelfReported: {
      type: Boolean,
      default: true,
      immutable: true,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        ret.id = ret._id.toString();
        if (ret.createdBy) ret.createdBy = ret.createdBy.toString();
        delete ret._id;
        delete ret.__v;
        return ret;
      },
    },
  }
);

const Challenge = mongoose.model('Challenge', challengeSchema);

export default Challenge;
