import { Request, Response } from "express";
import { handleError, handleSuccess } from "../utils/responseHandler";
import { PLAN } from "../utils/constant";
import { _getError, _statuscode } from "../utils/helper";
import {
  CreatePlanRequest,
  PaginationParams,
  PlanResponse,
  UpdatePlanRequest,
} from "../types/plan";
import { Plan } from "../models111/plan";
import { getPagination, getPaginationData } from "../utils/pagination";

export const createPlan = async (
  req: Request<{}, {}, CreatePlanRequest>,
  res: Response
) => {
  try {
    const body: CreatePlanRequest = req.body;

    const planData = await Plan.findOne({ name: body.name });

    if (planData) {
      return handleError(
        res,
        PLAN.PLAN_ALREADY_EXISTS,
        body,
        {},
        _statuscode.BAD_REQUEST,
        "Create Plan"
      );
    }

    const plan = await Plan.create({
      name: body.name,
      description: body.description,
      numberOfQa: body.numberOfQa,
      isActive: body?.isActive || true,
      createdBy: req.user?.id,
    });

    const planResponse: PlanResponse = {
      name: plan.name,
      description: plan.description,
      numberOfQa: plan.numberOfQa,
      createdBy: req.user?.id,
      isActive: plan.isActive,
    };

    handleSuccess(
      res,
      PLAN.PLAN_CREATION_SUCCESS,
      planResponse,
      {},
      _statuscode.SUCCESS,
      "Create Plan"
    );
  } catch (error) {
    console.log("Error in Create Plan", error);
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
  res: Response
) => {
  try {
    const { page, size, name, isActive, numberOfQa, createdBy } = req.query;
    const { limit, offset } = getPagination(page, size);

    const filter: any = { deletedAt: null };

    if (name) {
      filter.name = { $regex: name, $options: "i" };
    }

    if (typeof isActive !== "undefined") {
      filter.isActive = isActive;
    }

    if (numberOfQa) {
      filter.numberOfQa = Number(numberOfQa);
    }

    if (createdBy) {
      filter.createdBy = createdBy;
    }

    const [plans, total] = await Promise.all([
      Plan.find(filter).skip(offset).limit(limit).sort({ createdAt: -1 }),
      Plan.countDocuments(filter),
    ]);

    const data = plans.map((plan) => ({
      id: plan.id,
      name: plan.name,
      description: plan.description || undefined,
      isActive: plan.isActive,
      numberOfQa: plan.numberOfQa,
      createdBy: plan.createdBy,
    }));

    const response = getPaginationData(
      { count: total, rows: data },
      page,
      limit
    );

    return handleSuccess(
      res,
      PLAN.PLAN_FETCH_SUCCESS,
      response,
      {},
      _statuscode.SUCCESS,
      "List All Plans"
    );
  } catch (error: any) {
    console.error("Error fetching plans:", error);
    return handleError(
      res,
      _getError(error),
      req.body,
      {},
      _statuscode.SERVER_ERROR,
      "List All Plans"
    );
  }
};

export const getPlanById = async (
  req: Request<{ id: string }>,
  res: Response
) => {
  try {
    const { id } = req.params;

    const plan = await Plan.findOne({ _id: id, deletedAt: null });

    if (!plan) {
      return handleError(
        res,
        PLAN.PLAN_NOT_FOUND,
        {},
        {},
        _statuscode.NOT_FOUND,
        "Get Plan"
      );
    }

    const planResponse: PlanResponse = {
      name: plan.name,
      description: plan.description,
      numberOfQa: plan.numberOfQa,
      createdBy: req.user?.id,
      isActive: plan.isActive,
    };

    return handleSuccess(
      res,
      PLAN.PLAN_FETCH_BY_ID_SUCCESS,
      planResponse,
      {},
      _statuscode.SUCCESS,
      "Get Plan"
    );
  } catch (error: any) {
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

export const updatePlan = async (
  req: Request<{ id: string }, {}, UpdatePlanRequest>,
  res: Response
) => {
  try {
    const { id } = req.params;
    const body = req.body;

    const updated = await Plan.findOneAndUpdate(
      { _id: id, deletedAt: null },
      body,
      { new: true }
    );

    if (!updated) {
      return handleError(
        res,
        PLAN.PLAN_NOT_FOUND,
        body,
        {},
        _statuscode.NOT_FOUND,
        "Update Plan"
      );
    }

    const planResponse: PlanResponse = {
      name: updated.name,
      description: updated.description,
      numberOfQa: updated.numberOfQa,
      createdBy: req.user?.id,
      isActive: updated.isActive,
    };

    return handleSuccess(
      res,
      PLAN.PLAN_UPDATE_SUCCESS,
      planResponse,
      {},
      _statuscode.SUCCESS,
      "Update Plan"
    );
  } catch (error: any) {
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
  res: Response
) => {
  try {
    const { id } = req.params;

    const deleted = await Plan.findOneAndUpdate(
      { _id: id, deletedAt: null },
      { deletedAt: new Date() },
      { new: true }
    );

    if (!deleted) {
      return handleError(
        res,
        PLAN.PLAN_NOT_FOUND,
        {},
        {},
        _statuscode.NOT_FOUND,
        "Delete Plan"
      );
    }
    return handleSuccess(
      res,
      PLAN.PLAN_DELETE_SUCCESS,
      { id: deleted.id },
      {},
      _statuscode.SUCCESS,
      "Delete Plan"
    );
  } catch (error: any) {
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
