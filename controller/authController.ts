import { Request, Response } from "express";
import {
  ErrorResponse,
  LoginRequest,
  LoginResponse,
  ForgotPasswordRequest,
  ResetPasswordRequest,
  ChangePasswordRequest,
} from "../types/auth";
import { handleError, handleSuccess } from "../utils/responseHandler";
import {
  _statuscode,
  generateRandomToken,
  _generateToken,
  hashPassword,
  verifyPassword,
  createUniqueIdentifier,
  getFEUrl,
} from "../utils/helper";
import { sendEmail, sendVerificationEmail } from "../services/emailService";
import { CONSTANT, MIDDLEWARE, USERTYPES } from "../utils/constant";
import { mails, mailsSubject } from "../services/emailTemplate";
import models from "../models/index";
import { Op } from "sequelize";
import bcrypt from "bcryptjs";

export const register = async (req: Request<{}, {}>, res: Response<{}, {}>) => {
  const {
    firstName,
    lastName,
    email,
    password,
    companyName,
    industry,
    planType,
    token,
    phoneNumber,
  } = req.body;
  try {
    // Hash the password
    const hashedPassword = await hashPassword(password);

    const findUserType = await models.Users.findOne({
      where: {
        email: email,
        deletedAt: null,
      },
    });

    if (findUserType.verificationToken !== token) {
      return handleError(
        res,
        CONSTANT.AUTH.USER_ALREADY_REGISTERED,
        req.body,
        {},
        _statuscode.SERVER_ERROR,
        "Register"
      );
    }
    await models.Users.update(
      {
        firstName,
        lastName,
        password: hashedPassword,
        userType: findUserType.userType,
        companyName,
        industry,
        planType,
        phoneNumber,
      },
      { where: { email, deletedAt: null } }
    );

    const newUser = await models.Users.findOne({
      where: { email, deletedAt: null },
    });
    const userEmail = await sendVerificationEmail(newUser, req);

    newUser.verificationToken = userEmail.confirmEmailToken;
    newUser.verificationTokenExpiry = userEmail.verificationTokenExpiryHours;

    // Prepare response
    const userResponse = {
      id: newUser.id,
      firstName: newUser.firstName,
      lastName: newUser.lastName,
      email: newUser.email,
    };

    const clientIdentify = await createUniqueIdentifier(
      newUser.userType,
      newUser.id
    );

    newUser.uniqueIdentifier = clientIdentify;
    newUser.save();

    return handleSuccess(
      res,
      CONSTANT.AUTH.SUCCESS_USER_REGISTER,
      userResponse,
      {},
      _statuscode.CREATED,
      "Register"
    );
  } catch (err: any) {
    console.error("Error in register API", err);
    return handleError(
      res,
      CONSTANT.AUTH.INTERNAL_SERVER_ERROR,
      req.body,
      {},
      _statuscode.SERVER_ERROR,
      "Register"
    );
  }
};

export const login = async (
  req: Request<{}, {}, LoginRequest>,
  res: Response<LoginResponse | ErrorResponse>
) => {
  const { email, password } = req.body;
  try {
    const user = await models.Users.findOne({
      where: { email, deletedAt: null },
      include: [
        {
          model: models.UserPlans,
          as: "userPlans",
          required: false,
          where: {
            deletedAt: null,
          },
          include: [
            {
              model: models.Plan,
              as: "plan",
              required: false,
              where: {
                deletedAt: null,
              },
            },
          ],
        },
      ],
    });

    if (!user) {
      return handleError(
        res,
        CONSTANT.AUTH.INVALID_EMAIL_OR_PASSWORD,
        req.body,
        {},
        _statuscode.BAD_REQUEST,
        "Login"
      );
    }

    if (!user.isActive) {
      return handleError(
        res,
        CONSTANT.AUTH.USER_NOT_ACTIVE,
        req.body,
        {},
        _statuscode.BAD_REQUEST,
        "Login"
      );
    }

    if (user.userType == USERTYPES.CLIENT_ADMIN && user.userPlans.length > 0) {
      const now = new Date();

      const activePlan = user.userPlans.find((plan) => {
        const createdAt = new Date(plan.createdAt);
        const numberOfDays = Number(plan.numberOfDays ?? 0);

        const expiryDate = new Date(createdAt);
        expiryDate.setDate(expiryDate.getDate() + numberOfDays);

        const isExpired = now > expiryDate;

        return plan.isActive && !isExpired;
      });

      // if (!activePlan) {
      //   return handleError(
      //     res,
      //     CONSTANT.PLAN.PLAN_EXPIRED,
      //     req.body,
      //     {},
      //     _statuscode.BAD_REQUEST,
      //     MIDDLEWARE.USER_NOT_FOUND
      //   );
      // }
    }

    if (user.clientId) {
      const clientAdmin = await models.Users.findOne({
        where: {
          id: user.clientId,
          [Op.or]: [{ isActive: false }, { deletedAt: { [Op.not]: null } }],
        },
      });

      if (clientAdmin) {
        return handleError(
          res,
          CONSTANT.AUTH.CLIENT_DEACTIVATED,
          req.body,
          {},
          _statuscode.FORBIDDEN,
          "Login"
        );
      }
    }
    const isPasswordValid = await verifyPassword(password, user.password);
    if (!isPasswordValid) {
      return handleError(
        res,
        CONSTANT.AUTH.INVALID_EMAIL_OR_PASSWORD,
        req.body,
        {},
        _statuscode.BAD_REQUEST,
        "Login"
      );
    }
    const token = _generateToken(user);

    if (!user.isVerified) {
      return handleError(
        res,
        CONSTANT.AUTH.USER_NOT_VERIFIED,
        req.body,
        {},
        _statuscode.BAD_REQUEST,
        "Login"
      );
    }
    
    if (
      user.userType === USERTYPES.SUPER_ADMIN ||
      user.userType === USERTYPES.CLIENT_ADMIN
    ) {
      const response = {
        token,
        user: {
          id: user.id,
          email: user.email,
          firstName: user.firstName,
          lastName: user.lastName,
          roleId: user.roleId,
          userType: user.userType,
          organizationId: user.organizationId,
        },
      };

      return handleSuccess(
        res,
        CONSTANT.AUTH.SUCCESS_USER_LOGIN,
        response,
        {},
        _statuscode.SUCCESS,
        "Login"
      );
    }

    const rolePermissions = await models.RolePermissions.findOne({
      where: { roleId: user.roleId, deletedAt: null },
      attributes: {
        exclude: ["updatedAt", "deletedAt", "createdAt"],
      },
    });

    if (!rolePermissions) {
      return handleError(
        res,
        CONSTANT.ROLE_PERMISSION.ROLE_PERMISSION_NOT_FOUND,
        {},
        {},
        404,
        "Not Found"
      );
    }

    const permissions = await models.Permissions.findAll({
      where: {
        id: {
          [Op.in]: rolePermissions.permissionIds,
        },
      },
      attributes: ["id", "displayName", "routeName", "subModuleName"],
    });

    const role = await models.Roles.findOne({
      where: { id: user.roleId },
      attributes: ["id", "name", "slug"],
    });

    const response = {
      token,
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        roleId: user.roleId,
        userType: user.userType,
        clientId: user.clientId,
      },
      permissions: { permissions, role },
    };

    return handleSuccess(
      res,
      CONSTANT.AUTH.SUCCESS_USER_LOGIN,
      response,
      {},
      _statuscode.SUCCESS,
      "Login"
    );
  } catch (err: any) {
    console.error("Error in login API", err);
    return handleError(
      res,
      CONSTANT.AUTH.INTERNAL_SERVER_ERROR,
      req.body,
      {},
      _statuscode.SERVER_ERROR,
      "Login"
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
      return handleError(
        res,
        CONSTANT.AUTH.TOKEN_REQUIRED,
        req.body,
        {},
        _statuscode.BAD_REQUEST,
        "Verify Email"
      );
    }

    const user = await models.Users.findOne({
      where: { verificationToken: token, deletedAt: null },
      attributes: {
        include: ["verificationToken", "verificationTokenExpiry"],
      },
    });

    if (!user) {
      return handleError(
        res,
        CONSTANT.AUTH.INVALID_TOKEN,
        "",
        {},
        _statuscode.BAD_REQUEST,
        "Verify Email"
      );
    }

    if (
      !user.verificationTokenExpiry ||
      user.verificationTokenExpiry < new Date()
    ) {
      return handleError(
        res,
        CONSTANT.AUTH.TOKEN_EXPIRED,
        "",
        {},
        _statuscode.BAD_REQUEST,
        "Verify Email"
      );
    }

    user.isVerified = true;
    user.isActive = true;
    user.verificationToken = null;
    user.verificationTokenExpiry = null;
    await user.save();

    return handleSuccess(
      res,
      CONSTANT.AUTH.EMAIL_VERIFIED,
      {},
      {},
      _statuscode.SUCCESS,
      "Verify Email"
    );
  } catch (err: any) {
    console.error("Email verification error:", err);
    return handleError(
      res,
      CONSTANT.AUTH.INTERNAL_SERVER_ERROR,
      req.params,
      {},
      _statuscode.SERVER_ERROR,
      "Verify Email"
    );
  }
};

export const forgotPassword = async (
  req: Request<{}, {}, ForgotPasswordRequest>,
  res: Response<{ message: string; success: boolean } | ErrorResponse>
) => {
  const { email } = req.body;
  const feUrl = getFEUrl(req);

  try {
    const user = await models.Users.findOne({
      where: { email, deletedAt: null },
    });

    if (!user) {
      return handleError(
        res,
        CONSTANT.AUTH.USER_NOT_REGISTERED,
        req.body,
        {},
        _statuscode.BAD_REQUEST,
        "Forgot Password"
      );
    } else if (!user.isActive) {
      return handleError(
        res,
        CONSTANT.AUTH.USER_NOT_ACTIVE,
        req.body,
        {},
        _statuscode.BAD_REQUEST,
        "Forgot Password"
      );
    } else if (!user.isVerified) {
      return handleError(
        res,
        CONSTANT.AUTH.USER_NOT_VERIFIED,
        req.body,
        {},
        _statuscode.BAD_REQUEST,
        "Forgot Password"
      );
    }

    const resetToken = generateRandomToken();
    const tokenExpiry = new Date();
    tokenExpiry.setHours(tokenExpiry.getHours() + 24);

    user.forgotToken = resetToken;
    user.forgotTokenExpiry = tokenExpiry;
    await user.save();

    const resetLink = `${feUrl}/reset-password/${resetToken}`;
    sendEmail(
      mails.FORGOT_PASSWORD,
      { firstname: user.firstName, tokenMail: resetLink, email },
      mailsSubject.FORGOT_PASSWORD
    );

    return handleSuccess(
      res,
      CONSTANT.AUTH.PASSWORD_RESET_EMAIL_SENT,
      {},
      {},
      _statuscode.SUCCESS,
      "Forgot Password"
    );
  } catch (err: any) {
    console.error("Forgot password error:", err);
    return handleError(
      res,
      CONSTANT.AUTH.INTERNAL_SERVER_ERROR,
      req.body,
      {},
      _statuscode.SERVER_ERROR,
      "Forgot Password"
    );
  }
};

export const resetPassword = async (
  req: Request<{}, {}, ResetPasswordRequest>,
  res: Response<{ message: string; success: boolean } | ErrorResponse>
) => {
  const { token, newPassword } = req.body;

  try {
    if (!token || !newPassword) {
      return handleError(
        res,
        CONSTANT.AUTH.TOKEN_AND_PASSWORD_REQUIRED,
        req.body,
        {},
        _statuscode.BAD_REQUEST,
        "Reset Password"
      );
    }

    const user = await models.Users.findOne({
      where: { forgotToken: token, deletedAt: null, isActive: true },
      attributes: {
        include: ["forgotToken", "forgotTokenExpiry"],
      },
    });

    if (!user) {
      return handleError(
        res,
        CONSTANT.AUTH.INVALID_TOKEN,
        req.body,
        {},
        _statuscode.NOT_FOUND,
        "Reset Password"
      );
    }

    if (!user.forgotTokenExpiry || user.forgotTokenExpiry < new Date()) {
      return handleError(
        res,
        CONSTANT.AUTH.TOKEN_EXPIRED,
        req.body,
        {},
        _statuscode.BAD_REQUEST,
        "Reset Password"
      );
    }

    user.password = await hashPassword(newPassword);
    user.forgotToken = null;
    user.forgotTokenExpiry = null;
    await user.save();

    return handleSuccess(
      res,
      CONSTANT.AUTH.PASSWORD_RESET_SUCCESS,
      {},
      {},
      _statuscode.SUCCESS,
      "Reset Password"
    );
  } catch (err: any) {
    console.error("Reset password error:", err);
    return handleError(
      res,
      CONSTANT.AUTH.INTERNAL_SERVER_ERROR,
      req.body,
      {},
      _statuscode.SERVER_ERROR,
      "Reset Password"
    );
  }
};

export const setPassword = async (
  req: Request<{ token: string }, {}, ChangePasswordRequest>,
  res: Response<{ message: string; success: boolean } | ErrorResponse>
) => {
  try {
    const { token } = req.params;
    const { currentPassword, newPassword } = req.body;

    if (!token || !currentPassword || !newPassword) {
      return handleError(
        res,
        CONSTANT.AUTH.TOKEN_AND_PASSWORD_REQUIRED,
        req.body,
        {},
        _statuscode.BAD_REQUEST,
        "Set Password"
      );
    }

    const user = await models.Users.findOne({
      where: {
        verificationToken: token,
        deletedAt: null,
      },
      attributes: [
        "id",
        "password",
        "verificationToken",
        "verificationTokenExpiry",
      ],
    });

    if (!user) {
      return handleError(
        res,
        CONSTANT.AUTH.INVALID_TOKEN,
        "",
        {},
        _statuscode.BAD_REQUEST,
        "Set Password"
      );
    }

    const isPasswordMatch = await bcrypt.compare(
      currentPassword,
      user.password
    );
    if (!isPasswordMatch) {
      return handleError(
        res,
        CONSTANT.AUTH.TEMP_PASSS_NOT_MATCH,
        {},
        {},
        _statuscode.BAD_REQUEST,
        "Set Password"
      );
    }

    const hashedNewPassword = await hashPassword(newPassword);

    await user.update({
      password: hashedNewPassword,
      verificationToken: null,
      isVerified: true,
      verificationTokenExpiry: null,
    });

    return handleSuccess(
      res,
      CONSTANT.AUTH.PASSWORD_RESET_SUCCESS,
      {},
      {},
      _statuscode.SUCCESS,
      "Set Password"
    );
  } catch (error: any) {
    console.error("Set password error:", error);
    return handleError(
      res,
      CONSTANT.AUTH.INTERNAL_SERVER_ERROR,
      req.body,
      {},
      _statuscode.SERVER_ERROR,
      "Set Password"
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
      return handleError(
        res,
        CONSTANT.AUTH.PASSWORDS_REQUIRED,
        req.body,
        {},
        _statuscode.BAD_REQUEST,
        "Change Password"
      );
    }

    const user = await models.Users.findOne({
      where: { id: userId, deletedAt: null, isActive: true },
    });
    if (!user) {
      return handleError(
        res,
        CONSTANT.AUTH.USER_NOT_FOUND,
        req.body,
        {},
        _statuscode.NOT_FOUND,
        "Change Password"
      );
    }

    const isPasswordValid = await verifyPassword(
      currentPassword,
      user.password
    );
    if (!isPasswordValid) {
      return handleError(
        res,
        CONSTANT.AUTH.OLD_PASSWORD_INCORRECT,
        req.body,
        {},
        _statuscode.BAD_REQUEST,
        "Change Password"
      );
    }

    user.password = await hashPassword(newPassword);
    await user.save();

    return handleSuccess(
      res,
      CONSTANT.AUTH.PASSWORD_CHANGED,
      { message: CONSTANT.AUTH.PASSWORD_CHANGED_SUCCESS, success: true },
      {},
      _statuscode.OK,
      "Change Password"
    );
  } catch (err: any) {
    console.error(err);
    return handleError(
      res,
      CONSTANT.AUTH.INTERNAL_SERVER_ERROR,
      req.body,
      {},
      _statuscode.INTERNAL_SERVER_ERROR,
      "Change Password"
    );
  }
};
