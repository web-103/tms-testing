import { Request, Response } from "express";
import models from "../models";
import { handleSuccess, handleError } from "../utils/responseHandler";
import {
  _getError,
  _statuscode,
  createSearchCondition,
  isAccessibleRoute,
  SortOrder,
} from "../utils/helper";
import { getPagination, getPaginationData } from "../utils/pagination";
import { CONSTANT } from "../utils/constant";
import { ErrorResponse } from "types/auth";
import {
  CreateWikiPageRequest,
  UpdateWikiPageRequest,
  ListWikiPageQuery,
} from "../types/wikipage";
import {
  CreateWikiPageResponse,
  GetWikiPageByIdResponse,
  UpdateWikiPageResponse,
  DeleteWikiPageResponse,
  ListWikiPagesResponse,
} from "../interfaces/wikiPage";

export const createWikiPage = async (
  req: Request<{}, {}, CreateWikiPageRequest>,
  res: Response<CreateWikiPageResponse | ErrorResponse>
) => {
  try {
    const userId = req.user.id;
    const { title, content, projectId } = req.body;

    const wiki = await models.WikiPages.create({
      title,
      content,
      createdBy: userId,
      projectId,
    });

    return handleSuccess(
      res,
      CONSTANT.WIKI.WIKI_CREATION_SUCCESS,
      wiki,
      {},
      _statuscode.CREATED,
      "Create Wiki Page"
    );
  } catch (error) {
    console.error("Create Wiki Page Error:", error);
    return handleError(
      res,
      _getError(error),
      req.body,
      {},
      _statuscode.SERVER_ERROR,
      "Create Wiki Page"
    );
  }
};

export const listAllWikiPages = async (
  req: Request<{}, {}, {}, ListWikiPageQuery>,
  res: Response<ListWikiPagesResponse | ErrorResponse>
) => {
  try {
    const { page, size, search, sortby, sortorder, projectId } = req.query;
    const { limit, offset } = getPagination(+page, +size);

    const isAccess = await isAccessibleRoute(req.user, +projectId);

    if (!isAccess) {
      return handleError(
        res,
        "User does not have access to this project",
        req.body,
        {},
        _statuscode.FORBIDDEN,
        "Get Dashboard Project Counts"
      );
    }

    let whereCondition: any = { deletedAt: null };

    if (typeof projectId === "string") {
      whereCondition.projectId = projectId;
    }

    if (typeof search === "string" && search.trim() !== "") {
      const searchValue = createSearchCondition(search.trim(), ["title"]);
      whereCondition = { ...whereCondition, ...searchValue };
    }

    const sortByString = typeof sortby === "string" ? sortby : null;

    const isValidSortOrder = (order: any): order is SortOrder => {
      return Object.values(SortOrder).includes(order);
    };

    const sortOrderString: SortOrder | null = isValidSortOrder(sortorder)
      ? (sortorder as SortOrder)
      : null;

    const orderby = sortByString
      ? [[sortByString, sortOrderString || SortOrder.DESC]]
      : [["createdAt", SortOrder.DESC]];

    const wikis = await models.WikiPages.findAndCountAll({
      where: whereCondition,
      attributes: { exclude: ["deletedAt", "updatedAt"] },
      limit,
      offset,
      order: orderby,
      distinct: true,
    });

    return handleSuccess(
      res,
      CONSTANT.WIKI.WIKI_FETCH_SUCCESS,
      getPaginationData(wikis, +page, limit),
      {},
      _statuscode.SUCCESS,
      "List Wiki Pages"
    );
  } catch (error) {
    console.error("List Wiki Pages Error:", error);
    return handleError(
      res,
      _getError(error),
      {},
      {},
      _statuscode.SERVER_ERROR,
      "List Wiki Pages"
    );
  }
};

export const getWikiPageById = async (
  req: Request<{ id: string }>,
  res: Response<GetWikiPageByIdResponse | ErrorResponse>
) => {
  try {
    const { id } = req.params;
    const wiki = await models.WikiPages.findOne({
      where: { id, deletedAt: null },
      attributes: { exclude: ["deletedAt", "updatedAt"] },
    });

    if (!wiki) {
      return handleError(
        res,
        CONSTANT.WIKI.WIKI_NOT_FOUND,
        {},
        {},
        _statuscode.NOT_FOUND,
        "Get Wiki Page"
      );
    }

    return handleSuccess(
      res,
      CONSTANT.WIKI.WIKI_FETCH_BY_ID_SUCCESS,
      wiki,
      {},
      _statuscode.SUCCESS,
      "Get Wiki Page"
    );
  } catch (error) {
    console.error("Get Wiki Page Error:", error);
    return handleError(
      res,
      _getError(error),
      {},
      {},
      _statuscode.SERVER_ERROR,
      "Get Wiki Page"
    );
  }
};

export const updateWikiPage = async (
  req: Request<{ id: string }, {}, UpdateWikiPageRequest>,
  res: Response<UpdateWikiPageResponse | ErrorResponse>
) => {
  try {
    const { id } = req.params;
    const body = req.body;

    const [affected, [updated]] = await models.WikiPages.update(body, {
      where: { id, deletedAt: null },
      returning: true,
    });

    if (!affected) {
      return handleError(
        res,
        CONSTANT.WIKI.WIKI_NOT_FOUND,
        body,
        {},
        _statuscode.NOT_FOUND,
        "Update Wiki Page"
      );
    }

    return handleSuccess(
      res,
      CONSTANT.WIKI.WIKI_UPDATE_SUCCESS,
      updated,
      {},
      _statuscode.SUCCESS,
      "Update Wiki Page"
    );
  } catch (error) {
    console.error("Update Wiki Page Error:", error);
    return handleError(
      res,
      _getError(error),
      req.body,
      {},
      _statuscode.SERVER_ERROR,
      "Update Wiki Page"
    );
  }
};

export const deleteWikiPage = async (
  req: Request<{ id: string }>,
  res: Response<DeleteWikiPageResponse | ErrorResponse>
) => {
  try {
    const { id } = req.params;

    const [affected, [softDeleted]] = await models.WikiPages.update(
      { deletedAt: new Date() },
      {
        where: { id, deletedAt: null },
        returning: true,
      }
    );

    if (!affected) {
      return handleError(
        res,
        CONSTANT.WIKI.WIKI_NOT_FOUND,
        {},
        {},
        _statuscode.NOT_FOUND,
        "Delete Wiki Page"
      );
    }

    return handleSuccess(
      res,
      CONSTANT.WIKI.WIKI_DELETE_SUCCESS,
      { id: softDeleted.id },
      {},
      _statuscode.SUCCESS,
      "Delete Wiki Page"
    );
  } catch (error) {
    console.error("Delete Wiki Page Error:", error);
    return handleError(
      res,
      _getError(error),
      {},
      {},
      _statuscode.SERVER_ERROR,
      "Delete Wiki Page"
    );
  }
};
