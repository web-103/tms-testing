import { Request, Response } from "express";
import models from "../models/index";
import { handleError, handleSuccess } from "../utils/responseHandler";
import { CONSTANT } from "../utils/constant";
import { getPagination, getPaginationData } from "../utils/pagination";

import {
  _getError,
  _statuscode,
  createSearchCondition,
  SortOrder,
} from "../utils/helper";
export const createTag = async (
  req: Request<{}, {}, { slug: string; value: string; isActive?: boolean }>,
  res: Response
) => {
  try {
    const body = req.body;

    const existing = await models.Tags.findOne({
      where: { slug: body.slug, deletedAt: null, createdBy: req.user.id },
    });

    if (existing) {
      return handleError(
        res,
        CONSTANT.TAGS.TAG_ALREADY_EXISTS,
        body,
        {},
        _statuscode.BAD_REQUEST,
        "Create Tag"
      );
    }

    await models.Tags.create({
      slug: body.slug,
      value: body.value,
      isActive: typeof body.isActive === "boolean" ? body.isActive : true,
      createdBy: +req.user.id,
    });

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
  req: Request<{}, {}, {}, any>,
  res: Response
) => {
  try {
    const { page, size, search, sortby, sortorder } = req.query;
    const { limit, offset } = getPagination(page, size);

    let whereCondition: any = { deletedAt: null, createdBy: +req.user.id };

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
  res: Response
) => {
  try {
    const { id } = req.params;

    const tag = await models.Tags.findOne({
      where: { id: +id, deletedAt: null, createdBy: +req.user.id },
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
  res: Response
) => {
  try {
    const { id } = req.params;
    const body = req.body;

    const tags = await models.Tags.findOne({
      where: { id, deletedAt: null, createdBy: +req.user.id },
    });

    if (!tags) {
      return handleError(
        res,
        CONSTANT.TAGS.TAG_NOT_FOUND,
        req.body,
        {},
        _statuscode.SUCCESS,
        "Update Tag"
      );
    }

    const [affectedCount, [updatedTag]] = await models.Tags.update(body, {
      where: { id: +id, deletedAt: null, createdBy: +req.user.id },
      returning: true,
    });

    if (affectedCount === 0) {
      return handleError(
        res,
        CONSTANT.TAGS.TAG_NOT_FOUND,
        body,
        {},
        _statuscode.NOT_FOUND,
        "Update Tag"
      );
    }

    return handleSuccess(
      res,
      CONSTANT.TAGS.TAG_UPDATE_SUCCESS,
      updatedTag,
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
  res: Response
) => {
  try {
    const { id } = req.params;
    const isTagAssigned = await models.TestCase.findOne({
      where: { tagsId: +id },
    });
    if (isTagAssigned) {
      return handleError(
        res,
        CONSTANT.TAGS.TAG_CANNOT_BE_DELETED,
        req.body,
        {},
        _statuscode.BAD_REQUEST,
        "Tag cannot be deleted. already assigned to test cases."
      );
    }
    const tags = await models.Tags.findOne({
      where: { id, deletedAt: null, createdBy: +req.user.id },
    });

    if (!tags) {
      return handleError(
        res,
        CONSTANT.TAGS.TAG_NOT_FOUND,
        req.body,
        {},
        _statuscode.SUCCESS,
        "Update Tag"
      );
    }

    const isAssigned = await models.TestCaseTags.findOne({
      where: { tagId: +id },
    });

    if (isAssigned) {
      return handleError(
        res,
        "Cannot delete tag: it’s linked to test cases",
        req.body,
        {},
        _statuscode.BAD_REQUEST,
        "Delete Tag"
      );
    }
    const [affectedCount, [deletedTag]] = await models.Tags.update(
      { deletedAt: new Date() },
      {
        where: { id: +id, deletedAt: null, createdBy: +req.user.id },
        returning: true,
      }
    );

    if (affectedCount === 0) {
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
