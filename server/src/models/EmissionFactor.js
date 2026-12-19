import mongoose from 'mongoose';

const validitySchema = new mongoose.Schema(
  {
    effectiveFrom: { type: Date, required: true, default: () => new Date('2024-01-01T00:00:00.000Z') },
    effectiveTo: { type: Date, default: null },
    isActive: { type: Boolean, default: true, index: true },
    boundariesIncluded: { type: String, required: true, trim: true },
    boundariesExcluded: { type: String, required: true, trim: true },
    methodologyNote: { type: String, required: true, trim: true },
  },
  { _id: false }
);

const emissionFactorSchema = new mongoose.Schema(
  {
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
      index: true,
    },
    treatmentMethod: {
      type: String,
      trim: true,
      lowercase: true,
      default: null,
    },
    value: {
      type: Number,
      required: true,
      min: [0, 'Emission factor value cannot be negative'],
    },
    inputUnit: {
      type: String,
      required: true,
      trim: true,
    },
    outputUnit: {
      type: String,
      required: true,
      default: 'kgCO2e',
      trim: true,
    },
    region: {
      type: String,
      required: true,
      uppercase: true,
      trim: true,
      default: 'GLOBAL',
      index: true,
    },
    sourceName: {
      type: String,
      required: true,
      trim: true,
    },
    sourceURL: {
      type: String,
      required: true,
      trim: true,
    },
    sourceYear: {
      type: Number,
      required: true,
      min: 1990,
      max: 2100,
    },
    version: {
      type: String,
      required: true,
      trim: true,
      default: '2024.1',
    },
    isDemo: {
      type: Boolean,
      required: true,
      default: true,
    },
    validity: {
      type: validitySchema,
      required: true,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        ret.id = ret._id.toString();
        delete ret._id;
        delete ret.__v;
        return ret;
      },
    },
  }
);

emissionFactorSchema.index(
  {
    category: 1,
    activityType: 1,
    treatmentMethod: 1,
    inputUnit: 1,
    region: 1,
    version: 1,
  },
  { unique: true }
);

const EmissionFactor = mongoose.model('EmissionFactor', emissionFactorSchema);

export default EmissionFactor;
