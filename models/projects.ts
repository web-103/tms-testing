import mongoose, { Document, Model, Schema, Types } from "mongoose";

export interface IProject extends Document {
  name: string;
  description?: string;
  startDate: Date;
  endDate: Date;
  tags: string[];
  createdBy: string;
  deletedAt?: Date;
  isArchive?: Boolean;
}

const ProjectSchema: Schema = new Schema(
  { 
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    description: {
      type: String,
      trim: true,
      maxlength: 500,
    },
    startDate: {
      type: Date,
      required: true,
    },
    endDate: {
      type: Date,
      required: true,
      validate: {
        validator: function (this: IProject, value: Date) {
          return value > this.startDate;
        },
        message: "End date must be after start date",
      },
    },
    isArchive: {
      type: Boolean,
      default: false,
    },
    createdBy: {
      type: String,
      trim: true,
    },
    tags: {
      type: [String],
      default: [],
    },
    deletedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

export const Project: Model<IProject> = mongoose.model<IProject>(
  "Project",
  ProjectSchema
);
