import { Request, Response } from "express";
import { handleError, handleSuccess } from "../utils/responseHandler";
import {
  _statuscode,
  createSearchCondition,
  SortOrder,
} from "../utils/helper";

import models from "../models/index";
import { getPagination, getPaginationData } from "../utils/pagination";
import { CONSTANT } from "../utils/constant";
import { PaginationParams } from "../types/plan";
import { TestPriorityResponse } from "interfaces/typePriority";
import { ErrorResponse } from "types/auth";

export const listTestPriority = async (
  req: Request<{}, {}, {}, PaginationParams>,
  res: Response<TestPriorityResponse | ErrorResponse>
) => {
  try {
    const { page, size, search, sortby, sortorder } = req.query;
    const { limit, offset } = getPagination(+page, +size);

    let whereCondition: {
      deletedAt: null;
      client_id?: string;
    } = { deletedAt: null };

    if (typeof search === "string" && search.trim() !== "") {
      const searchValue = createSearchCondition(search.trim(), [
        "priority_name",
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

    let orderby: any = [["createdAt", SortOrder.DESC]];

    if (sortByString && sortOrderString) {
      orderby = [[sortByString, sortOrderString]];
    }

    const testPriority = await models.TestPriority.findAndCountAll({
      where: whereCondition,
      attributes: {
        exclude: ["updatedAt", "deletedAt"],
      },
      limit,
      offset,
      order: orderby,
      distinct: true,
    });

    handleSuccess(
      res,
      "Test Priority fetched successfully",
      getPaginationData({ ...testPriority }, +page, limit),
      {},
      _statuscode.SUCCESS,
      "Test Priority listing"
    );
  } catch (err: any) {
    console.error("Error Listing Test Priority Details", err);
    return handleError(
      res,
      `${CONSTANT.INTERNAL_SERVER_ERROR} - ${CONSTANT.MODULE.MODULE_FETCH_SUCCESS}`,
      req.body,
      {},
      _statuscode.ERROR,
      "Test Priority listing"
    );
  }
};
