import { Request, Response } from "express";
import models from "../models/index";
import { handleError, handleSuccess } from "../utils/responseHandler";
import { CONSTANT, USERTYPES } from "../utils/constant";
import { getPagination, getPaginationData } from "../utils/pagination";

import {
  _getError,
  _statuscode,
  assignOrganizationId,
  createSearchCondition,
  SortOrder,
} from "../utils/helper";
import { Op, where, fn, col } from "sequelize";
import {
  CreateTagResponse,
  DeleteTagResponse,
  GetTagByIdResponse,
  ListTagsQuery,
  ListTagsResponse,
} from "interfaces/tags";
import { ErrorResponse } from "types/auth";

export const createTag = async (
  req: Request<{}, {}, { value: string; isActive?: boolean }>,
  res: Response<CreateTagResponse | ErrorResponse>
) => {
  try {
    const { value, isActive } = req.body;
    const createdBy = +req.user.id;
    const tagValue = value.trim().toLowerCase();

    const existing = await models.Tags.findOne({
      where: {
        [Op.and]: [
          where(fn("lower", col("value")), tagValue),
          { deletedAt: null },
          { createdBy },
        ],
      },
    });

    if (existing) {
      return handleError(
        res,
        CONSTANT.TAGS.TAG_ALREADY_EXISTS,
        req.body,
        {},
        _statuscode.BAD_REQUEST,
        "Create Tag"
      );
    }

    const newTag = await models.Tags.create({
      value,
      isActive: typeof isActive === "boolean" ? isActive : true,
      createdBy,
    });

    assignOrganizationId(req.user, newTag);
    await newTag.save();

    return handleSuccess(
      res,
      CONSTANT.TAGS.TAG_CREATION_SUCCESS,
      {},
      {},
      _statuscode.CREATED,
      "Create Tag"
    );
  } catch (error) {
    console.error("Error in Create Tag", error);
    return handleError(
      res,
      _getError(error),
      req.body,
      {},
      _statuscode.SERVER_ERROR,
      "Create Tag"
    );
  }
};

export const listAllTags = async (
  req: Request<{}, {}, {}, ListTagsQuery>,
  res: Response<ListTagsResponse | ErrorResponse>
) => {
  try {
    const { page, size, search, sortby, sortorder } = req.query;
    const { limit, offset } = getPagination(page, size);

    let whereCondition: any = { deletedAt: null, createdBy: +req.user.id };

    const loggedInuser = await models.Users.findByPk(+req.user.id, {
      attributes: ["id", "clientId"],
    });

    if (req.user.userType === USERTYPES.ADMIN) {
      whereCondition.createdBy = {
        [Op.in]: [+loggedInuser.clientId, +req.user.id],
      };
    } else if (req.user.userType === USERTYPES.CLIENT_ADMIN) {
      const adminUsers = await models.Users.findAll({
        where: {
          clientId: req.user.id,
          deletedAt: null,
          userType: USERTYPES.ADMIN,
        },
        attributes: ["id"],
      });

      const adminUserIds = adminUsers.map((user) => user.id);

      whereCondition.createdBy = {
        [Op.in]: [req.user.id, ...adminUserIds],
      };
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

    let orderby: [string, SortOrder][] = [["createdAt", SortOrder.DESC]];
    if (sortByString && sortOrderString) {
      orderby = [[sortByString, sortOrderString]];
    }

    const tags = await models.Tags.findAndCountAll({
      where: whereCondition,
      attributes: { exclude: ["updatedAt", "deletedAt", "slug"] },
      limit,
      offset,
      order: orderby,
      distinct: true,
    });

    handleSuccess(
      res,
      CONSTANT.TAGS.TAG_FETCH_SUCCESS,
      getPaginationData({ ...tags }, +page, limit),
      {},
      _statuscode.SUCCESS,
      "List All Tags"
    );
  } catch (error) {
    console.error("Error fetching tags:", error);
    return handleError(
      res,
      _getError(error),
      {},
      {},
      _statuscode.SERVER_ERROR,
      "List All Tags"
    );
  }
};

export const getTagById = async (
  req: Request<{ id: string }>,
  res: Response<GetTagByIdResponse | ErrorResponse>
) => {
  try {
    const { id } = req.params;

    const tag = await models.Tags.findOne({
      where: { id: +id, deletedAt: null },
      attributes: { exclude: ["updatedAt", "deletedAt"] },
    });

    if (!tag) {
      return handleError(
        res,
        CONSTANT.TAGS.TAG_NOT_FOUND,
        {},
        {},
        _statuscode.NOT_FOUND,
        "Get Tag"
      );
    }

    return handleSuccess(
      res,
      CONSTANT.TAGS.TAG_FETCH_BY_ID_SUCCESS,
      tag,
      {},
      _statuscode.SUCCESS,
      "Get Tag"
    );
  } catch (error) {
    console.error("Error in Get Tag:", error);
    return handleError(
      res,
      _getError(error),
      {},
      {},
      _statuscode.SERVER_ERROR,
      "Get Tag"
    );
  }
};

export const updateTag = async (
  req: Request<
    { id: string },
    {},
    { slug?: string; value?: string; isActive?: boolean }
  >,
  res: Response<CreateTagResponse | ErrorResponse>
) => {
  try {
    const { id } = req.params;
    const userId = +req.user.id;
    const updateData = req.body;

    const existingTag = await models.Tags.findOne({
      where: { id, deletedAt: null },
    });

    if (!existingTag) {
      return handleError(
        res,
        CONSTANT.TAGS.TAG_NOT_FOUND,
        updateData,
        {},
        _statuscode.NOT_FOUND,
        "Update Tag"
      );
    }

    const [affectedCount, [updatedTag]] = await models.Tags.update(updateData, {
      where: { id, deletedAt: null },
      returning: true,
    });

    if (affectedCount === 0 || !updatedTag) {
      return handleError(
        res,
        CONSTANT.TAGS.TAG_NOT_FOUND,
        updateData,
        {},
        _statuscode.NOT_FOUND,
        "Update Tag"
      );
    }

    return handleSuccess(
      res,
      CONSTANT.TAGS.TAG_UPDATE_SUCCESS,
      {},
      {},
      _statuscode.SUCCESS,
      "Update Tag"
    );
  } catch (error) {
    console.error("Error in Update Tag:", error);
    return handleError(
      res,
      _getError(error),
      req.body,
      {},
      _statuscode.SERVER_ERROR,
      "Update Tag"
    );
  }
};

export const deleteTag = async (
  req: Request<{ id: string }>,
  res: Response<DeleteTagResponse | ErrorResponse>
) => {
  try {
    const tagId = +req.params.id;
    const userId = +req.user.id;

    const isTagAssigned = await models.TestCase.findOne({
      where: { tagsId: tagId },
    });

    if (isTagAssigned) {
      return handleError(
        res,
        CONSTANT.TAGS.TAG_CANNOT_BE_DELETED,
        {},
        {},
        _statuscode.BAD_REQUEST,
        "Tag cannot be deleted. Already assigned to test cases."
      );
    }

    const tag = await models.Tags.findOne({
      where: { id: tagId, deletedAt: null, createdBy: userId },
    });

    if (!tag) {
      return handleError(
        res,
        CONSTANT.TAGS.TAG_NOT_FOUND,
        {},
        {},
        _statuscode.NOT_FOUND,
        "Delete Tag"
      );
    }

    const [affectedCount, [deletedTag]] = await models.Tags.update(
      { deletedAt: new Date() },
      {
        where: { id: tagId, deletedAt: null, createdBy: userId },
        returning: true,
      }
    );

    if (affectedCount === 0 || !deletedTag) {
      return handleError(
        res,
        CONSTANT.TAGS.TAG_NOT_FOUND,
        {},
        {},
        _statuscode.NOT_FOUND,
        "Delete Tag"
      );
    }

    return handleSuccess(
      res,
      CONSTANT.TAGS.TAG_DELETE_SUCCESS,
      { id: deletedTag.id },
      {},
      _statuscode.SUCCESS,
      "Delete Tag"
    );
  } catch (error) {
    console.error("Error in Delete Tag:", error);
    return handleError(
      res,
      _getError(error),
      {},
      {},
      _statuscode.SERVER_ERROR,
      "Delete Tag"
    );
  }
};
