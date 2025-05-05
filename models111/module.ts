import mongoose, { model, Schema, Document } from "mongoose";

export interface IModule extends Document {
  name: string;
  description?: string;
  projectId: string;
  testSuiteId: string;
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
  deletedAt: Date;
}

const ModuleSchema: Schema = new Schema(
  {
    name: { type: String, required: true },
    description: { type: String },
    projectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Project",
      required: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    deletedAt: { type: Date, default: null },
  },
  {
    timestamps: true,
  }
);

// Export the User model
export const Module = model<IModule>("Module", ModuleSchema);
