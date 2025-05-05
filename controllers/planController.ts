import { Request, Response } from "express";
import { handleError, handleSuccess } from "../utils/responseHandler";
import { AUTH } from "../utils/constant";
import { _getError, _statuscode } from "../utils/helper";
import { CreatePlanRequest } from "../types/plan";
import { Plan } from "../models/plan";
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
        "Plan Already exists",
        body,
        {},
        _statuscode.BAD_REQUEST,
        "Create Plan"
      );
    }

    await Plan.create({
      name: body.name,
      description: body.description,
      numberOfQa: body.numberOfQa,
      isActive: true,
    });

    handleSuccess(
      res,
      "PLAN_CREATE_SUCCESS",
      body,
      {},
      _statuscode.SUCCESS,
      "Create Plan"
    );
  } catch (error) {
    console.log("Error in Create Plan", error);
    return handleError(
      res,
      AUTH.INTERNAL_SERVER_ERROR,
      req.body,
      {},
      _statuscode.SERVER_ERROR,
      "UserModule"
    );
  }
};

export const listAllPlans = async (req: Request, res: Response) => {
  try {
    // Pagination parameters
    const { page, size } = req.query;
    const { limit, offset } = getPagination(+page, +size);

    const filter = { deleted_at: null };

    const plan = await Plan.find()
      .skip(offset)
      .limit(limit)
      .sort({ created_at: -1 });
  } catch (error) {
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
