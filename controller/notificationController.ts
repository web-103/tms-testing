import { Request, Response } from "express";
import { handleError, handleSuccess } from "../utils/responseHandler";
import { AUTH, CONSTANT } from "../utils/constant";
import { _getError, _statuscode, createSearchCondition } from "../utils/helper";
import models from "../models/index";
import { getPagination, getPaginationData } from "../utils/pagination";

export const createNotification = async (req: Request, res: Response) => {

  try {
    return handleSuccess(
      res,
      "CICD_REPORT_SUCCESS",
      {
        data: "CICD success",
      },
      {},
      _statuscode.SUCCESS,
      ""
    );
  } catch (error) {
    console.log("error ", error);

    return handleError(
      res,
      AUTH.INTERNAL_SERVER_ERROR,
      req.body,
      {},
      _statuscode.SERVER_ERROR,
      "Create CI CD"
    );
  }
};

export const listAllNotifications = async (
  req: Request<{}, {}, {}, any>,
  res: Response
) => {
  try {
    const { page, size, search, sortby, sortorder, isRead } = req.query;
    const { limit, offset } = getPagination(page, size);

    let whereCondition: any = {
      deletedAt: null,
      toUserId: +req.user.id,
    };

    if (typeof isRead !== "undefined") {
      whereCondition.isRead = isRead === "true";
    }

    if (typeof search === "string" && search.trim() !== "") {
      const searchValue = createSearchCondition(search.trim(), [
        "notificationMessage",
        "notificationType",
      ]);
      whereCondition = {
        ...whereCondition,
        ...searchValue,
      };
    }

    const sortByString: string | null =
      typeof sortby === "string" ? sortby : null;
    const sortOrderString =
      sortorder === "ASC" || sortorder === "DESC" ? sortorder : "DESC";

    const orderby: [string, string][] = sortByString
      ? [[sortByString, sortOrderString]]
      : [["createdAt", "DESC"]];

    const notifications = await models.Notification.findAndCountAll({
      where: whereCondition,
      order: orderby,
      limit,
      offset,
      distinct: true,
    });

    return handleSuccess(
      res,
      CONSTANT.NOTIFICATION.NOTIFICATION_FETCH_SUCCESS,
      getPaginationData({ ...notifications }, +page, limit),
      {},
      _statuscode.SUCCESS,
      "List All Notifications"
    );
  } catch (error) {
    console.error("Error fetching notifications:", error);
    return handleError(
      res,
      _getError(error),
      {},
      {},
      _statuscode.SERVER_ERROR,
      "List All Notifications"
    );
  }
};

export const updateNotification = async (
  req: Request<{ id: string }, {}, { isRead?: boolean }>,
  res: Response
) => {
  try {
    const { id } = req.params;
    const updateData = req.body;

    const existingNotification = await models.Notification.findOne({
      where: { id, deletedAt: null },
    });

    if (!existingNotification) {
      return handleError(
        res,
        CONSTANT.NOTIFICATION.NOTIFICATION_NOT_FOUND,
        updateData,
        {},
        _statuscode.NOT_FOUND,
        "Update Notification"
      );
    }

    const [affectedCount, [updatedNotification]] =
      await models.Notification.update(updateData, {
        where: { id },
        returning: true,
      });

    if (affectedCount === 0 || !updatedNotification) {
      return handleError(
        res,
        CONSTANT.NOTIFICATION.NOTIFICATION_UPDATE_FAIL,
        updateData,
        {},
        _statuscode.NOT_FOUND,
        "Update Notification"
      );
    }

    return handleSuccess(
      res,
      CONSTANT.NOTIFICATION.NOTIFIACTION_UPDATE_SUCCESS,
      {},
      {},
      _statuscode.SUCCESS,
      "Update Notification"
    );
  } catch (error) {
    console.error("Error in updateNotification:", error);
    return handleError(
      res,
      _getError(error),
      req.body,
      {},
      _statuscode.SERVER_ERROR,
      "Update Notification"
    );
  }
};

export const getUnreadNotificationCount = async (
  req: Request,
  res: Response
) => {
  try {
    const unreadCount = await models.Notification.count({
      where: {
        toUserId: +req.user.id,
        isRead: false,
        deletedAt: null,
      },
    });

    return handleSuccess(
      res,
      CONSTANT.NOTIFICATION.NOTIFICATION_UNREAD_COUNT_FETCH_SUCCESS,
      { unreadCount },
      {},
      _statuscode.SUCCESS,
      "Get Unread Notifications Count"
    );
  } catch (error) {
    console.error("Error fetching unread count:", error);
    return handleError(
      res,
      _getError(error),
      {},
      {},
      _statuscode.SERVER_ERROR,
      "Get Unread Notifications Count"
    );
  }
};
