import mongoose, { Schema, Document, Model } from "mongoose";
import { EntityStatus } from "./roles";

export interface IPermission extends Document {
  name: string;
  key: string;
  description?: string;
  status: EntityStatus;
  createdAt: Date;
  updatedAt: Date;
  deletedAt: Date | null;
}

const PermissionSchema: Schema<IPermission> = new Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    key: {
      type: String,
      required: true,
      unique: true,
      trim: true,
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

PermissionSchema.index({ key: 1 }, { unique: true });

export const Permission: Model<IPermission> = mongoose.model<IPermission>(
  "Permission",
  PermissionSchema
);
