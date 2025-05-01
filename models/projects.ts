import mongoose, { Document, Model, Schema, Types } from "mongoose";

export interface IProject extends Document {
  name: string;
  description?: string;
  startDate: Date;
  endDate: Date;
  tags: string[];
  createdBy: string;
  modules: Types.ObjectId[];
  suites: Types.ObjectId[];
  created_at: Date;
  updated_at: Date;
  deleted_at?: Date;
}

const ProjectSchema: Schema = new Schema(
  {
    name: {
      type: String,
      required: [true, "Project name is required"],
      trim: true,
      maxlength: [100, "Project name cannot exceed 100 characters"],
    },
    description: {
      type: String,
      trim: true,
      maxlength: [500, "Description cannot exceed 500 characters"],
    },
    startDate: {
      type: Date,
      required: [true, "Start date is required"],
    },
    endDate: {
      type: Date,
      required: [true, "End date is required"],
      validate: {
        validator: function (this: IProject, value: Date) {
          return value > this.startDate;
        },
        message: "End date must be after start date",
      },
    },
    createdBy: {
      type: String,
      trim: true,
    },
    tags: {
      type: [String],
      default: [],
    },
    modules: [
      {
        type: Schema.Types.ObjectId,
        ref: "Module",
        default: [],
      },
    ],
    suites: [
      {
        type: Schema.Types.ObjectId,
        ref: "Suite",
        default: [],
      },
    ],
    created_at: {
      type: Date,
      default: null,
    },
    updated_at: {
      type: Date,
      default: null,
    },
    deleted_at: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

// Indexes for frequently queried fields
ProjectSchema.index({ name: "text", tags: "text" });
ProjectSchema.index({ startDate: 1 });
ProjectSchema.index({ endDate: 1 });

export const Project: Model<IProject> = mongoose.model<IProject>(
  "Project",
  ProjectSchema
);
