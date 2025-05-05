// import { Request, Response } from "express";
// import {
//   RegisterRequest,
//   UserResponse,
//   ErrorResponse,
//   LoginRequest,
//   LoginResponse,
//   ForgotPasswordRequest,
//   ResetPasswordRequest,
//   ChangePasswordRequest,
// } from "../types/auth";
// import { UserModel } from "../interfaces/users";
// import { _error, handleError, handleSuccess } from "../utils/responseHandler";
// import {
//   _statuscode,
//   generateRandomToken,
//   generateToken,
//   hashPassword,
//   verifyPassword,
// } from "../utils/helper";
// import { sendEmail } from "../services/emailService";
// import { AUTH, CONSTANT } from "../utils/constant";
// import { mails, mailsSubject } from "../services/emailTemplate";
// import { Op } from "sequelize";

// export const register = async (
//   req: Request<{}, {}, RegisterRequest>,
//   res: Response<UserResponse | ErrorResponse>
// ) => {
//   const { firstName, lastName, email, password, roleId } = req.body;
//   try {
//     // Check existing user
//     const existing = await UserModel.findOne({
//       where: { email, deletedAt: null },
//     });
//     if (existing) {
//       return _error(res, AUTH.EMAIL_ALREADY_EXIST, 409, {});
//     }

//     // Hash the password
//     const hashedPassword = await hashPassword(password);

//     // Generate email confirmation token & expiry
//     const confirmEmailToken = generateRandomToken();
//     const verificationTokenExpiryHours = parseInt(
//       CONSTANT.SIGNUP_VERFICATION_TOKEN_VERIFICATION_EXPIRY || "24",
//       10
//     );
//     const tokenExpiry = new Date();
//     tokenExpiry.setHours(tokenExpiry.getHours() + verificationTokenExpiryHours);

//     // Create user
//     const newUser = await UserModel.create({
//       firstName,
//       lastName,
//       email,
//       password: hashedPassword,
//       roleId,
//       confirmationEmailToken: confirmEmailToken,
//       confirmationEmailTokenExpiry: tokenExpiry,
//     });

//     // Send verification email
//     const confirmationLink = `${process.env.BACKEND_URL}/auth/verify-email/${confirmEmailToken}`;
//     await sendEmail(
//       mails.VERIFY_EMAIL,
//       { firstname: firstName, verify_link: confirmationLink, email },
//       mailsSubject.VERIFY_MAIL
//     );

//     // Prepare response
//     const userResponse: UserResponse = {
//       id: newUser.id,
//       firstName: newUser.firstName,
//       lastName: newUser.lastName,
//       email: newUser.email,
//       confirmationEmailToken: newUser.confirmationEmailToken,
//       confirmationEmailTokenExpiry: newUser.confirmationEmailTokenExpiry,
//       resetPasswordToken: newUser.resetPasswordToken,
//       resetPasswordTokenExpiry: newUser.resetPasswordTokenExpiry,
//     };

//     return handleSuccess(
//       res,
//       AUTH.SUCCESS_USER_REGISTER,
//       userResponse,
//       {},
//       _statuscode.SUCCESS,
//       "UserModule"
//     );
//   } catch (err: any) {
//     console.error("Error in register API", err);
//     return handleError(
//       res,
//       AUTH.INTERNAL_SERVER_ERROR,
//       req.body,
//       {},
//       _statuscode.SERVER_ERROR,
//       "UserModule"
//     );
//   }
// };

// export const login = async (
//   req: Request<{}, {}, LoginRequest>,
//   res: Response<LoginResponse | ErrorResponse>
// ) => {
//   const { email, password } = req.body;
//   try {
//     const user = await UserModel.findOne({
//       where: { email, deletedAt: null },
//       include: ["role"],
//     });
//     if (!user) {
//       return handleError(
//         res,
//         AUTH.INVALID_EMAIL_OR_PASSWORD,
//         req.body,
//         {},
//         _statuscode.BAD_REQUEST,
//         "Login"
//       );
//     }

//     const isPasswordValid = await verifyPassword(password, user.password);
//     if (!isPasswordValid) {
//       return handleError(
//         res,
//         AUTH.INVALID_EMAIL_OR_PASSWORD,
//         req.body,
//         {},
//         _statuscode.BAD_REQUEST,
//         "Login"
//       );
//     }

//     if (!user.isVerified) {
//       return handleError(
//         res,
//         AUTH.USER_NOT_VERIFIED,
//         req.body,
//         {},
//         _statuscode.BAD_REQUEST,
//         "Login"
//       );
//     }

//     const token = generateToken(user);
//     const response: LoginResponse = {
//       token,
//       user: {
//         id: user.id,
//         email: user.email,
//         firstName: user.firstName,
//         lastName: user.lastName,
//         role: user.role, // Assumes association alias 'role'
//       },
//     };

//     return handleSuccess(
//       res,
//       AUTH.SUCCESS_USER_LOGIN,
//       response,
//       {},
//       _statuscode.SUCCESS,
//       "UserModule"
//     );
//   } catch (err: any) {
//     console.error("Error in login API", err);
//     return handleError(
//       res,
//       AUTH.INTERNAL_SERVER_ERROR,
//       req.body,
//       {},
//       _statuscode.SERVER_ERROR,
//       "UserModule"
//     );
//   }
// };

// export const verifyEmail = async (
//   req: Request<{ token: string }>,
//   res: Response<{ message: string; success: boolean } | ErrorResponse>
// ) => {
//   const { token } = req.params;

//   try {
//     if (!token) {
//       return handleError(
//         res,
//         AUTH.TOKEN_REQUIRED,
//         req.body,
//         {},
//         _statuscode.BAD_REQUEST,
//         "Verify Email"
//       );
//     }

//     const user = await UserModel.findOne({
//       where: { confirmationEmailToken: token, deletedAt: null },
//       attributes: {
//         include: ["confirmationEmailToken", "confirmationEmailTokenExpiry"],
//       },
//     });

//     if (!user) {
//       return _error(res, AUTH.INVALID_TOKEN, _statuscode.BAD_REQUEST, {});
//     }

//     if (
//       !user.confirmationEmailTokenExpiry ||
//       user.confirmationEmailTokenExpiry < new Date()
//     ) {
//       return _error(res, AUTH.TOKEN_EXPIRED, _statuscode.BAD_REQUEST, {});
//     }

//     user.isVerified = true;
//     user.isActive = true;
//     user.confirmationEmailToken = null;
//     user.confirmationEmailTokenExpiry = null;
//     await user.save();

//     return handleSuccess(
//       res,
//       AUTH.EMAIL_VERIFIED,
//       {},
//       {},
//       _statuscode.SUCCESS,
//       "UserModule"
//     );
//   } catch (err: any) {
//     console.error("Email verification error:", err);
//     return handleError(
//       res,
//       AUTH.INTERNAL_SERVER_ERROR,
//       req.params,
//       {},
//       _statuscode.SERVER_ERROR,
//       "UserModule"
//     );
//   }
// };

// export const forgotPassword = async (
//   req: Request<{}, {}, ForgotPasswordRequest>,
//   res: Response<{ message: string; success: boolean } | ErrorResponse>
// ) => {
//   const { email } = req.body;

//   try {
//     const user = await UserModel.findOne({
//       where: { email, deletedAt: null, isActive: true },
//     });

//     if (!user) {
//       return _error(res, AUTH.USER_NOT_FOUND, _statuscode.BAD_REQUEST, {});
//     }

//     const resetToken = generateRandomToken();
//     const tokenExpiry = new Date();
//     tokenExpiry.setHours(tokenExpiry.getHours() + 24);

//     user.resetPasswordToken = resetToken;
//     user.resetPasswordTokenExpiry = tokenExpiry;
//     await user.save();

//     const resetLink = `${process.env.BACKEND_URL}/reset-password/${resetToken}`;
//     await sendEmail(
//       mails.FORGOT_PASSWORD,
//       { firstname: user.firstName, tokenMail: resetLink, email },
//       mailsSubject.FORGOT_PASSWORD
//     );

//     return handleSuccess(
//       res,
//       AUTH.PASSWORD_RESET_EMAIL_SENT,
//       {},
//       {},
//       _statuscode.SUCCESS,
//       "AuthModule"
//     );
//   } catch (err: any) {
//     console.error("Forgot password error:", err);
//     return handleError(
//       res,
//       AUTH.INTERNAL_SERVER_ERROR,
//       req.body,
//       {},
//       _statuscode.SERVER_ERROR,
//       "AuthModule"
//     );
//   }
// };

// export const resetPassword = async (
//   req: Request<{}, {}, ResetPasswordRequest>,
//   res: Response<{ message: string; success: boolean } | ErrorResponse>
// ) => {
//   const { token, newPassword } = req.body;

//   try {
//     if (!token || !newPassword) {
//       return _error(
//         res,
//         AUTH.TOKEN_AND_PASSWORD_REQUIRED,
//         _statuscode.BAD_REQUEST,
//         {}
//       );
//     }

//     const user = await UserModel.findOne({
//       where: { resetPasswordToken: token, deletedAt: null, isActive: true },
//       attributes: {
//         include: ["resetPasswordToken", "resetPasswordTokenExpiry"],
//       },
//     });

//     if (!user) {
//       return _error(res, AUTH.INVALID_TOKEN, _statuscode.NOT_FOUND, {});
//     }

//     if (
//       !user.resetPasswordTokenExpiry ||
//       user.resetPasswordTokenExpiry < new Date()
//     ) {
//       return _error(res, AUTH.TOKEN_EXPIRED, _statuscode.BAD_REQUEST, {});
//     }

//     user.password = await hashPassword(newPassword);
//     user.resetPasswordToken = null;
//     user.resetPasswordTokenExpiry = null;
//     await user.save();

//     return handleSuccess(
//       res,
//       AUTH.PASSWORD_RESET_SUCCESS,
//       {},
//       {},
//       _statuscode.SUCCESS,
//       "AuthModule"
//     );
//   } catch (err: any) {
//     console.error("Reset password error:", err);
//     return handleError(
//       res,
//       AUTH.INTERNAL_SERVER_ERROR,
//       req.body,
//       {},
//       _statuscode.SERVER_ERROR,
//       "AuthModule"
//     );
//   }
// };

// export const changePassword = async (
//   req: Request<{}, {}, ChangePasswordRequest>,
//   res: Response<{ message: string; success: boolean } | ErrorResponse>
// ) => {
//   const { currentPassword, newPassword } = req.body;
//   const userId = req.user?.id;

//   try {
//     if (!currentPassword || !newPassword) {
//       return _error(res, AUTH.PASSWORDS_REQUIRED, _statuscode.BAD_REQUEST, {});
//     }

//     const user = await UserModel.findByPk(userId, {
//       where: { deletedAt: null, isActive: true },
//     });
//     if (!user) {
//       return _error(res, AUTH.USER_NOT_FOUND, _statuscode.NOT_FOUND, {});
//     }

//     const isPasswordValid = await verifyPassword(
//       currentPassword,
//       user.password!
//     );
//     if (!isPasswordValid) {
//       return _error(
//         res,
//         AUTH.OLD_PASSWORD_INCORRECT,
//         _statuscode.BAD_REQUEST,
//         {}
//       );
//     }

//     user.password = await hashPassword(newPassword);
//     await user.save();

//     return handleSuccess(
//       res,
//       AUTH.PASSWORD_CHANGED,
//       { message: AUTH.PASSWORD_CHANGED_SUCCESS, success: true },
//       {},
//       _statuscode.OK,
//       "AuthModule"
//     );
//   } catch (err: any) {
//     console.error(err);
//     return handleError(
//       res,
//       AUTH.INTERNAL_SERVER_ERROR,
//       req.body,
//       {},
//       _statuscode.INTERNAL_SERVER_ERROR,
//       "AuthModule"
//     );
//   }
// };
