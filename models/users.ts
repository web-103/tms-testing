import mongoose, { model, Schema, Document } from "mongoose";

export interface IUser extends Document {
  firstName?: string;
  lastName?: string;
  email: string;
  password: string | null;
  isVerified: boolean;
  isActive: boolean;
  roleId: mongoose.Types.ObjectId;
  confirmationEmailToken?: string | null;
  confirmationEmailTokenExpiry?: Date | null;
  resetPasswordToken?: string | null;
  resetPasswordTokenExpiry?: Date | null;
  deleted_at: Date | null;
}

const UserSchema: Schema = new Schema(
  {
    firstName: { type: String },
    lastName: { type: String },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: { type: String, default: null },
    isVerified: {
      type: Boolean,
      default: false,
    },
    isActive: {
      type: Boolean,
      default: false,
    },
    roleId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Role",
      required: false,
    },
    confirmationEmailToken: { type: String, select: false },
    confirmationEmailTokenExpiry: { type: Date, select: false },
    resetPasswordToken: { type: String, select: false },
    resetPasswordTokenExpiry: { type: Date, select: false },
    deleted_at: { type: Date, default: null },
  },
  {
    timestamps: true,
  }
);

// Export the User model
export const User = model<IUser>("User", UserSchema);
