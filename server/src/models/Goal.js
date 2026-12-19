import mongoose from 'mongoose';

const goalSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Goal title is required'],
      trim: true,
      minlength: 2,
      maxlength: 100,
    },
    category: {
      type: String,
      enum: ['all', 'transportation', 'electricity', 'fuel', 'waste'],
      default: 'all',
    },
    baselineStartDate: { type: Date, required: true },
    baselineEndDate: { type: Date, required: true },
    targetStartDate: { type: Date, required: true },
    targetEndDate: { type: Date, required: true },
    targetType: {
      type: String,
      enum: ['percentage', 'kgCO2e'],
      required: true,
    },
    targetValue: {
      type: Number,
      required: true,
      min: [0.01, 'Target value must be positive'],
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        ret.id = ret._id.toString();
        ret.userId = ret.userId.toString();
        delete ret._id;
        delete ret.__v;
        return ret;
      },
    },
  }
);

goalSchema.index({ userId: 1, createdAt: -1 });

const Goal = mongoose.model('Goal', goalSchema);

export default Goal;
