import mongoose, { Schema, Document, Model } from "mongoose";

export enum EntityStatus {
  ACTIVE = "Active",
  INACTIVE = "Inactive",
}

export interface IRole extends Document {
  name: string;
  description?: string;
  status: EntityStatus;
  createdAt: Date;
  updatedAt: Date;
  deletedAt: Date | null;
}

const RoleSchema: Schema<IRole> = new Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      unique: true,
      index: true,
    },
    description: { type: String },
    status: {
      type: String,
      enum: Object.values(EntityStatus),
      default: EntityStatus.ACTIVE,
    },
    deletedAt: { type: Date, default: null },
  },
  {
    timestamps: true,
    toJSON: {
      transform: function (doc, ret) {
        ret.id = ret._id;
        delete ret._id;
        delete ret.__v;
      },
    },
  }
);

export const Role: Model<IRole> = mongoose.model<IRole>("Role", RoleSchema);
