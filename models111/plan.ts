import mongoose, { model, Schema, Document } from "mongoose";

export interface IPlan extends Document {
  name: string;
  description?: string;
  numberOfQa?: number;
  createdBy?: number;
  isActive?: boolean;
  deletedAt?: Date;
}

const PlanSchema: Schema = new Schema(
  {
    name: { type: String, required: true },
    description: { type: String },
    isActive: { type: Boolean },
    numberOfQa: { type: Number },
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

export const Plan = model<IPlan>("Plan", PlanSchema);
