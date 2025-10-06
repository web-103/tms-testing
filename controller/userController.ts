import { Request, Response } from "express";
import { handleError, handleSuccess } from "../utils/responseHandler";
import {
  _getError,
  _statuscode,
  comparePassword,
  createJiraWebhook,
  createSearchCondition,
  createUniqueIdentifier,
  encodeSignupData,
  generatePassword,
  generateRandomToken,
  getClient,
  getFEUrl,
  getProjects,
  hashPassword,
  SortOrder,
  validateJiraCredentials,
} from "../utils/helper";
import {
  AUTH,
  CONSTANT,
  PLANTYPE,
  PROJECT,
  restrictedModulesByRole,
  rolesToCreate,
  SIGN_IN_TYPE,
  SOCKET_NAMESPACE,
  USER_FREE_PLAN_DAYS,
  USERTYPES,
} from "../utils/constant";
import { getPagination, getPaginationData } from "../utils/pagination";
import models from "../models/index";
import { PaginationParams } from "../types/plan";
import { sendEmail, sendVerificationEmail } from "../services/emailService";
import { mails, mailsSubject } from "../services/emailTemplate";
import axios from "axios";
import { Op, Sequelize } from "sequelize";
import { encrypt } from "../config/encrypt";
import { decrypt } from "../config/decrypt";
import {
  AuthUser,
  ChangePasswordRequest,
  ChangePasswordSuccessResponse,
  ConnectJiraIntegrationRequest,
  ConnectJiraIntegrationSuccessResponse,
  CreateUserRequest,
  CreateUserResponseData,
  DeleteJiraIntegrationSuccessResponse,
  DeleteUserRequest,
  DeleteUserResponse,
  GenerateQAReportQuery,
  GenerateQAReportSuccessResponse,
  GetAllTagsResponse,
  GetAllUsersSuccessResponse,
  GetUserAPIResponse,
  GetUserRequest,
  IUser,
  ListJiraProjectsRequestBody,
  ListJiraProjectsSuccessResponse,
  ListJiraTicketsSuccessResponse,
  ListUsersResponse,
  LoggedInUser,
  OrganizationListResponse,
  ResendVerificationLinkRequest,
  ResendVerificationLinkSuccessResponse,
  SendSignUpLinkRequest,
  SendSignUpLinkResponse,
  UpdateJiraIntegrationSuccessResponse,
  UpdateUser,
  UpdateUserResponse,
  UserListResponse,
  UserModel,
} from "../interfaces/users";
import { ErrorResponse } from "types/auth";
import { sign } from "crypto";
import { getLatestInvoiceLink } from "../utils/stripe";

export const validateUserLimit = async (
  clientId: number,
  req: any,
  res: Response
) => {
  if (req.user.userType === USERTYPES.SUPER_ADMIN) {
    return { exceeded: false };
  }

  if (req.user.userType === USERTYPES.ADMIN) {
    clientId = await getClient(req);
  }

  const loggedInUser = await models.Users.findByPk(clientId, {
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

  if (!loggedInUser?.userPlans?.length) {
    return { exceeded: false };
  }

  const userPlan = loggedInUser.userPlans[0];

  const accessModules = userPlan.accessModules ?? {};
  const userLimit = accessModules?.User ?? 0;

  const checkUserCount = await models.Users.findAndCountAll({
    where: {
      organizationId: loggedInUser.organizationId,
      deletedAt: null,
    },
  });

  const currentCount = checkUserCount.count - 1;

  if (currentCount >= userLimit && userLimit !== "unlimited") {
    handleError(
      res,
      `According to your current plan, you can add a maximum of ${userLimit} users. Please upgrade your plan to add more users.`,
      req.body,
      {},
      _statuscode.BAD_REQUEST,
      "Create User"
    );
    return { exceeded: true };
  }

  return { exceeded: false };
};

/**
 * Create a new user with:
 * - Auto-generated password (returned in response)
 * - Hashed password stored in DB
 * - role: 'user'
 */
export const createUser = async (
  req: Request<{}, {}, CreateUserRequest>,
  res: Response<CreateUserResponseData | ErrorResponse>
) => {
  try {
    let {
      firstName,
      password,
      lastName,
      email,
      userType,
      phoneNumber,
      companyName,
      industry,
      planId,
      roleId,
    } = req.body;

    const feUrl = getFEUrl(req);

    const clientId = req.user.id;

    const { exceeded } = await validateUserLimit(+clientId, req, res);
    if (exceeded) return;

    const existingUser = await models.Users.findOne({
      where: {
        email: email,
        deletedAt: null,
      },
    });

    if (existingUser) {
      return handleError(
        res,
        CONSTANT.USER.USER_ALREADY_EXISTS,
        req.body,
        {},
        _statuscode.BAD_REQUEST,
        "Create User Admin"
      );
    }
    const hashedPassword = await hashPassword(password);

    const confirmEmailToken = generateRandomToken();
    const verificationTokenExpiryHours = parseInt(
      process.env.SIGNUP_VERFICATION_TOKEN_VERIFICATION_EXPIRY || "24",
      10
    );

    const tokenExpiry = new Date();

    tokenExpiry.setHours(tokenExpiry.getHours() + verificationTokenExpiryHours);

    if (existingUser && !existingUser.userType) {
      return handleError(
        res,
        CONSTANT.USER.USER_TYPE_FOUND,
        req.body,
        {},
        _statuscode.BAD_REQUEST,
        "Create User Admin"
      );
    }

    let isPlanExist;

    if (userType === USERTYPES.CLIENT_ADMIN) {
      const existingRole = await models.Roles.findOne({
        where: {
          slug: USERTYPES.CLIENT_ADMIN,
          deletedAt: null,
          createdBy: null,
        },
      });

      roleId = existingRole.id;

      isPlanExist = await models.Plan.findOne({
        where: { deletedAt: null, id: planId },
      });
    }

    const newUser = await models.Users.create({
      firstName,
      lastName,
      email,
      phoneNumber,
      password: hashedPassword,
      roleId: roleId,
      userType: userType,
      clientId,
      verificationToken: confirmEmailToken,
      verificationTokenExpiry: tokenExpiry,
      companyName: companyName ?? CONSTANT.USER.USER_DEFAULT_COMPANY_NAME,
      industry,
      signInType: SIGN_IN_TYPE.MANUAL,
      // planType,
    });

    if (newUser.userType === USERTYPES.CLIENT_ADMIN) {
      await models.UserPlans.create({
        userId: +newUser.id,
        planId: +isPlanExist.id,
        isActive: true,
        numberOfDays: USER_FREE_PLAN_DAYS,
        numberOfQa: +isPlanExist.numberOfQa,
        planName: isPlanExist.name,
        planFeatures: isPlanExist.features,
        accessModules: isPlanExist.accessModules,
        planPrice: isPlanExist.price,
        planStatus: "Trial",
      });
    }

    if (userType === USERTYPES.CLIENT_ADMIN) {
      newUser.organizationId = `ORGID-${newUser.id}`;
    } else {
      newUser.organizationId = req.user.organizationId;
    }

    await newUser.save();

    const confirmationLink = `${feUrl}/set-password/${confirmEmailToken}`;

    sendEmail(
      mails.SET_PASSWORD,
      {
        firstname: firstName,
        verify_link: confirmationLink,
        email,
        tempPassword: password,
      },
      mailsSubject.VERIFY_MAIL
    );

    if (newUser.userType === USERTYPES.CLIENT_ADMIN) {
      for (const role of rolesToCreate) {
        const createRole = await models.Roles.create({
          name: role.name,
          description: role.description,
          slug: role.name.replace(/\s+/g, "_").toLowerCase(),
          displayRegister: false,
          displayLogin: false,
          createdBy: newUser.id,
        });
        await assignPermissionsToSingleRole(createRole.id, createRole.slug);
      }
    }

    const userResponse = {
      id: newUser.id,
      firstName: newUser.firstName,
      lastName: newUser.lastName,
      email: newUser.email,
      phoneNumber: newUser.phone_number,
    };
    const clientIdentify = await createUniqueIdentifier(userType, newUser.id);
    newUser.uniqueIdentifier = clientIdentify;
    newUser.save();

    return handleSuccess(
      res,
      CONSTANT.USER.USER_CREATION_SUCCESS,
      userResponse,
      {},
      _statuscode.CREATED,
      "Create User admin"
    );
  } catch (err: unknown) {
    console.error("Error Create User:", err);
    return handleError(
      res,
      AUTH.INTERNAL_SERVER_ERROR,
      req.body,
      {},
      _statuscode.INTERNAL_SERVER_ERROR,
      "Create User Admin"
    );
  }
};

/**
 * Update an existing user
 * @param req Request object with user ID in params and update data in body
 * @param res Response object
 */
export const updateUser = async (
  req: Request,
  res: Response<UpdateUserResponse | ErrorResponse>
) => {
  const { id } = req.params;
  let userToUpdate;

  try {
    const payload = req.body;
    const loggedInUser = await findLoggedInUser(+req.user.id);
    userToUpdate = await findAndAuthorizeTargetUser(id);

    await handleEmailChangeIfNeeded(
      payload,
      userToUpdate,
      loggedInUser,
      req.app.locals.io,
      req
    );
    await handleClientInfoSetting(payload.canEditClientInfo, req.user, res);
    await handlePlanUpdate(payload.planId, id, res);

    applySimpleUpdates(payload, userToUpdate);
    ensureUniqueIdentifier(userToUpdate);

    await userToUpdate.save();

    return handleSuccess(
      res,
      CONSTANT.USER.USERS_UPDATE_SUCCESS,
      buildResponse(userToUpdate, payload.canEditClientInfo),
      {},
      _statuscode.SUCCESS,
      "Update User"
    );
  } catch (err: any) {
    console.error("Error updating user:", err);
    // If we already sent an error response inside a helper, do nothing:
    if (res.headersSent) return;
    return handleError(
      res,
      CONSTANT.INTERNAL_SERVER_ERROR,
      req.body,
      {},
      _statuscode.INTERNAL_SERVER_ERROR,
      "UserModule"
    );
  }
};

// —————————————————————— Helpers ——————————————————————

async function findLoggedInUser(loggedInUserId: number) {
  return models.Users.findOne({ where: { id: loggedInUserId } });
}

async function findAndAuthorizeTargetUser(targetId: string) {
  // base condition
  let whereCond: any = { id: targetId, deletedAt: null };

  whereCond.id = targetId;

  const user = await models.Users.findOne({ where: whereCond });
  if (!user) throw new Error("USER_NOT_FOUND");

  return user;
}

async function handleEmailChangeIfNeeded(
  payload: UpdateUser,
  user: IUser,
  loggedInUser: IUser,
  ioRoot,
  req: any
) {
  const {  email: newEmail } = payload;
  const oldEmail = user.email ;
  if (!oldEmail || !newEmail || oldEmail === newEmail) return;

  // 1. notify old address
  sendEmail(
    "USER_EMAIL_CHANGED",
    { firstname: user.firstName, oldEmail, new_email: newEmail },
    "Email Changed"
  );

  // 2. check duplicate
  const exists = await models.Users.findOne({
    where: { email: newEmail, deletedAt: null },
  });
  if (exists) throw new Error("EMAIL_ALREADY_EXISTS");

  user.email = newEmail;
  // 3. set up verification
  const { confirmEmailToken, verificationTokenExpiryHours } =
    await sendVerificationEmail(user, req);
  user.isVerified = false;
  user.verificationToken = confirmEmailToken;
  user.verificationTokenExpiry = verificationTokenExpiryHours;

  // 4. notify via websocket
  if (payload.email && user.socketId) {
    const ns = ioRoot.of(SOCKET_NAMESPACE);
    ns.to(user.socketId).emit("unauthorised", {
      data: {
        eventType: "email_changed",
        email: payload.email,
        oldEmail,
        changedBy: `${loggedInUser.firstName} ${loggedInUser.lastName}`,
      },
      logout: true,
    });
  }

  // 5. audit trail
  await models.AuditTrail.create({
    actionType: "changeEmail",
    actionMadeBy: loggedInUser.id,
    actionTakenFor: user.id,
    oldEmail,
    newEmail,
    actionReason: "User email update",
  });
}

async function handleClientInfoSetting(
  canEdit: boolean,
  currentUser: any,
  res: Response
) {
  if (canEdit == null || !currentUser.isAdmin) return;
  const [record, created] = await models.Settings.findOrCreate({
    where: { userId: currentUser.id },
    defaults: { userId: currentUser.id, canEditClientInfo: canEdit },
  });
  if (!created) {
    record.canEditClientInfo = canEdit;
    await record.save();
  }
}

async function handlePlanUpdate(planId: number, userId: string, res: Response) {
  if (!planId) return;
  // soft-delete old plan
  await models.UserPlans.update(
    { deletedAt: new Date() },
    { where: { userId, deletedAt: null } }
  );
  const plan = await models.Plan.findOne({
    where: { id: planId, deletedAt: null },
  });
  if (!plan) throw new Error("PLAN_NOT_FOUND");
  await models.UserPlans.create({
    userId: +userId,
    planId: plan.id,
    isActive: true,
    numberOfDays: plan.numberOfDays,
    numberOfQa: plan.numberOfQa,
    planName: plan.name,
    planFeatures: plan.features,
    accessModules: plan.accessModules,
    planPrice: plan.price,
  });
}

function applySimpleUpdates(payload: any, user: any) {
  const fields = [
    "firstName",
    "lastName",
    "userType",
    "phoneNumber",
    "companyName",
    "industry",
    "planType",
    "roleId",
  ];
  for (const key of fields) {
    if (payload[key] !== undefined) user[key] = payload[key];
  }
  if (typeof payload.isActive === "boolean") user.isActive = payload.isActive;
}

function ensureUniqueIdentifier(user: any) {
  if (user.uniqueIdentifier != null) return;
  user.uniqueIdentifier = createUniqueIdentifier(user.userType, user.id);
}

function buildResponse(user: any, canEditClientInfo: boolean) {
  return {
    id: user.id,
    firstName: user.firstName,
    lastName: user.lastName,
    email: user.email,
    isVerified: user.isVerified,
    isActive: user.isActive,
    userType: user.userType,
    phoneNumber: user.phoneNumber,
    companyName: user.companyName,
    industry: user.industry,
    planType: user.planType,
    canEditClientInfo,
  };
}

/**
 * Soft delete a user (set deleted_at timestamp)
 * @param req Request object with user ID in params
 * @param res Response object
 */
export const deleteUser = async (
  req: Request<{ id: string }, {}, DeleteUserRequest>,
  res: Response<DeleteUserResponse | ErrorResponse>
) => {
  try {
    const { id } = req.params;
    const ioRoot = req.app.locals.io;
    const ioNs = ioRoot.of(SOCKET_NAMESPACE);

    const loggedInUser = await models.Users.findOne({
      where: {
        id: +req.user.id,
      },
    });

    let whereCondition: any = {
      id,
      deletedAt: null,
    };

    if (loggedInUser.userType === USERTYPES.SUPER_ADMIN) {
    } else if (loggedInUser.userType === USERTYPES.CLIENT_ADMIN) {
      const adminUsers = await models.Users.findAll({
        where: {
          clientId: req.user.id,
          deletedAt: null,
          userType: USERTYPES.ADMIN,
        },
        attributes: ["id"],
      });

      const adminUserIds = adminUsers.map((user) => user.id);

      whereCondition.clientId = {
        [Op.in]: [req.user.id, ...adminUserIds],
      };
    } else if (loggedInUser.userType === USERTYPES.ADMIN) {
      whereCondition.clientId = {
        [Op.in]: [loggedInUser.clientId, req.user.id],
      };
    }

    const user = await models.Users.findOne({ where: whereCondition });

    if (!user) {
      return handleError(
        res,
        CONSTANT.USER.USER_NOT_FOUND_OR_ALREADY_DELETED,
        {},
        {},
        _statuscode.NOT_FOUND,
        "Delete User"
      );
    }

    if (user.userType === USERTYPES.CLIENT_ADMIN) {
      const usersToDelete = await models.Users.findAll({
        where: {
          clientId: id,
          deletedAt: null,
        },
      });

      await models.Users.update(
        { deletedAt: new Date() },
        {
          where: {
            clientId: id,
            deletedAt: null,
          },
        }
      );

      await models.Projects.update(
        { deletedAt: new Date() },
        {
          where: {
            createdBy: +id,
            deletedAt: null,
          },
        }
      );

      usersToDelete.forEach((user) => {
        if (user.socketId) {
          ioNs.to(user.socketId).emit("unauthorised", {
            logout: true,
            data: {
              eventType: "user_deleted",
              deletedBy: `${loggedInUser.firstName} ${loggedInUser.lastName}`,
            },
          });
        }
      });
    }

    await models.Users.update(
      {
        deletedAt: new Date(),
      },
      {
        where: {
          id,
        },
      }
    );

    ioNs.to(user.socketId).emit("unauthorised", {
      logout: true,
      data: {
        eventType: "user_deleted",
        deletedBy: `${loggedInUser.firstName} ${loggedInUser.lastName}`,
      },
    });

    handleSuccess(
      res,
      CONSTANT.USER.USER_DELETED_SUCCESSFULLY,
      {},
      {},
      _statuscode.SUCCESS,
      "User Delete"
    );
  } catch (error) {
    console.error("Error deleting user:", error);
    return handleError(
      res,
      _getError(error),
      req.body,
      {},
      _statuscode.SERVER_ERROR,
      "user delete module"
    );
  }
};

/**
 * Get a single user by ID
 * @param req Request object with user ID in params
 * @param res Response object
 */
export const getUser = async (
  req: Request<{ id: string }, {}, GetUserRequest>,
  res: Response<GetUserAPIResponse | ErrorResponse>
) => {
  try {
    const { id } = req.params;

    let whereCondition: any = { deletedAt: null };

    const isSuperAdmin = req.user.userType === USERTYPES.SUPER_ADMIN;

    if (req.user.userType === USERTYPES.SUPER_ADMIN) {
      whereCondition = {
        deletedAt: null,
      };
    }

    if (req.user.userType === USERTYPES.CLIENT_ADMIN) {
      const adminUsers = await models.Users.findAll({
        where: {
          clientId: req.user.id,
          deletedAt: null,
          userType: USERTYPES.ADMIN,
        },
        attributes: ["id"],
      });

      const adminUserIds = adminUsers.map((user) => user.id);
      whereCondition = {
        [Op.or]: [
          { id: req.user.id },
          { clientId: req.user.id },
          { clientId: { [Op.in]: adminUserIds } },
        ],
      };
    }

    const user = await models.Users.findOne({
      where: {
        id: id,
        ...whereCondition,
      },
      include: [
        {
          model: models.Settings,
          as: "settings",
          attributes: ["canEditClientInfo"],
          required: false,
        },
        {
          model: models.UserPlans,
          as: "userPlans",
          required: false,
          where: {
            deletedAt: null,
            planStatus: {
              [Op.in]: ["active", "Trial"],
            },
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
        {
          model: models.Subscription,
          as: "userSubscription",
          required: false,
          where: {
            deletedAt: null,
            status: "active",
          },
          separate: true,
          limit: 1,
          order: [["id", "DESC"]],
        },
      ],
    });

    if (!user) {
      return handleError(
        res,
        CONSTANT.USER.USER_NOT_FOUND,
        req.body,
        {},
        _statuscode.BAD_REQUEST,
        "Get user Details"
      );
    }

    let clientDetails = null;

    if (isSuperAdmin) {
      clientDetails = await models.Users.findOne({
        where: {
          id: user.clientId,
          deletedAt: null,
        },
      });
    }

    if (!isSuperAdmin) {
      clientDetails = await models.Users.findOne({
        where: {
          id: req.user.id,
          deletedAt: null,
        },
      });
    }

    let userResponse: any = {
      id: user.id,
      firstName: user.firstName,
      lastName: user.lastName,
      email: user.email,
      isVerified: user.isVerified,
      isActive: user.isActive,
      roleId: user.roleId,
      clientId: user.clientId ?? null,
      organizationId: user.organizationId,
      phoneNumber: user.phoneNumber,
      clientIdentifier: clientDetails?.uniqueIdentifier ?? null,
      clientFirstName: clientDetails?.firstName ?? null,
      clientLastName: clientDetails?.lastName ?? null,
      qaIdentifier: user.uniqueIdentifier,
      qaFirstName: user.firstName,
      qaLastName: user.firstName,
      companyName: user.companyName,
      industry: user.industry,
      planType: user.planType,
      canEditClientInfo: false,
      userType: user.userType,
      userSubscription: user.userSubscription?.[0] || null,
    };

    if (user.settings) {
      userResponse.canEditClientInfo = user.settings.canEditClientInfo;
    } else {
      userResponse.canEditClientInfo = false;
    }

    if (req.user.userType === USERTYPES.CLIENT_ADMIN) {
    }

    if (user.userPlans) {
      userResponse.userPlans = user.userPlans;
    }

    return handleSuccess(
      res,
      CONSTANT.USER.USERS_FETCHED_SUCCESSFULLY,
      userResponse,
      {},
      _statuscode.SUCCESS,
      "Get User module"
    );
  } catch (err: unknown) {
    console.error("Error Get User By Id:", err);

    return handleError(
      res,
      AUTH.INTERNAL_SERVER_ERROR,
      req.body,
      {},
      _statuscode.SERVER_ERROR,
      "AuthModule"
    );
  }
};

export const changePassword = async (
  req: Request<{}, {}, ChangePasswordRequest>,
  res: Response<ChangePasswordSuccessResponse | ErrorResponse>
) => {
  try {
    const body = req.body;

    const user = await models.Users.findOne({
      where: {
        id: req.user.id,
        deletedAt: null,
      },
    });

    if (!user) {
      return handleError(
        res,
        CONSTANT.USER.USER_NOT_FOUND,
        body,
        {},
        _statuscode.BAD_REQUEST,
        ""
      );
    }
    const passwordValidation = await comparePassword(
      body.currentPassword,
      user.password
    );

    if (!passwordValidation) {
      return handleError(
        res,
        CONSTANT.AUTH.CURRENT_PASSWORD_INCORRECT,
        body,
        {},
        _statuscode.BAD_REQUEST,
        "Change Password",
        {
          currentError: true,
        }
      );
    }

    if (body.currentPassword === body.newPassword) {
      return handleError(
        res,
        CONSTANT.AUTH.CURRENT_PASSWROD_NOT_SAME_AS_NEW,
        body,
        {},
        _statuscode.BAD_REQUEST,
        "Change Password",
        {
          newPasswordError: true,
        }
      );
    }

    await models.Users.update(
      {
        password: await hashPassword(body.newPassword),
      },
      {
        where: {
          id: req.user.id,
        },
      }
    );

    handleSuccess(
      res,
      CONSTANT.AUTH.PASSWORD_CHANGED_SUCCESS,
      {},
      {},
      _statuscode.SUCCESS,
      "Change Password"
    );
  } catch (err: unknown) {
    console.error("Error Change User Password:", err);

    return handleError(
      res,
      AUTH.INTERNAL_SERVER_ERROR,
      req.body,
      {},
      _statuscode.SERVER_ERROR,
      "Change Password"
    );
  }
};

/**
 * Get all users with pagination
 * @param req Request object with optional query params (page, limit)
 * @param res Response object
 */
export const getAllUsers = async (
  req: Request<{}, {}, {}, PaginationParams>,
  res: Response<GetAllUsersSuccessResponse | ErrorResponse>
) => {
  try {
    const {
      page,
      size,
      search,
      sortby,
      sortorder,
      userType,
      projectId,
      clientId,
      defect,
    } = req.query;

    const { limit, offset } = getPagination(+page, +size);
    const whereCondition = {
      deletedAt: null,
    };

    const loggedInuser = await models.Users.findByPk(+req.user.id, {
      attributes: ["id", "clientId"],
    });

    // Handle filters in one place
    await handleFilters(req, whereCondition, {
      userType,
      search,
      clientId,
      loggedInuser,
    });

    // Handle projectId filter if provided
    if (projectId) {
      const shouldReturn = await handleProjectFilter(
        projectId,
        whereCondition,
        res,
        page,
        limit
      );
      if (shouldReturn) return shouldReturn;
    }

    // Sort handling
    const sortField = typeof sortby === "string" ? sortby : "createdAt";
    const sortDir =
      sortorder === SortOrder.ASC || sortorder === SortOrder.DESC
        ? sortorder
        : SortOrder.DESC;

    let orderby: any = [["createdAt", SortOrder.DESC]];
    if (sortField && sortDir) {
      const sortFields: Record<string, any> = {
        organizationId: Sequelize.literal(
          `CAST(SUBSTRING("UserModel"."organization_id" FROM '\\d+$') AS INTEGER)`
        ),
      };
      orderby = [[sortFields[sortField] || sortField, sortDir]];
    }

    const users = await models.Users.findAndCountAll({
      where: whereCondition,
      attributes: [
        "id",
        "firstName",
        "lastName",
        "email",
        "isVerified",
        "organizationId",
        "userType",
        "isActive",
        "createdAt",
        "clientId",
      ],
      include: [
        {
          model: models.Settings,
          as: "settings",
          attributes: ["canEditClientInfo"],
          required: false,
        },
      ],
      limit,
      offset,
      order: orderby,
      distinct: true,
    });

    const enrichedUsers = await enrichUsers(users.rows);

    if (defect === "true" && projectId) {
      const project = await models.Projects.findOne({
        where: { id: projectId, deletedAt: null },
      });

      const user = await models.Users.findOne({
        where: { id: +project.createdBy, deletedAt: null },
        attributes: [
          "id",
          "firstName",
          "lastName",
          "email",
          "isVerified",
          "organizationId",
          "userType",
          "isActive",
          "createdAt",
          "clientId",
        ],
      });

      // enrichedUsers.push(user);

      const adminUsers = await models.Users.findAndCountAll({
        where: {
          organizationId: user.organizationId,
          deletedAt: null,
          isVerified: true,
          isActive: true,
          [Op.or]: [
            { userType: USERTYPES.ADMIN },
            { userType: USERTYPES.CLIENT_ADMIN },
          ],
        },
        attributes: [
          "id",
          "firstName",
          "lastName",
          "email",
          "isVerified",
          "organizationId",
          "userType",
          "isActive",
          "createdAt",
          "clientId",
        ],
      });

      enrichedUsers.push(...adminUsers.rows);
    }

    return handleSuccess(
      res,
      CONSTANT.USER.USERS_FETCHED_SUCCESSFULLY,
      getPaginationData(
        { count: users.count, rows: enrichedUsers },
        +page,
        limit
      ),
      {},
      _statuscode.SUCCESS,
      "User listing"
    );
  } catch (err: any) {
    console.error("Error Listing User Details", err);
    return handleError(
      res,
      `${CONSTANT.INTERNAL_SERVER_ERROR} - ${CONSTANT.USER.USER_FETCH_FAILED}`,
      req.body,
      {},
      _statuscode.ERROR,
      "Get User List"
    );
  }
};

export const listUsers = async (
  req: Request<{}, {}, {}, { search?: string; userType: string }>,
  res: Response<ListUsersResponse | ErrorResponse>
) => {
  try {
    const { search, userType } = req.query;

    let whereCondition: {
      deletedAt: null;
      userType: string;
      clientId?: string | number | { [Op.or]: (string | number)[] };
      isVerified?: boolean;
      isActive?: boolean;
    } = {
      deletedAt: null,
      userType: userType,
      isVerified: true,
      isActive: true,
    };

    if (
      req.user.userType === USERTYPES.CLIENT_ADMIN ||
      req.user.userType === USERTYPES.SUPER_ADMIN
    ) {
      whereCondition.clientId = req.user.id;
    } else if (req.user.userType === USERTYPES.ADMIN) {
      const loggedInUser = await models.Users.findByPk(req.user.id, {});
      whereCondition.clientId = {
        [Op.or]: [loggedInUser.clientId, req.user.id],
      };
    }

    if (typeof search === "string" && search.trim() !== "") {
      const searchValue = createSearchCondition(
        search.trim(),
        ["first_name", "last_name", "email"],
        false,
        "isUser"
      );
      whereCondition = {
        ...whereCondition,
        ...searchValue,
      };
    }

    const users = await models.Users.findAll({
      where: whereCondition,
      attributes: {
        exclude: ["updatedAt", "deletedAt", "password"],
      },
      include: [
        {
          model: models.Settings,
          as: "settings",
          attributes: ["canEditClientInfo"],
          required: false,
        },
      ],
    });

    handleSuccess(
      res,
      CONSTANT.USER.USERS_FETCHED_SUCCESSFULLY,
      users,
      {},
      _statuscode.SUCCESS,
      "User listing"
    );
  } catch (err: any) {
    console.error("Error Listing All Users", err);
    return handleError(
      res,
      `${CONSTANT.INTERNAL_SERVER_ERROR} - Failed to fetch all users`,
      req.body,
      {},
      _statuscode.ERROR,
      "Get All User List"
    );
  }
};

export const userList = async (
  req: Request<{}, {}, {}, { search?: string; userType: string }>,
  res: Response<UserListResponse | ErrorResponse>
) => {
  try {
    const whereCondition: { [key: string]: any } = {
      deletedAt: null,
    };

    if (req.user.userType === USERTYPES.CLIENT_ADMIN) {
      whereCondition.clientId = req.user.id;
    }

    if (req.user.userType === USERTYPES.SUPER_ADMIN) {
      whereCondition.userType = USERTYPES.CLIENT_ADMIN;
    }

    const users = await models.Users.findAll({
      where: whereCondition,
      attributes: ["id", "firstName", "lastName"],
    });

    handleSuccess(
      res,
      CONSTANT.USER.USERS_FETCHED_SUCCESSFULLY,
      users,
      {},
      _statuscode.SUCCESS,
      "User Dropdown"
    );
  } catch (error) {
    console.error("Error Listing All Users", error);
    return handleError(
      res,
      `${CONSTANT.INTERNAL_SERVER_ERROR} - Failed to fetch user list`,
      req.body,
      {},
      _statuscode.ERROR,
      "User Dropdown"
    );
  }
};

export const organizationList = async (
  req: Request<{}, {}, {}, { search?: string; userType: string }>,
  res: Response<OrganizationListResponse | ErrorResponse>
) => {
  try {
    const whereCondition: { [key: string]: any } = {
      deletedAt: null,
      organization_id: { [Op.not]: null },
    };

    const users = await models.Users.findAll({
      where: whereCondition,
      attributes: [
        "organization_id",
        [Sequelize.fn("COUNT", Sequelize.col("id")), "userCount"],
      ],
      group: ["organization_id"], // Include all non-aggregated fields here
    });

    handleSuccess(
      res,
      CONSTANT.USER.USERS_FETCHED_SUCCESSFULLY,
      users,
      {},
      _statuscode.SUCCESS,
      "User Dropdown"
    );
  } catch (error) {
    console.error("Error Listing All Users", error);
    return handleError(
      res,
      `${CONSTANT.INTERNAL_SERVER_ERROR} - Failed to fetch user list`,
      req.body,
      {},
      _statuscode.ERROR,
      "User Dropdown"
    );
  }
};

export const generateQAReport = async (
  req: Request<{}, {}, {}, GenerateQAReportQuery>,
  res: Response<GenerateQAReportSuccessResponse | ErrorResponse>
) => {
  try {
    let baseCondition: { [key: string]: any } = {};
    const { projectId, clientId } = req.query;

    if (projectId) {
      baseCondition.projectId = projectId;
    }

    if (req.user.userType === USERTYPES.SUPER_ADMIN) {
      baseCondition = {
        deletedAt: null,
        userType: USERTYPES.QA,
      };
    } else {
      baseCondition = {
        clientId: req.user.id,
        deletedAt: null,
      };
    }

    if (projectId) {
      const project = await models.Projects.findOne({
        where: { id: projectId, deletedAt: null },
        attributes: ["assignUser"],
      });

      if (!project) {
        return handleError(
          res,
          PROJECT.PROJECT_NOT_FOUND,
          {},
          {},
          _statuscode.NOT_FOUND,
          "Filter by projectId"
        );
      }

      const assignedUserIds: number[] = project.get("assignUser") as number[];
      baseCondition.id = assignedUserIds;
    }
    if (clientId) {
      baseCondition.clientId = clientId;
    }

    const findQa = await models.Users.findAll({
      where: baseCondition,
      attributes: [
        "id",
        "firstName",
        "lastName",
        "email",
        "isActive",
        "createdAt",
        "userType",
        "organizationId",
      ],
      raw: true,
    });

    const enrichedQaData = await Promise.all(
      findQa.map(async (qa) => {
        const projects = await models.Projects.findAll({
          where: {
            deletedAt: null,
            assignUser: { [Op.contains]: [qa.id] },
            ...(req.user.userType !== USERTYPES.SUPER_ADMIN && {
              createdBy: req.user.id,
            }),
          },
          attributes: ["id"],
          raw: true,
        });

        const projectIds = projects.map((proj) => proj.id);

        const testCases = await models.TestCase.findAll({
          where: {
            deletedAt: null,
            projectId: { [Op.in]: projectIds },
            testCaseType: { [Op.in]: ["MANUAL", "AI"] },
          },
          attributes: ["testCaseType"],
          raw: true,
        });

        const testCaseManualCount = testCases.filter(
          (tc) => tc.testCaseType === "MANUAL"
        ).length;
        const testCaseAICount = testCases.filter(
          (tc) => tc.testCaseType === "AI"
        ).length;

        const collections = await models.Collections.findAll({
          where: {
            deletedAt: null,
            projectId: { [Op.in]: projectIds },
          },
          attributes: ["id"],
          raw: true,
        });
        const collectionIds = collections.map((col) => col.id);

        const apirunCount = await models.ApiRequest.count({
          where: {
            deletedAt: null,
            isSave: true,
            collectionId: { [Op.in]: collectionIds },
          },
        });

        return {
          ...qa,
          projectCount: projectIds.length,
          testCaseManualCount,
          testCaseAICount,
          apirunCount,
        };
      })
    );

    return handleSuccess(
      res,
      CONSTANT.USER.USER_CREATION_SUCCESS,
      { findQa: enrichedQaData },
      {},
      _statuscode.CREATED,
      "Create Qa Report"
    );
  } catch (error) {
    console.log("error", error);
    return handleError(
      res,
      AUTH.INTERNAL_SERVER_ERROR,
      req.body,
      {},
      _statuscode.INTERNAL_SERVER_ERROR,
      "Create Qa Report"
    );
  }
};

export const getAllTags = async (
  req: Request<{}, {}, {}, PaginationParams>,
  res: Response<GetAllTagsResponse | ErrorResponse>
) => {
  try {
    const { page, size, search, sortby, sortorder, from } = req.query;
    const { limit, offset } = getPagination(+page, +size);

    let whereCondition: {
      createdBy?: any;
      deletedAt: null;
      clientId?: string;
      isActive?: boolean;
    } = { deletedAt: null };

    if (from) {
      const projectData = await models.Projects.findOne({
        where: {
          id: from,
        },
      });
      if (projectData) {
        const userData = await models.Users.findOne({
          where: {
            id: projectData.createdBy,
          },
        });
        let userId = projectData.createdBy;
        if (userData.userType == USERTYPES.QA) {
          userId = userData.clientId;
        }
        whereCondition.createdBy = userId;
      }
      whereCondition.isActive = true;
    }

    if (typeof search === "string" && search.trim() !== "") {
      const searchValue = createSearchCondition(search.trim(), ["value"]);
      whereCondition = {
        ...whereCondition,
        ...searchValue,
      };
    }

    const sortByString: string | null =
      typeof sortby === "string" ? sortby : null;
    const sortOrderString: SortOrder | null =
      typeof sortorder === "string" &&
      (sortorder === SortOrder.ASC || sortorder === SortOrder.DESC)
        ? (sortorder as SortOrder)
        : null;

    let orderby: any = [["createdAt", SortOrder.DESC]];

    if (sortByString && sortOrderString) {
      orderby = [[sortByString, sortOrderString]];
    }

    const users = await models.Tags.findAndCountAll({
      where: whereCondition,
      attributes: ["id", "slug", "value"],
      limit,
      offset,
      order: orderby,
      distinct: true,
    });

    handleSuccess(
      res,
      CONSTANT.TAGS.TAG_FETCH_SUCCESS,
      getPaginationData({ ...users }, +page, limit),
      {},
      _statuscode.SUCCESS,
      "Tags listing"
    );
  } catch (err: any) {
    console.error("Error Listing Tags Details", err);
    return handleError(
      res,
      `${CONSTANT.INTERNAL_SERVER_ERROR} - ${CONSTANT.MODULE.MODULE_FETCH_SUCCESS}`,
      req.body,
      {},
      _statuscode.ERROR,
      "Get User List"
    );
  }
};

export const sendSignUpLink = async (
  req: Request<{}, {}, SendSignUpLinkRequest>,
  res: Response<SendSignUpLinkResponse | ErrorResponse>
) => {
  try {
    let { email, planType, userType, roleId, planId } = req.body;
    const feUrl = getFEUrl(req);

    const { exceeded } = await validateUserLimit(+req.user.id, req, res);
    if (exceeded) return;

    const existingUser = await models.Users.findOne({
      where: { email, deletedAt: null },
    });

    if (existingUser) {
      return handleError(
        res,
        CONSTANT.USER.USER_ALREADY_EXISTS,
        req.body,
        {},
        _statuscode.BAD_REQUEST,
        "Send SignUp Link"
      );
    }
    const verificationTokenExpiryHours = parseInt(
      process.env.SIGNUP_VERFICATION_TOKEN_VERIFICATION_EXPIRY || "24",
      10
    );

    const tokenExpiry = new Date();
    tokenExpiry.setHours(tokenExpiry.getHours() + verificationTokenExpiryHours);

    const finalUserType = userType ?? USERTYPES.CLIENT_ADMIN;

    const encodedToken = roleId
      ? encodeSignupData(email, planType, finalUserType, roleId)
      : encodeSignupData(email, planType, finalUserType);
    const signupLink = `${feUrl}/invite/${encodeURIComponent(encodedToken)}`;

    let isPlanExist;

    if (finalUserType === USERTYPES.CLIENT_ADMIN) {
      const existingRole = await models.Roles.findOne({
        where: {
          slug: USERTYPES.CLIENT_ADMIN,
          deletedAt: null,
          createdBy: null,
        },
      });

      roleId = existingRole.id;

      isPlanExist = await models.Plan.findOne({
        where: { deletedAt: null, id: planId },
      });
    }

    const result = await models.Users.create({
      firstName: CONSTANT.USER.USER_DEFAULT_NAME,
      lastName: CONSTANT.USER.USER_DEFAULT_NAME,
      email: email,
      password: "",
      companyName: CONSTANT.USER.USER_DEFAULT_COMPANY_NAME,
      userType: finalUserType,
      roleId: roleId,
      verificationToken: encodedToken,
      verificationTokenExpiryHours: tokenExpiry,
      clientId: req.user.id,
      signInType: SIGN_IN_TYPE.BY_INVITE,
    });

    if (result.userType === USERTYPES.CLIENT_ADMIN) {
      await models.UserPlans.create({
        userId: +result.id,
        planId: +isPlanExist.id,
        isActive: true,
        numberOfDays: USER_FREE_PLAN_DAYS,
        numberOfQa: +isPlanExist.numberOfQa,
        planName: isPlanExist.name,
        planFeatures: isPlanExist.features,
        accessModules: isPlanExist.accessModules,
        planPrice: isPlanExist.price,
        planStatus: "Trial",
      });
    }

    if (result.userType === USERTYPES.CLIENT_ADMIN) {
      result.organizationId = `ORGID-${result.id}`;
    } else {
      result.organizationId = req.user.organizationId;
    }

    await result.save();

    if ((!userType || !roleId) && result.userType === USERTYPES.CLIENT_ADMIN) {
      for (const role of rolesToCreate) {
        const createRole = await models.Roles.create({
          name: role.name,
          description: role.description,
          slug: role.name.replace(/\s+/g, "_").toLowerCase(),
          displayRegister: false,
          displayLogin: false,
          createdBy: result.id,
        });
        await assignPermissionsToSingleRole(createRole.id, createRole.slug);
      }
    }

    const clientIdentify = await createUniqueIdentifier(
      finalUserType,
      result.id
    );
    result.uniqueIdentifier = clientIdentify;
    await result.save();

    // Send email with the link
    await sendEmail(
      mails.USER_INVITE,
      {
        firstname: "Test",
        verify_link: signupLink,
        email,
      },
      mailsSubject.USER_INVITE
    );
    return handleSuccess(
      res,
      CONSTANT.AUTH.SIGNUP_LINK_SENT_SUCCESS,
      { email },
      {},
      _statuscode.OK,
      "Send SignUp Link"
    );
  } catch (err) {
    console.error("Error Send Signup Link:", err);
    return handleError(
      res,
      AUTH.INTERNAL_SERVER_ERROR,
      req.body,
      {},
      _statuscode.INTERNAL_SERVER_ERROR,
      "Send SignUp Link"
    );
  }
};

export const generateAdminReport = async (req: Request, res: Response) => {
  try {
    const clientAdmins = await models.Users.findAll({
      where: {
        userType: USERTYPES.CLIENT_ADMIN,
        deletedAt: null,
      },
    });

    const totalProjects = await models.Projects.count({
      where: { deletedAt: null },
    });
    const activeProjects = await models.Projects.count({
      where: { deletedAt: null, isArchive: true },
    });
    const archivedProjects = await models.Projects.count({
      where: { deletedAt: null, isArchive: false },
    });

    const totalQaUsers = await models.Users.count({
      where: {
        userType: USERTYPES.QA,
        deletedAt: null,
      },
    });

    const clientAdminUsageReports = await Promise.all(
      clientAdmins.map(async (admin) => {
        const projects = await models.Projects.findAll({
          where: { deletedAt: null, createdBy: admin.id },
          attributes: ["id", "name", "description", "isArchive"],
        });

        const projectIds = projects.map((p) => p.id);

        const qaUser = await models.Users.findAll({
          where: {
            clientId: admin.id,
            deletedAt: null,
          },
          attributes: {
            exclude: ["createdAt", "updatedAt", "deletedAt"],
          },
        });

        const qaUserCount = await models.Users.count({
          where: {
            clientId: admin.id,
            deletedAt: null,
          },
        });

        const manualTestCaseCount = await models.TestCase.count({
          where: {
            deletedAt: null,
            testCaseType: CONSTANT.TEST_CASE.TEST_CASE_TYPE_ENUM.MANUAL,
            projectId: projectIds,
          },
        });

        const aiTestCaseCount = await models.TestCase.count({
          where: {
            deletedAt: null,
            testCaseType: CONSTANT.TEST_CASE.TEST_CASE_TYPE_ENUM.AI,
            projectId: projectIds,
          },
        });

        const aiTestCasesData = await models.TestCase.findAll({
          where: {
            deletedAt: null,
            testCaseType: CONSTANT.TEST_CASE.TEST_CASE_TYPE_ENUM.AI,
            projectId: projectIds,
          },
        });

        return {
          id: admin.id,
          firstName: admin.firstName,
          lastName: admin.lastName,
          email: admin.email,
          qaUserCount,
          projectCount: projectIds.length,
          manualTestCaseCount,
          aiTestCaseCount,
          projects,
          qaUser,
          aiTestCasesData,
        };
      })
    );
    const sanitizedClientAdminUsageReports = clientAdminUsageReports.map(
      ({ projects, qaUser, aiTestCasesData, ...rest }) => rest
    );

    return handleSuccess(
      res,
      "Admin Report Generated Successfully",
      {
        clientAdminUsageReports: sanitizedClientAdminUsageReports,
        projectReports: {
          totalProjects,
          activeProjects,
          archivedProjects,
          projectsPerClientAdmin: clientAdminUsageReports.map((admin) => ({
            id: admin.id,
            firstName: admin.firstName,
            lastName: admin.lastName,
            email: admin.email,
            projectCount: admin.projectCount,
            projectDetails: admin.projects,
          })),
        },
        qaUserReports: {
          totalQaUsers,
          qaUsersPerClientAdmin: clientAdminUsageReports.map((admin) => ({
            id: admin.id,
            firstName: admin.firstName,
            lastName: admin.lastName,
            email: admin.email,
            qaDetails: admin.qaUser,
          })),
        },
        aiUsageReports: {
          aiTestCasesPerAdmin: clientAdminUsageReports.map((admin) => ({
            id: admin.id,
            firstName: admin.firstName,
            lastName: admin.lastName,
            email: admin.email,
            aiTestCaseCount: admin.aiTestCaseCount,
            aiTestcases: admin.aiTestCasesData,
          })),
        },
      },
      {},
      _statuscode.SUCCESS,
      "Generate Admin Report"
    );
  } catch (error) {
    console.error("Error generating admin report:", error);
    return handleError(
      res,
      _getError(error),
      {},
      {},
      _statuscode.SERVER_ERROR,
      "Generate Admin Report"
    );
  }
};

export const generate_test_structure = async (req: Request, res: Response) => {
  try {
    const fastApiBaseUrl = process.env.AI_BASE_URL;

    const response = await axios.post(
      `${fastApiBaseUrl}/api/test-structure/generate`,
      // input: "Hello from Node.js",
      req.body
    );

    // Send FastAPI's response back to the client
    // res.status(200).json({
    //   message: "Success",
    //   fastapi_response: response.data,
    // });
    res.status(200).json(response.data);
  } catch (err: unknown) {
    console.error("Error calling FastAPI:", err);

    res.status(500).json({
      message: "Internal Server Error",
      error: err,
    });
  }
};

export const resendVerificationLink = async (
  req: Request<{}, {}, ResendVerificationLinkRequest>,
  res: Response<ResendVerificationLinkSuccessResponse | ErrorResponse>
) => {
  try {
    const feUrl = getFEUrl(req);
    const { email } = req.body;
    let confirmationLink;
    let confirmEmailToken = generateRandomToken();

    let verificationTokenExpiryHours = parseInt(
      process.env.SIGNUP_VERFICATION_TOKEN_VERIFICATION_EXPIRY || "24",
      10
    );

    let tokenExpiry = new Date();
    tokenExpiry.setHours(tokenExpiry.getHours() + verificationTokenExpiryHours);

    const user = await models.Users.findOne({
      where: {
        email,
        deletedAt: null,
      },
    });

    if (!user.password) {
      return handleError(
        res,
        CONSTANT.USER.USER_NOT_ACCEPTED_INVITATION,
        req.body,
        {},
        _statuscode.BAD_REQUEST,
        CONSTANT.USER.USER_NOT_ACCEPTED_INVITATION
      );
    }
    if (!user) {
      return handleError(
        res,
        CONSTANT.USER.USER_NOT_FOUND,
        req.body,
        {},
        _statuscode.BAD_REQUEST,
        "Resend Email Verification"
      );
    }

    if (user.isVerified) {
      return handleError(
        res,
        CONSTANT.USER.USER_ALREADY_VERIFIED,
        req.body,
        {},
        _statuscode.BAD_REQUEST,
        "Resend Email Verification"
      );
    }

    if (
      user.userType === USERTYPES.QA ||
      ((user.userType === USERTYPES.CLIENT_ADMIN ||
        user.userType === USERTYPES.ADMIN) &&
        user.signInType === SIGN_IN_TYPE.MANUAL)
    ) {
      confirmationLink = `${feUrl}/set-password/${confirmEmailToken}`;
      const randomPassword = generatePassword();

      sendEmail(
        mails.SET_PASSWORD,
        {
          firstname: user.firstName,
          verify_link: confirmationLink,
          email: user.email,
          tempPassword: randomPassword,
        },
        mailsSubject.VERIFY_MAIL
      );

      await models.Users.update(
        {
          password: await hashPassword(randomPassword),
        },
        {
          where: { id: user.id },
        }
      );
    } else if (user.userType === USERTYPES.CLIENT_ADMIN) {
      const userEmail = await sendVerificationEmail(user, req);
      confirmEmailToken = userEmail.confirmEmailToken;
      tokenExpiry = userEmail.verificationTokenExpiryHours;
    }

    await models.Users.update(
      {
        verificationToken: confirmEmailToken,
        verificationTokenExpiry: tokenExpiry,
      },
      {
        where: { id: user.id },
      }
    );

    return handleSuccess(
      res,
      CONSTANT.USER.EMAIL_VERIFICATION_SEND_SUCCESS,
      req.body,
      {},
      _statuscode.SUCCESS,
      "Resend Email Verification"
    );
  } catch (error) {
    console.error("Error Resend Email Verification:", error);
    return handleError(
      res,
      AUTH.INTERNAL_SERVER_ERROR,
      req.body,
      {},
      _statuscode.INTERNAL_SERVER_ERROR,
      "Resend Email Verification"
    );
  }
};

const assignPermissionsToSingleRole = async (role_id: number, slug: string) => {
  const whereClause: any = {
    deletedAt: null,
  };

  const restrictedModules = restrictedModulesByRole[slug];
  if (restrictedModules) {
    whereClause.mainModule = {
      [Op.notIn]: restrictedModules,
    };
  }

  const allPermissions = await models.Permissions.findAll({
    where: whereClause,
    attributes: ["id", "subModuleName", "mainModule"],
  });

  const allPermissionIds = allPermissions.map((permission) => permission.id);

  await models.RolePermissions.create({
    roleId: role_id,
    permissionIds: allPermissionIds,
  });
};

/**
 * Updates the socketId for a given user.
 *
 * @param {string} socketId - The Socket.IO ID to associate with the user.
 * @param {number|string} userId - The ID of the user to update.
 * @returns {Promise<void>}
 */
export const addSocketIdToUser = async (socketId: string, userId: number) => {
  console.log("Adding socketId to user:", { socketId, userId });
  if (!socketId || !userId) {
    console.error("Missing socketId or userId.");
    return;
  }

  try {
    await models.Users.update(
      {
        socketId: socketId,
      },
      {
        where: { id: +userId },
      }
    );
  } catch (error) {
    console.error("Failed to update socketId for user:", error);
  }
};

export const connectJiraIntegration = async (
  req: Request<{}, {}, ConnectJiraIntegrationRequest>,
  res: Response<ConnectJiraIntegrationSuccessResponse | ErrorResponse>
) => {
  try {
    const { jiraEmail, jiraBaseUrl, jiraApiToken, projectId } = req.body;

    const existingUser = await models.JiraIntegration.findOne({
      where: {
        jiraEmail,
        deletedAt: null,
      },
    });

    if (existingUser?.status === true && existingUser.projectId === projectId) {
      return handleError(
        res,
        CONSTANT.USER.USER_ALREADY_CONNECTED_JIRA,
        req.body,
        {},
        _statuscode.BAD_REQUEST,
        "Jira account is already connected"
      );
    }

    const validationResult = await validateJiraCredentials(
      jiraEmail,
      jiraApiToken,
      jiraBaseUrl
    );
    if (!validationResult.success) {
      return handleError(
        res,
        CONSTANT.USER.USER_CONNECTED_JIRA_FAILED,
        req.body,
        {},
        _statuscode.UNAUTHORIZED,
        "Invalid Jira credentials"
      );
    }

    const allProjects = await getProjects(jiraBaseUrl, jiraEmail, jiraApiToken);

    await models.JiraIntegration.create({
      userId: req.user.id,
      jiraEmail,
      jiraBaseUrl,
      jiraApiToken: encrypt(jiraApiToken).data,
      projectId,
      status: "true",
    });

    return handleSuccess(
      res,
      CONSTANT.USER.USER_CONNECTED_JIRA_SUCCESS,
      allProjects,
      {},
      _statuscode.CREATED,
      "Successfully connected to Jira"
    );
  } catch (err: any) {
    console.error("Jira integration error:", err);
    return handleError(
      res,
      CONSTANT.USER.USER_JIRA_INTERNAL_SERVER_ERROR,
      req.params,
      {},
      _statuscode.SERVER_ERROR,
      "Something went wrong while connecting to Jira"
    );
  }
};

export const listJiraProjects = async (
  req: Request<{ id: string }, {}, ListJiraProjectsRequestBody>,
  res: Response<ListJiraProjectsSuccessResponse | ErrorResponse>
) => {
  try {
    const { id } = req.params;
    const { jiraProjectId } = req.body;

    if (!jiraProjectId) {
      return handleError(
        res,
        PROJECT.PROJECT_ID_REQUIRED,
        {},
        {},
        _statuscode.BAD_REQUEST,
        "Missing Project ID"
      );
    }

    const findJiraDetails = await models.JiraIntegration.findOne({
      where: {
        projectId: id,
        deletedAt: null,
      },
    });

    if (!findJiraDetails) {
      return handleError(
        res,
        CONSTANT.JIRA.JIRA_PROJECT_INTEGRATION_NOT_FOUND,
        {},
        {},
        _statuscode.NOT_FOUND,
        "Jira Integration Missing"
      );
    }

    await models.JiraIntegration.update(
      { jiraProjectId: jiraProjectId },
      { where: { id: findJiraDetails.id } }
    );
    try {
      await createJiraWebhook(
        findJiraDetails,
        `${process.env.URL}/api/v1/utils/jira-webhook`,
        jiraProjectId
      );
    } catch (error) {
      console.log("🚀 ~ createJiraWebhook:", error);
    }

    return handleSuccess(
      res,
      CONSTANT.USER.USER_CONNECTED_JIRA_SUCCESS,
      {},
      {},
      _statuscode.SUCCESS,
      "Successfully connected to Jira"
    );
  } catch (err) {
    console.error("Error in listJiraProjects:", err);
    return handleError(
      res,
      CONSTANT.JIRA.JIRA_PROJECT_CONNECTION_UPDATE_FAIL,
      {},
      err,
      _statuscode.ERROR,
      "Jira Project Update Error"
    );
  }
};

export const updateJiraIntegration = async (
  req: Request<{}, {}, ConnectJiraIntegrationRequest>,
  res: Response<UpdateJiraIntegrationSuccessResponse | ErrorResponse>
) => {
  try {
    const { jiraEmail, jiraBaseUrl, jiraApiToken, projectId } = req.body;
    const userId = req.user.id;

    const existingIntegration = await models.JiraIntegration.findOne({
      where: {
        userId,
        projectId,
        deletedAt: null,
      },
    });

    if (!existingIntegration) {
      return handleError(
        res,
        CONSTANT.JIRA.JIRA_PROJECT_INTEGRATION_NOT_FOUND,
        req.body,
        {},
        _statuscode.NOT_FOUND,
        "Update Jira"
      );
    }

    const validationResult = await validateJiraCredentials(
      jiraEmail,
      jiraApiToken,
      jiraBaseUrl
    );
    if (!validationResult.success) {
      return handleError(
        res,
        CONSTANT.USER.USER_CONNECTED_JIRA_FAILED,
        req.body,
        {},
        _statuscode.UNAUTHORIZED,
        "Invalid Jira credentials"
      );
    }

    await existingIntegration.update({
      deletedAt: new Date(),
      lastUpdatedBy: userId,
    });

    await models.JiraIntegration.create({
      userId,
      projectId,
      jiraEmail,
      jiraBaseUrl,
      jiraApiToken: encrypt(jiraApiToken).data,
      createdBy: userId,
      lastUpdatedBy: userId,
      status: "true",
    });
    const allProjects = await getProjects(jiraBaseUrl, jiraEmail, jiraApiToken);

    return handleSuccess(
      res,
      CONSTANT.USER.USER_UPDATED_JIRA_SUCCESS,
      allProjects,
      {},
      _statuscode.SUCCESS,
      "Update Jira Success"
    );
  } catch (err: any) {
    console.error("Jira integration update error:", err);
    return handleError(
      res,
      CONSTANT.USER.USER_JIRA_INTERNAL_SERVER_ERROR,
      req.body,
      {},
      _statuscode.SERVER_ERROR,
      "Something went wrong while updating Jira integration"
    );
  }
};

export const listJiraTickets = async (
  req: Request<{}, {}, {}, { jiraProjectId: string; projectId: string }>,
  res: Response<ListJiraTicketsSuccessResponse | ErrorResponse>
) => {
  try {
    const jiraProjectId = req.query.jiraProjectId;
    const projectId = req.query.projectId;
    if (!jiraProjectId && !projectId) {
      return handleError(
        res,
        PROJECT.PROJECT_ID_REQUIRED,
        {},
        {},
        _statuscode.BAD_REQUEST,
        "Missing Project ID"
      );
    }

    const jiraConfig = await models.JiraIntegration.findOne({
      where: { deletedAt: null, jiraProjectId, projectId },
    });

    if (!jiraConfig) {
      return handleError(
        res,
        CONSTANT.JIRA.JIRA_PROJECT_INTEGRATION_NOT_FOUND,
        {},
        {},
        _statuscode.BAD_REQUEST,
        "Jira Not Connected"
      );
    }

    const decryptedToken = decrypt(jiraConfig.jiraApiToken).data;

    const authHeader = {
      headers: {
        Authorization: `Basic ${Buffer.from(
          `${jiraConfig.jiraEmail}:${decryptedToken}`
        ).toString("base64")}`,
        Accept: "application/json",
      },
    };

    const baseUrl = jiraConfig.jiraBaseUrl.replace(/\/$/, "");

    // Step 1: Get project key from project ID
    const projectInfo = await axios.get(
      `${baseUrl}/rest/api/3/project/${jiraProjectId}`,
      authHeader
    );
    const projectKey = projectInfo.data.key;

    const allIssues = [];
    let nextPageToken: string | null = undefined;
    const maxResults = 100;

    do {
      const params = new URLSearchParams({
        jql: `project=${projectKey}`,
        maxResults: maxResults.toString(),
        fields: "*all",
      });

      if (nextPageToken) {
        params.append("nextPageToken", nextPageToken);
      }

      const response = await axios.get(
        `${baseUrl}/rest/api/3/search/jql?${params.toString()}`,
        authHeader
      );

      const { issues, nextPageToken: newNextPageToken } = response.data;

      allIssues.push(
        ...issues.map((issue: any) => ({
          key: issue.key ?? "N/A",
          summary: issue.fields?.summary ?? "No Summary",
          status: issue.fields?.status?.name ?? "Unknown Status",
          assignee: issue.fields?.assignee?.displayName ?? "Unassigned",
        }))
      );

      nextPageToken = newNextPageToken || null;
    } while (nextPageToken);

    return handleSuccess(
      res,
      CONSTANT.JIRA.JIRA_TICKET_FETCH_SUCCESS,
      allIssues,
      {},
      _statuscode.SUCCESS,
      "Jira Tickets"
    );
  } catch (err: any) {
    console.error("Error fetching Jira tickets:");
    if (err.response?.data) {
      console.dir(err.response.data, { depth: null });
    } else {
      console.error(err);
    }

    return handleError(
      res,
      CONSTANT.JIRA.JIRA_TICKET_FETCH_FAIL,
      {},
      err,
      _statuscode.ERROR,
      "Jira Tickets"
    );
  }
};

export const deleteJiraIntegration = async (
  req: Request<{ projectId: string }, {}, {}>,
  res: Response<DeleteJiraIntegrationSuccessResponse | ErrorResponse>
) => {
  try {
    const userId = req.user.id;
    const { projectId } = req.params;

    const findJiraDetails = await models.JiraIntegration.findOne({
      where: {
        projectId: projectId,
        deletedAt: null,
      },
    });

    if (!findJiraDetails) {
      return res.status(404).json({
        message: "Jira Integration not found",
        success: false,
      });
    }

    await findJiraDetails.update({
      deletedAt: new Date(),
    });

    return handleSuccess(
      res,
      CONSTANT.USER.USER_DELETE_JIRA_SUCCESS,
      {},
      {},
      _statuscode.SUCCESS,
      "Successfully disconnected to Jira"
    );
  } catch (error) {
    console.error("Error deleting Jira Integration:", error);
    return handleError(
      res,
      CONSTANT.JIRA.JIRA_PROJECT_CONNECTION_DELETE_FAIL,
      {},
      error,
      _statuscode.ERROR,
      "Jira Project Delete Error"
    );
  }
};

async function handleFilters(
  req,
  whereCondition,
  filters: {
    userType: string;
    search: string;
    clientId: string;
    loggedInuser: LoggedInUser;
  }
) {
  let userTypeArray: string[] = [];

  if (Array.isArray(filters.userType)) {
    userTypeArray = filters.userType;
  } else if (typeof filters.userType === "string") {
    userTypeArray = filters.userType.split(",");
  }

  const types = userTypeArray;

  whereCondition.userType = types.length
    ? { [Op.in]: types }
    : USERTYPES.CLIENT_ADMIN;

  // Search filter
  if (typeof filters.search === "string" && filters.search.trim()) {
    Object.assign(
      whereCondition,
      createSearchCondition(
        filters.search.trim(),
        [
          "first_name",
          "last_name",
          "email",
          "unique_identifier",
          "organization_id",
        ],
        false,
        "isUser"
      )
    );
  }

  const isClientAdmin = req.user.userType === USERTYPES.CLIENT_ADMIN;
  const isAdmin = req.user.userType === USERTYPES.ADMIN;

  if (isClientAdmin || isAdmin) {
    const loggedInUser = await models.Users.findByPk(+req.user.id);
    const clientId = isClientAdmin ? req.user.id : loggedInUser.clientId;

    const adminUsers = await models.Users.findAll({
      where: {
        clientId: clientId,
        deletedAt: null,
        userType: USERTYPES.ADMIN,
      },
      attributes: ["id"],
    });

    const adminUserIds = adminUsers.map((user) => user.id);

    whereCondition.client_id = {
      [Op.in]: [clientId, ...adminUserIds],
    };
  }

  if (
    req.user.userType === USERTYPES.SUPER_ADMIN &&
    filters.clientId !== undefined &&
    `${filters.clientId}`.trim() !== ""
  ) {
    whereCondition.client_id = filters.clientId;
  }
}

async function handleProjectFilter(
  projectId: string,
  whereCondition,
  res: Response,
  page: number,
  limit: number
) {
  const project = await models.Projects.findOne({
    where: { id: projectId, deletedAt: null },
    attributes: ["assignUser"],
  });

  if (!project) {
    return handleError(
      res,
      `Project with id ${projectId} not found.`,
      {},
      {},
      _statuscode.NOT_FOUND,
      "Filter by projectId"
    );
  }

  const assignedUserIds: number[] = project.get("assignUser") ?? [];

  if (assignedUserIds.length !== 0) {
    whereCondition.id = assignedUserIds;
  } else {
    whereCondition.userType = [];
  }

  return null;
}

async function enrichUsers(users: UserModel[]) {
  return Promise.all(
    users.map(async (user) => {
      const [qaUserCount, projectCount, projects] = await Promise.all([
        models.Users.count({ where: { clientId: user.id, deletedAt: null } }),
        models.Projects.count({
          where: { deletedAt: null, createdBy: user.id },
        }),
        models.Projects.findAll({
          where: { deletedAt: null, createdBy: user.id },
          attributes: ["id", "name", "description", "isArchive"],
        }),
      ]);

      const projectIds = projects.map((p) => p.id);
      const collections = await models.Collections.findAll({
        where: {
          deletedAt: null,
          projectId: { [Op.in]: projectIds },
        },
        attributes: ["id"],
        raw: true,
      });
      const collectionIds = collections.map((col) => col.id);

      const [manualTestCaseCount, aiTestCaseCount, apirunCount] =
        await Promise.all([
          models.TestCase.count({
            where: {
              deletedAt: null,
              testCaseType: CONSTANT.TEST_CASE.TEST_CASE_TYPE_ENUM.MANUAL,
              projectId: projectIds,
            },
          }),
          models.TestCase.count({
            where: {
              deletedAt: null,
              testCaseType: CONSTANT.TEST_CASE.TEST_CASE_TYPE_ENUM.AI,
              projectId: projectIds,
            },
          }),
          await models.ApiRequest.count({
            where: {
              deletedAt: null,
              isSave: true,
              collectionId: { [Op.in]: collectionIds },
            },
          }),
        ]);

      return {
        ...user.toJSON(),
        qaUserCount,
        projectCount,
        manualTestCaseCount,
        aiTestCaseCount,
        apirunCount,
      };
    })
  );
}

export const getUserPlansWithSubscription = async (
  req: Request<{ id: string }, {}, {}, PaginationParams>,
  res: Response
) => {
  try {
    const { id } = req.params;
    const { page, size, sortby, sortorder } = req.query;

    const { limit, offset } = getPagination(+page, +size);

    const sortByString: string | null =
      typeof sortby === "string" ? sortby : null;
    const sortOrderString: SortOrder =
      typeof sortorder === "string" &&
      (sortorder === SortOrder.ASC || sortorder === SortOrder.DESC)
        ? (sortorder as SortOrder)
        : SortOrder.DESC;

    let orderby: any;

    if (sortByString === "planName") {
      orderby = [["planName", sortOrderString]];
    } else if (sortByString === "createdAt") {
      orderby = [["createdAt", sortOrderString]];
    } else {
      orderby = [["id", SortOrder.DESC]];
    }

    const { count, rows: userPlans } = await models.UserPlans.findAndCountAll({
      where: { userId: +id, planStatus: { [Op.ne]: "pending" } },
      attributes: [
        "id",
        "userId",
        "planId",
        "numberOfDays",
        "numberOfQa",
        "isActive",
        "planPrice",
        "subscriptionId",
        "planName",
        "planStatus",
        "createdAt",
        "deletedAt",
        "accessModules",
      ],
      include: [
        {
          model: models.Plan,
          as: "plan",
          attributes: ["id", "name", "description", "price"],
        },
        {
          model: models.Subscription,
          as: "subscription",
        },
      ],
      limit,
      offset,
      order: orderby,
      distinct: true,
    });

    const enrichedPlans = await Promise.all(
      userPlans.map(async (plan: any) => {
        let invoiceLinks = null;
        if (plan.subscription?.stripeSubscriptionId) {
          try {
            invoiceLinks = await getLatestInvoiceLink(
              plan.subscription.stripeSubscriptionId
            );
          } catch (err) {
            console.error(
              `Failed to fetch invoice for subscription ${plan.subscription.stripeSubscriptionId}:`,
              err
            );
          }
        }
        return {
          ...plan.toJSON(),
          invoiceLinks,
        };
      })
    );

    handleSuccess(
      res,
      CONSTANT.USER.USER_SUBSCRIPTION_PLAN_FETCH_SUCCESS,
      getPaginationData({ count, rows: enrichedPlans }, +page, limit),
      {},
      _statuscode.SUCCESS,
      "User subscriptions & plans listing"
    );
  } catch (err: any) {
    console.error("Error fetching user subscriptions & plans:", err);
    return handleError(
      res,
      CONSTANT.INTERNAL_SERVER_ERROR,
      req.body,
      {},
      _statuscode.SERVER_ERROR,
      "Get User Subscriptions & Plans"
    );
  }
};
