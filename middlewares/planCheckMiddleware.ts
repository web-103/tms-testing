import { Request, Response, NextFunction } from "express";
import models from "../models/index";
import { MIDDLEWARE } from "../utils/constant";
import { _statuscode } from "../utils/helper";
import { handleError } from "../utils/responseHandler";

export const checkPlanFeature = (featureKey: string) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = req.user?.id;
      if (!userId) {
        return res.status(401).json({ message: "Unauthorized" });
      }

      const userPlan = await models.UserPlans.findOne({
        where: { userId },
        include: [
          {
            model: models.Plan,
            as: "plan", 
          },
        ],
      });

      if (!userPlan) {
        return handleError(
          res,
          MIDDLEWARE.USER_PLAN_CHECK,
          req.body,
          {},
          _statuscode.UNAUTHORISED,
          MIDDLEWARE.USER_PLAN_CHECK
        );
      }

      const features = userPlan.plan.features || {};

      if (!features[featureKey]) {
        return handleError(
          res,
          `Access denied: Your plan does not include permission '${featureKey}'.`,
          req.body,
          {},
          _statuscode.UNAUTHORISED,
          MIDDLEWARE.USER_PLAN_CHECK
        );
      }

      next();
    } catch (error) {
      console.error("Error checking plan feature permission", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  };
}
