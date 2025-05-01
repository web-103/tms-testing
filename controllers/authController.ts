import { Request, Response } from "express";
import {
  RegisterRequest,
  UserResponse,
  ErrorResponse,
  LoginRequest,
  LoginResponse,
  ForgotPasswordRequest,
  ResetPasswordRequest,
  ChangePasswordRequest,
} from "../types/auth";
import { User } from "../models/users";
import i18n from "i18n";
import { _error, handleError, handleSuccess } from "../utils/responseHandler";
import {
  _statuscode,
  generateRandomToken,
  generateToken,
  hashPassword,
  verifyPassword,
} from "../utils/helper";
import { sendEmail } from "../services/emailService";
import { AUTH, CONSTANT } from "../utils/constant";

export const register = async (
  req: Request<{}, {}, RegisterRequest>,
  res: Response<UserResponse | ErrorResponse>
) => {
  const { firstName, lastName, email, password, roleId } = req.body;

  try {
    if (!email) {
      return _error(res, AUTH.EMAIL_REQUIRED, 400, {});
    }

    if (!CONSTANT.passwordRegex.test(password)) {
      return _error(res, AUTH.PASSWORD_INVALID, 400, {});
    }

    if (!CONSTANT.emailRegex.test(email)) {
      return _error(res, AUTH.EMAIL_INVALID, 400, {});
    }

    const existing = await User.findOne({ email });
    if (existing) {
      return _error(res, AUTH.EMAIL_ALREADY_EXIST, 409, {});
    }

    // Hash the password
    const hashedPassword = await hashPassword(password);

    const newUser = await User.create({
      firstName,
      lastName,
      email,
      password: hashedPassword,
      isVerified: false,
      roleId,
    });

    const confirmEmailToken = generateRandomToken();
    const verificationTokenExpiryHours = 24; // TODO: Change and made dynamic

    const tokenExpiry = new Date();
    tokenExpiry.setHours(tokenExpiry.getHours() + verificationTokenExpiryHours);

    if (isNaN(tokenExpiry.getTime())) {
      throw new Error("Invalid token expiry date");
    }

    const confirmationLink = `${process.env.BACKEND_URL}/auth/verify-email/${confirmEmailToken}`;

    newUser.confirmationEmailToken = confirmEmailToken;
    newUser.confirmationEmailTokenExpiry = tokenExpiry;

    await newUser.save();

    // sendEmail(
    //   newUser.email,
    //   AUTH.VERIFICATION_EMAIL_SUBJECT,
    //   '<p>Hello {{firstName}},</p><p>Please verify your email: <a href="{{confirmationLink}}">Click here</a></p>',
    //   {
    //     firstName: newUser.firstName,
    //     confirmationLink,
    //   }
    // );

    sendEmail(
      newUser.email,
      "Verify Your Email Address",
      '<p>Hello {{firstName}},</p><p>Please verify your email: <a href="{{confirmationLink}}">Click here</a></p>',
      {
        firstName: newUser.firstName,
        confirmationLink,
      }
    );

    const userResponse: UserResponse = {
      id: newUser.id,
      firstName: newUser.firstName,
      lastName: newUser.lastName,
      email: newUser.email,
      confirmationEmailToken: newUser.confirmationEmailToken,
      confirmationEmailTokenExpiry: newUser.confirmationEmailTokenExpiry,
      resetPasswordToken: newUser.resetPasswordToken,
      resetPasswordTokenExpiry: newUser.resetPasswordTokenExpiry,
      createdAt: newUser.created_at,
      updatedAt: newUser.updated_at,
      deletedAt: newUser.deleted_at,
    };

    return handleSuccess(
      res,
      AUTH.SUCCESS_USER_REGISTER,
      userResponse,
      {},
      201,
      "UserModule"
    );
  } catch (err: any) {
    return handleError(
      res,
      AUTH.INTERNAL_SERVER_ERROR,
      req.body,
      {},
      500,
      "UserModule"
    );
  }
};

export const Test = async (req: any, res: any) => {
  console.log("req=======> ", req.user);
  console.log("✅ Access granted to /test-route");
  return res.status(200).json({
    message: "You have access to /test-route",
  });
};

export const login = async (
  req: Request<{}, {}, LoginRequest>,
  res: Response<LoginResponse | ErrorResponse>
) => {
  const { email, password } = req.body;

  try {
    if (!email) {
      return _error(res, AUTH.EMAIL_REQUIRED, 400, {});
    }

    if (!password) {
      return _error(res, AUTH.PASSWORD_REQUIRED, 400, {});
    }

    const user = await User.findOne({ email }).populate("roleId");

    if (!user) {
      return _error(res, AUTH.INVALID_EMAIL_OR_PASSWORD, 401, {});
    }

    const isPasswordValid = await verifyPassword(password, user.password);

    if (!isPasswordValid) {
      return _error(res, AUTH.INVALID_EMAIL_OR_PASSWORD, 401, {});
    }

    if (!user.isVerified) {
      return _error(res, AUTH.USER_NOT_VERIFIED, 403, {});
    }
    const token = generateToken(user);

    const response: LoginResponse = {
      token,
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        role: user.roleId,
      },
    };

    return handleSuccess(
      res,
      AUTH.SUCCESS_USER_LOGIN,
      response,
      {},
      200,
      "UserModule"
    );
  } catch (err: any) {
    return handleError(
      res,
      AUTH.INTERNAL_SERVER_ERROR,
      req.body,
      {},
      500,
      "UserModule"
    );
  }
};

export const verifyEmail = async (
  req: Request<{ token: string }>,
  res: Response<{ message: string; success: boolean } | ErrorResponse>
) => {
  const { token } = req.params;

  try {
    if (!token) {
      return _error(res, AUTH.TOKEN_REQUIRED, 400, {});
    }

    // Find user by verification token
    const user = await User.findOne({
      confirmationEmailToken: token,
    }).select("+confirmationEmailToken +confirmationEmailTokenExpiry");

    if (!user) {
      return _error(res, AUTH.INVALID_TOKEN, 404, {});
    }

    // Check if token is expired
    if (
      !user.confirmationEmailTokenExpiry ||
      user.confirmationEmailTokenExpiry < new Date()
    ) {
      return _error(res, AUTH.TOKEN_EXPIRED, 400, {});
    }

    // Update user verification status
    user.isVerified = true;
    user.isActive = true;
    user.confirmationEmailToken = null;
    user.confirmationEmailTokenExpiry = null;

    await user.save();

    return handleSuccess(
      res,
      AUTH.EMAIL_VERIFIED,
      {
        message: AUTH.EMAIL_VERIFIED_SUCCESS,
        success: true,
      },
      {},
      200,
      "UserModule"
    );
  } catch (err: any) {
    console.error("Email verification error:", err);
    return handleError(
      res,
      AUTH.INTERNAL_SERVER_ERROR,
      req.params,
      {},
      500,
      "UserModule"
    );
  }
};

export const forgotPassword = async (
  req: Request<{}, {}, ForgotPasswordRequest>,
  res: Response<{ message: string; success: boolean } | ErrorResponse>
) => {
  const { email } = req.body;

  try {
    if (!email) {
      return _error(res, AUTH.EMAIL_REQUIRED, _statuscode.BAD_REQUEST, {});
    }

    const user = await User.findOne({ email, deletedAt: null, isActive: true });

    if (!user) {
      return _error(res, AUTH.USER_NOT_FOUND, _statuscode.NOT_FOUND, {});
    }

    // Generate reset token and expiry
    const resetToken = generateRandomToken();
    const verificationTokenExpiryHours = 24; // TODO: Change to dynamic

    const tokenExpiry = new Date();
    tokenExpiry.setHours(tokenExpiry.getHours() + verificationTokenExpiryHours);

    // Update user with reset token
    user.resetPasswordToken = resetToken;
    user.resetPasswordTokenExpiry = tokenExpiry;
    await user.save();

    // Send reset email
    const resetLink = `${process.env.BACKEND_URL}/auth/reset-password/${resetToken}`;

    sendEmail(
      user.email,
      "Reset Your Password",
      `
            <div style="font-family: Arial, sans-serif; line-height: 1.6;">
              <p>Hello ${user.firstName},</p>
              <p>Click below to reset your password:</p>
              <p>
                <a href="${resetLink}" 
                   style="display: inline-block; padding: 8px 16px; background: #2563eb; 
                          color: white; text-decoration: none; border-radius: 4px;">
                  Reset Password
                </a>
              </p>
              <p><small>Link expires in 24 hours. Ignore if you didn't request this.</small></p>
            </div>
            `,
      {
        firstName: user.firstName,
        resetLink,
      }
    );

    // sendEmail(
    //     user.email,
    //     i18n.__('FORGOT_PASSWORD_SUBJECT'),
    //     i18n.__('FORGOT_PASSWORD_TEMPLATE'),
    //     {
    //         firstName: user.firstName,
    //         resetLink
    //     }
    // );

    return handleSuccess(
      res,
      AUTH.PASSWORD_RESET_EMAIL_SENT,
      {
        message: AUTH.PASSWORD_RESET_EMAIL_SENT,
        success: true,
      },
      {},
      _statuscode.OK,
      "AuthModule"
    );
  } catch (err: any) {
    return handleError(
      res,
      AUTH.INTERNAL_SERVER_ERROR,
      req.body,
      {},
      _statuscode.INTERNAL_SERVER_ERROR,
      "AuthModule"
    );
  }
};

export const resetPassword = async (
  req: Request<{}, {}, ResetPasswordRequest>,
  res: Response<{ message: string; success: boolean } | ErrorResponse>
) => {
  const { token, newPassword } = req.body;

  try {
    // Validate input
    if (!token || !newPassword) {
      return _error(
        res,
        AUTH.TOKEN_AND_PASSWORD_REQUIRED,
        _statuscode.BAD_REQUEST,
        {}
      );
    }

    // Find user by reset token
    const user = await User.findOne({
      resetPasswordToken: token,
      deletedAt: null,
      isActive: true,
    }).select("+resetPasswordToken +resetPasswordTokenExpiry");

    if (!user) {
      return _error(res, AUTH.INVALID_TOKEN, _statuscode.NOT_FOUND, {});
    }

    // Check token expiration
    if (
      !user.resetPasswordTokenExpiry ||
      user.resetPasswordTokenExpiry < new Date()
    ) {
      return _error(res, AUTH.TOKEN_EXPIRED, _statuscode.BAD_REQUEST, {});
    }

    if (!CONSTANT.passwordRegex.test(newPassword)) {
      return _error(res, AUTH.PASSWORD_INVALID, _statuscode.BAD_REQUEST, {});
    }

    // Hash and update password
    user.password = await hashPassword(newPassword);
    user.resetPasswordToken = undefined;
    user.resetPasswordTokenExpiry = undefined;

    await user.save();

    return handleSuccess(
      res,
      AUTH.PASSWORD_RESET_SUCCESS,
      {
        message: AUTH.PASSWORD_RESET_SUCCESS,
        success: true,
      },
      {},
      _statuscode.OK,
      "AuthModule"
    );
  } catch (err: any) {
    return handleError(
      res,
      AUTH.INTERNAL_SERVER_ERROR,
      req.body,
      {},
      _statuscode.INTERNAL_SERVER_ERROR,
      "AuthModule"
    );
  }
};

export const changePassword = async (
  req: Request<{}, {}, ChangePasswordRequest>,
  res: Response<{ message: string; success: boolean } | ErrorResponse>
) => {
  const { currentPassword, newPassword } = req.body;
  const userId = req.user?.id;

  try {
    if (!currentPassword || !newPassword) {
      return _error(res, AUTH.PASSWORDS_REQUIRED, _statuscode.BAD_REQUEST, {});
    }

    const user = await User.findOne({
      _id: userId,
      deletedAt: null,
      isActive: true,
    });

    if (!user) {
      return _error(res, AUTH.USER_NOT_FOUND, _statuscode.NOT_FOUND, {});
    }

    const isPasswordValid = await verifyPassword(
      currentPassword,
      user.password
    );
    if (!isPasswordValid) {
      return _error(
        res,
        AUTH.OLD_PASSWORD_INCORRECT,
        _statuscode.BAD_REQUEST,
        {}
      );
    }

    if (!CONSTANT.passwordRegex.test(newPassword)) {
      return _error(res, AUTH.PASSWORD_INVALID, _statuscode.BAD_REQUEST, {});
    }

    user.password = await hashPassword(newPassword);
    await user.save();

    return handleSuccess(
      res,
      AUTH.PASSWORD_CHANGED,
      {
        message: AUTH.PASSWORD_CHANGED_SUCCESS,
        success: true,
      },
      {},
      _statuscode.OK,
      "AuthModule"
    );
  } catch (err: any) {
    console.error(err);
    return handleError(
      res,
      AUTH.INTERNAL_SERVER_ERROR,
      req.body,
      {},
      _statuscode.INTERNAL_SERVER_ERROR,
      "AuthModule"
    );
  }
};
