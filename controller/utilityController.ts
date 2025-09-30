import { Request, Response } from "express";
import { handleError, handleSuccess } from "../utils/responseHandler";
import { _statuscode } from "../utils/helper";
import models from "../models";
import { Sequelize, Op } from "sequelize";
import { CONSTANT, USERTYPES } from "../utils/constant";
import { GetAllAuditTrailsRequestQuery, GetAllAuditTrailsResponse } from "interfaces/utility";
import { ErrorResponse } from "types/auth";

export const getAllAuditTrails = async (req: Request<{}, {}, {}, GetAllAuditTrailsRequestQuery>, res: Response<GetAllAuditTrailsResponse | ErrorResponse>) => {
  try {
    const { actionType, search } = req.query;
    if (req.user.userType !== USERTYPES.SUPER_ADMIN) {
      return handleError(
        res,
        CONSTANT.AUDIT.AUDIT_NOT_FOUND,
        {},
        {},
        _statuscode.BAD_REQUEST,
        "Get All Audit Trails"
      );
    }
    let actionTypeFilter = null;

    if (Array.isArray(actionType)) {
      actionTypeFilter = actionType;
    } else if (actionType) {
      actionTypeFilter = [actionType];
    }

    const whereClause: any = {
      deletedAt: null,
      ...(actionTypeFilter && {
        actionType: {
          [Op.in]: actionTypeFilter,
        },
      }),
    };

    const auditTrails = await models.AuditTrail.findAll({
      where: whereClause,
      order: [["createdAt", "DESC"]],
      include: [
        {
          model: models.Users,
          as: "actionMaker",
          attributes: [
            "uniqueIdentifier",
            "first_name",
            "last_name",
            [
              Sequelize.literal(
                `"actionMaker"."first_name" || ' ' || "actionMaker"."last_name"`
              ),
              "fullName",
            ],
          ],
          required: true,
          where: search
            ? {
              [Op.or]: [
                Sequelize.where(
                  Sequelize.fn(
                    "concat",
                    Sequelize.col("actionMaker.first_name"),
                    " ",
                    Sequelize.col("actionMaker.last_name")
                  ),
                  {
                    [Op.iLike]: `%${search}%`,
                  }
                ),
              ],
            }
            : undefined,
        },
        {
          model: models.Users,
          as: "actionTarget",
          attributes: [
            "uniqueIdentifier",
            "first_name",
            "last_name",
            [
              Sequelize.literal(
                `"actionTarget"."first_name" || ' ' || "actionTarget"."last_name"`
              ),
              "fullName",
            ],
          ],
          required: true,
          where: search
            ? {
              [Op.or]: [
                Sequelize.where(
                  Sequelize.fn(
                    "concat",
                    Sequelize.col("actionTarget.first_name"),
                    " ",
                    Sequelize.col("actionTarget.last_name")
                  ),
                  {
                    [Op.iLike]: `%${search}%`,
                  }
                ),
              ],
            }
            : undefined,
        },
      ],
    });

    const formattedAuditTrails = auditTrails.map((trail) => ({
      id: trail.id,
      actionType: trail.actionType,
      actionMadeBy: trail.actionMadeBy,
      actionTakenFor: trail.actionTakenFor,
      actionMadeByName: trail.actionMaker?.dataValues?.fullName || null,
      actionTakenForName: trail.actionTarget?.dataValues?.fullName || null,
      oldEmail: trail.oldEmail,
      newEmail: trail.newEmail,
      actionReason: trail.actionReason,
      createdAt: trail.createdAt,
    }));

    return handleSuccess(
      res,
      CONSTANT.AUDIT.AUDIT_FETCH_SUCCESS,
      formattedAuditTrails,
      {},
      _statuscode.SUCCESS,
      "Get All Audit Trails"
    );
  } catch (err: any) {
    console.error("Error fetching audit trails:", err);

    return handleError(
      res,
      CONSTANT.AUDIT.AUDIT_FETCH_FAIL,
      {},
      {},
      _statuscode.SERVER_ERROR,
      "Get All Audit Trails"
    );
  }
};

export const postJiraWebhook = async (req: Request, res: Response) => {
  try {
    if (req.body.issue.key) {
      const matchingRunners = await models.TestRunner.findAll({
        where: {
          jiraTickets: {
            [Op.contains]: [req.body.issue.key],
          },
        },
      });

      for (const runner of matchingRunners) {
        const updatedTickets = runner.jiraTickets.filter(t => t !== req.body.issue.key);
        runner.jiraTickets = updatedTickets;
        await runner.save();
      }

    }
    return handleSuccess(
      res,
      CONSTANT.JIRA.JIRA_WEBHOOK_FETCH_SUCCESS,
      {},
      {},
      _statuscode.SUCCESS,
      "Jira Webhook fetched successfully"
    );
  } catch (err: any) {
    console.error("Error Jira Webhook fetched:", err);

    return handleError(
      res,
      CONSTANT.JIRA.JIRA_WEBHOOK_FETCH_FAIL,
      {},
      {},
      _statuscode.SERVER_ERROR,
      "Jira Webhook fetched successfully"
    );
  }
};
