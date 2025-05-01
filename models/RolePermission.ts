import mongoose, { Schema, Document, Model } from "mongoose";
import { EntityStatus } from "./roles";

export interface IRolePermission extends Document {
  roleId: mongoose.Types.ObjectId;
  permissionId: mongoose.Types.ObjectId;
  status: EntityStatus;
  createdAt: Date;
  updatedAt: Date;
  deletedAt: Date | null;
}

const RolePermissionSchema: Schema<IRolePermission> = new Schema(
  {
    roleId: {
      type: Schema.Types.ObjectId,
      ref: "Role",
      required: true,
    },
    permissionId: {
      type: Schema.Types.ObjectId,
      ref: "Permission",
      required: true,
    },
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

// Create compound unique index
RolePermissionSchema.index({ roleId: 1, permissionId: 1 }, { unique: true });

export const RolePermission: Model<IRolePermission> =
  mongoose.model<IRolePermission>("RolePermission", RolePermissionSchema);
