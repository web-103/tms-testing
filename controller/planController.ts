import { Request, Response } from "express";
import { handleError, handleSuccess } from "../utils/responseHandler";
import { CONSTANT } from "../utils/constant";
import {
  _getError,
  _statuscode,
  createSearchCondition,
  SortOrder,
} from "../utils/helper";
import {
  CreatePlanRequest,
  PaginationParams,
  UpdatePlanRequest,
  UpdatePlanStatus,
} from "../types/plan";
import models from "../models/index";
import { getPagination, getPaginationData } from "../utils/pagination";
import { ErrorResponse } from "types/auth";
import {
  CreatePlanResponse,
  DeletePlanResponse,
  GetPlanByIdResponse,
  ListAllPlansResponse,
  PlanListResponse,
  UpdatePlanResponse,
} from "interfaces/plan";
import { Op } from "sequelize";
import { createPrice } from "../utils/stripe";

export const createPlan = async (
  req: Request<{}, {}, CreatePlanRequest>,
  res: Response<CreatePlanResponse | ErrorResponse>
) => {
  try {
    const {
      name,
      description,
      numberOfDays,
      numberOfQa,
      isActive,
      features,
      price,
    } = req.body;

    const user = await models.Users.findOne({
      where: {
        id: req.user.id,
        deletedAt: null,
      },
    });

    const existingPlan = await models.Plan.findOne({
      where: { name, deletedAt: null, organizationId: user.organizationId },
    });

    if (existingPlan) {
      return handleError(
        res,
        CONSTANT.PLAN.PLAN_ALREADY_EXISTS,
        req.body,
        {},
        _statuscode.BAD_REQUEST,
        "Create Plan"
      );
    }

    await models.Plan.create({
      name,
      description,
      numberOfDays,
      numberOfQa,
      isActive: typeof isActive === "boolean" ? isActive : true,
      features: features || {},
      createdBy: +user?.id,
      organizationId: user.organizationId,
      price,
    });

    return handleSuccess(
      res,
      CONSTANT.PLAN.PLAN_CREATION_SUCCESS,
      {},
      {},
      _statuscode.CREATED,
      "Create Plan"
    );
  } catch (error) {
    console.error("Error in Create Plan", error);
    return handleError(
      res,
      _getError(error),
      req.body,
      {},
      _statuscode.SERVER_ERROR,
      "Create Plan"
    );
  }
};

export const listAllPlans = async (
  req: Request<{}, {}, {}, PaginationParams>,
  res: Response<ListAllPlansResponse | ErrorResponse>
) => {
  try {
    const {
      page,
      size,
      isActive,
      numberOfQa,
      createdBy,
      search,
      sortby,
      sortorder,
    } = req.query;
    const { limit, offset } = getPagination(page, size);

    const user = await models.Users.findOne({
      where: {
        id: req.user.id,
        deletedAt: null,
      },
    });

    // Base filters
    // let whereCondition: any = {
    //   deletedAt: null,
    //   organizationId: user.organizationId,
    // };

    // if (typeof isActive !== "undefined") {
    //   whereCondition.isActive = isActive;
    // }
    // if (numberOfQa) {
    //   whereCondition.numberOfQa = Number(numberOfQa);
    // }
    // if (createdBy) {
    //   whereCondition.createdBy = createdBy;
    // }

    let whereCondition: any = {
      deletedAt: null,
      slug: { [Op.ne]: null },
    };

    if (typeof search === "string" && search.trim() !== "") {
      const searchValue = createSearchCondition(search.trim(), [
        "name",
        "description",
      ]);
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

    let orderby: [string, SortOrder][] = [["createdAt", SortOrder.DESC]];

    if (sortByString && sortOrderString) {
      orderby = [[sortByString, sortOrderString]];
    }

    // Fetch & count
    const plans = await models.Plan.findAndCountAll({
      where: whereCondition,
      attributes: { exclude: ["updatedAt", "deletedAt"] },
      limit,
      offset,
      order: orderby,
      distinct: true,
    });

    handleSuccess(
      res,
      CONSTANT.PLAN.PLAN_FETCH_SUCCESS,
      getPaginationData({ ...plans }, +page, limit),
      {},
      _statuscode.SUCCESS,
      "List All Plans"
    );
  } catch (error: any) {
    console.error("Error fetching plans:", error);
    return handleError(
      res,
      _getError(error),
      {},
      {},
      _statuscode.SERVER_ERROR,
      "List All Plans"
    );
  }
};

export const planList = async (
  req: Request<{}, {}, {}, PaginationParams>,
  res: Response<PlanListResponse | ErrorResponse>
) => {
  try {
    const user = await models.Users.findOne({
      where: {
        id: req.user.id,
        deletedAt: null,
      },
    });

    let whereCondition: any = {
      deletedAt: null,
      organizationId: user.organizationId,
      isActive: true,
    };

    const plans = await models.Plan.findAll({
      where: whereCondition,
      attributes: ["id", "name"],
      distinct: true,
    });

    handleSuccess(
      res,
      CONSTANT.PLAN.PLAN_FETCH_SUCCESS,
      plans,
      {},
      _statuscode.SUCCESS,
      "List All Plans"
    );
  } catch (error: any) {
    console.error("Error fetching plans:", error);
    return handleError(
      res,
      _getError(error),
      {},
      {},
      _statuscode.SERVER_ERROR,
      "List All Plans"
    );
  }
};

export const getPlanById = async (
  req: Request<{ id: string }>,
  res: Response<GetPlanByIdResponse | ErrorResponse>
) => {
  try {
    const { id } = req.params;

    const plan = await models.Plan.findOne({
      where: { id: +id, deletedAt: null },
      attributes: { exclude: ["updatedAt", "deletedAt", "createdBy"] },
    });
    if (!plan) {
      return handleError(
        res,
        CONSTANT.PLAN.PLAN_NOT_FOUND,
        {},
        {},
        _statuscode.NOT_FOUND,
        "Get Plan"
      );
    }

    return handleSuccess(
      res,
      CONSTANT.PLAN.PLAN_FETCH_BY_ID_SUCCESS,
      plan,
      {},
      _statuscode.SUCCESS,
      "Get Plan"
    );
  } catch (error: any) {
    console.error("Error in Get Plan:", error);
    return handleError(
      res,
      _getError(error),
      {},
      {},
      _statuscode.SERVER_ERROR,
      "Get Plan"
    );
  }
};

// 1. Define max schema
const ACCESS_MODULES_SCHEMA = {
  Project: "unlimited",
  User: "unlimited",
  TestCases: "unlimited",
  TestSuites: "unlimited",
  AI: {
    Requests: "unlimited",
    Edit: true,
  },
  APIRunner: {
    Collection: "unlimited",
    HttpRequest: "unlimited",
  },
  Defect: "unlimited",
  Integrations: {
    jira: true,
    UiAutomation: true,
    CICD: true,
  },
  UiAutomation: {
    script: "unlimited",
  },
  Wiki: true,
};

function mergeAccessModules(schema: any, current: any, updates: any): any {
  const result: any = { ...current };

  for (const key of Object.keys(schema)) {
    if (updates && Object.prototype.hasOwnProperty.call(updates, key)) {
      if (
        typeof schema[key] === "object" &&
        schema[key] !== null &&
        !Array.isArray(schema[key])
      ) {
        result[key] = mergeAccessModules(
          schema[key],
          current?.[key] || {},
          updates[key]
        );
      } else {
        result[key] = updates[key];
      }
    } else {
      result[key] = current?.[key] ?? schema[key];
    }
  }

  return result;
}

export const updatePlan = async (
  req: Request<{ id: string }, {}, UpdatePlanRequest>,
  res: Response<UpdatePlanResponse | ErrorResponse>
) => {
  try {
    const { id } = req.params;
    const body = req.body;

    const user = await models.Users.findOne({
      where: {
        id: req.user.id,
        deletedAt: null,
      },
    });

    const activePlanCount = await models.Plan.count({
      where: {
        createdBy: req.user.id,
        isActive: true,
        deletedAt: null,
        organizationId: user.organizationId,
      },
    });

    if (activePlanCount >= CONSTANT.PLAN.MAX_PLAN_LIMIT) {
      return handleError(
        res,
        CONSTANT.PLAN.CAN_NOT_CREATE_MORE_THAN_FIVE_PLAN,
        req.body,
        {},
        _statuscode.BAD_REQUEST,
        "Create Plan"
      );
    }
    let updatePayload = { ...body };

    if (body.accessModules) {
      const existingPlan = await models.Plan.findOne({
        where: { id: +id, deletedAt: null },
      });

      updatePayload.accessModules = mergeAccessModules(
        ACCESS_MODULES_SCHEMA,
        existingPlan?.accessModules || {},
        body.accessModules
      );
    }

    const plan = await models.Plan.findOne({
      where: { id: +id, deletedAt: null },
    });

    const priceChanged = body.price && body.price !== plan.price;
    let stripePriceId = plan.stripePriceId;

    if (priceChanged) {
      const stripePrice = await createPrice(plan, +body.price * 100, "month");
      stripePriceId = stripePrice.id;
    }

    const updatedPlan = await models.Plan.update(
      {
        ...updatePayload,
        stripePriceId,
      },
      {
        where: { id: +id, deletedAt: null },
        returning: true,
      }
    );

    // const [affectedCount, [updatedPlan]] = await models.Plan.update(
    //   updatePayload,
    //   {
    //     where: { id: +id, deletedAt: null },
    //     returning: true,
    //   }
    // );

    // if (affectedCount === 0) {
    //   return handleError(
    //     res,
    //     CONSTANT.PLAN.PLAN_NOT_FOUND,
    //     body,
    //     {},
    //     _statuscode.NOT_FOUND,
    //     "Update Plan"
    //   );
    // }

    const planResponse = {
      id: updatedPlan.id,
      name: updatedPlan.name,
      description: updatedPlan.description ?? undefined,
      numberOfDays: updatedPlan.numberOfDays,
      numberOfQa: updatedPlan.numberOfQa,
      features: updatedPlan.features ?? {},
      createdBy: updatedPlan.createdBy,
      isActive: updatedPlan.isActive,
    };

    return handleSuccess(
      res,
      CONSTANT.PLAN.PLAN_UPDATE_SUCCESS,
      {},
      {},
      _statuscode.SUCCESS,
      "Update Plan"
    );
  } catch (error: any) {
    console.error("Error in Update Plan:", error);
    return handleError(
      res,
      _getError(error),
      req.body,
      {},
      _statuscode.SERVER_ERROR,
      "Update Plan"
    );
  }
};

export const deletePlan = async (
  req: Request<{ id: string }>,
  res: Response<DeletePlanResponse | ErrorResponse>
) => {
  try {
    const { id } = req.params;
    const checkAssignPlan = await models.UserPlans.count({
      where: {
        planId: id,
        deletedAt: null,
      },
    });
    if (checkAssignPlan > 0) {
      return handleError(
        res,
        CONSTANT.PLAN.PLAN_ALREADY_ASSIGN,
        {},
        {},
        _statuscode.NOT_FOUND,
        "Delete Plan"
      );
    }
    const [affectedCount, [deletedPlan]] = await models.Plan.update(
      { deletedAt: new Date() },
      {
        where: { id: Number(id), deletedAt: null },
        returning: true,
      }
    );

    if (affectedCount === 0) {
      return handleError(
        res,
        CONSTANT.PLAN.PLAN_NOT_FOUND,
        {},
        {},
        _statuscode.NOT_FOUND,
        "Delete Plan"
      );
    }

    return handleSuccess(
      res,
      CONSTANT.PLAN.PLAN_DELETE_SUCCESS,
      { id: deletedPlan.id },
      {},
      _statuscode.SUCCESS,
      "Delete Plan"
    );
  } catch (error: any) {
    console.error("Error in Delete Plan:", error);
    return handleError(
      res,
      _getError(error),
      {},
      {},
      _statuscode.SERVER_ERROR,
      "Delete Plan"
    );
  }
};

export const updatePlanStatus = async (
  req: Request<{ id: string }, {}, UpdatePlanStatus>,
  res: Response
) => {
  try {
    const { id } = req.params;
    const body = req.body;

    const [affectedCount, [updatedPlan]] = await models.Plan.update(body, {
      where: { id: +id, deletedAt: null },
      returning: true,
    });

    if (affectedCount === 0) {
      return handleError(
        res,
        CONSTANT.PLAN.PLAN_NOT_FOUND,
        body,
        {},
        _statuscode.NOT_FOUND,
        "Update Plan status"
      );
    }

    const planResponse = {
      id: updatedPlan.id,
      name: updatedPlan.name,
      description: updatedPlan.description ?? undefined,
      numberOfQa: updatedPlan.numberOfQa,
      createdBy: updatedPlan.createdBy,
      isActive: updatedPlan.isActive,
    };

    return handleSuccess(
      res,
      CONSTANT.PLAN.PLAN_STATUS_UPDATE_SUCCESS,
      planResponse,
      {},
      _statuscode.SUCCESS,
      "Update Plan status"
    );
  } catch (error: any) {
    console.error("Error in Update Plan:", error);
    return handleError(
      res,
      _getError(error),
      req.body,
      {},
      _statuscode.SERVER_ERROR,
      "Update Plan"
    );
  }
};
