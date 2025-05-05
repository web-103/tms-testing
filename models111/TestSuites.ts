import mongoose, { model, Schema, Document } from "mongoose";

export interface ITestSuits extends Document {
  name: string;
  description?: string;
  moduleId: string;
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
  deletedAt: Date;
}

const TestSuitSchema: Schema = new Schema(
  {
    name: { type: String, required: true },
    description: { type: String },
    moduleId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Module",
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
export const TestSuits = model<ITestSuits>("TestSuits", TestSuitSchema);
