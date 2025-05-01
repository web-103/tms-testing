import mongoose, { model, Schema, Document } from "mongoose";

export interface IUser extends Document {
  id?: string;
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
  created_at: Date;
  updated_at: Date;
  deleted_at: Date | null;
}

const UserSchema: Schema = new Schema({
  id: { type: String, required: false },
  firstName: { type: String, required: false },
  lastName: { type: String, required: false },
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
    required: true,
  },
  confirmationEmailToken: {
    type: String,
    required: false,
    default: null,
    select: false,
  },
  confirmationEmailTokenExpiry: {
    type: Date,
    required: false,
    default: null,
    select: false,
  },
  resetPasswordToken: {
    type: String,
    required: false,
    default: null,
    select: false,
  },
  resetPasswordTokenExpiry: {
    type: Date,
    required: false,
    default: null,
    select: false,
  },
  created_at: { type: Date, default: Date.now },
  updated_at: { type: Date, default: Date.now },
  deleted_at: { type: Date, default: null },
});

UserSchema.method("toJSON", function () {
  const { __v, _id, ...object } = this.toObject();
  object.id = _id;
  return object;
});
// Export the Worker model
export const User = model<IUser>("users", UserSchema);
