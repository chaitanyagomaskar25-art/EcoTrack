import mongoose from 'mongoose';

const legSchema = new mongoose.Schema(
  {
    category: {
      type: String,
      required: true,
      enum: ['transportation', 'electricity', 'fuel', 'waste'],
    },
    activityType: { type: String, required: true, trim: true, lowercase: true },
    treatmentMethod: { type: String, trim: true, lowercase: true, default: null },
    quantity: { type: Number, required: true, min: 0 },
    frequency: { type: Number, required: true, min: 0, default: 1 },
    inputUnit: { type: String, required: true, trim: true },
    region: { type: String, required: true, uppercase: true, default: 'GLOBAL' },
    emissionsKgCO2e: { type: Number, required: true },
    factorSourceName: { type: String, required: true },
    factorSourceYear: { type: Number, required: true },
    factorVersion: { type: String, required: true },
  },
  { _id: false }
);

const scenarioSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: [true, 'Scenario name is required'],
      trim: true,
      minlength: 2,
      maxlength: 100,
    },
    sourceActivityId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Activity',
      default: null,
    },
    baseline: { type: legSchema, required: true },
    simulated: { type: legSchema, required: true },
    comparison: {
      baselineEmissionsKgCO2e: { type: Number, required: true },
      simulatedEmissionsKgCO2e: { type: Number, required: true },
      estimatedReductionKgCO2e: { type: Number, required: true },
      reductionPercent: { type: Number, required: true },
      outcome: {
        type: String,
        enum: ['reduction', 'increase', 'no_change'],
        required: true,
      },
    },
    isIllustrative: { type: Boolean, required: true, default: true },
    assumptions: { type: [String], default: [] },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        ret.id = ret._id.toString();
        ret.userId = ret.userId.toString();
        if (ret.sourceActivityId) {
          ret.sourceActivityId = ret.sourceActivityId.toString();
        }
        delete ret._id;
        delete ret.__v;
        return ret;
      },
    },
  }
);

scenarioSchema.index({ userId: 1, createdAt: -1 });

const Scenario = mongoose.model('Scenario', scenarioSchema);

export default Scenario;
