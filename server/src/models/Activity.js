import mongoose from 'mongoose';

const factorSnapshotSchema = new mongoose.Schema(
  {
    factorId: { type: mongoose.Schema.Types.ObjectId, ref: 'EmissionFactor', required: true },
    value: { type: Number, required: true },
    inputUnit: { type: String, required: true },
    outputUnit: { type: String, required: true, default: 'kgCO2e' },
    region: { type: String, required: true },
    sourceName: { type: String, required: true },
    sourceURL: { type: String, required: true },
    sourceYear: { type: Number, required: true },
    version: { type: String, required: true },
    isDemo: { type: Boolean, required: true, default: true },
    methodologyNote: { type: String, required: true },
    boundariesIncluded: { type: String, required: true },
    boundariesExcluded: { type: String, required: true },
  },
  { _id: false }
);

const activitySchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    category: {
      type: String,
      required: true,
      enum: ['transportation', 'electricity', 'fuel', 'waste'],
      index: true,
    },
    activityType: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
    },
    wasteStream: {
      type: String,
      enum: ['wet', 'dry', 'recyclable', 'food', null],
      default: null,
    },
    treatmentMethod: {
      type: String,
      enum: ['landfill', 'recycling', 'composting', 'incineration', null],
      default: null,
    },
    quantity: {
      type: Number,
      required: true,
      min: [0, 'Quantity cannot be negative'],
    },
    inputUnit: {
      type: String,
      required: true,
      trim: true,
    },
    region: {
      type: String,
      required: true,
      uppercase: true,
      trim: true,
      default: 'GLOBAL',
    },
    activityDate: {
      type: Date,
      required: true,
      default: Date.now,
      index: true,
    },
    notes: {
      type: String,
      trim: true,
      maxlength: 300,
      default: '',
    },
    emissionsKgCO2e: {
      type: Number,
      required: true,
      min: 0,
    },
    isIllustrative: {
      type: Boolean,
      required: true,
      default: true,
    },
    factorSnapshot: {
      type: factorSnapshotSchema,
      required: true,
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

activitySchema.index({ userId: 1, activityDate: -1, createdAt: -1 });
activitySchema.index({ userId: 1, category: 1, activityDate: -1 });

const Activity = mongoose.model('Activity', activitySchema);

export default Activity;
