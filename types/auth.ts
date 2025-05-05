export interface RegisterRequest {
  firstName?: string;
  lastName?: string;
  email: string;
  password: string;
  roleId: string;
}

export interface UserResponse {
  id: string;
  firstName?: string;
  lastName?: string;
  email: string;
  isVerified?: boolean;
  confirmationEmailToken?: string;
  confirmationEmailTokenExpiry?: Date;
  resetPasswordToken?: string;
  resetPasswordTokenExpiry?: Date;
  createdAt?: Date;
  updatedAt?: Date;
  deletedAt?: Date | null;
}

export interface AuthResponse {
  token: string;
}

export interface ErrorResponse {
  message: string;
  errors?: { [field: string]: string }[];
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  token: string;
  user: {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
    role: any;
  };
}

export interface ForgotPasswordRequest {
  email: string;
}

export interface ResetPasswordRequest {
  token: string;
  newPassword: string;
}

export interface ChangePasswordRequest {
  currentPassword: string;
  newPassword: string;
}
