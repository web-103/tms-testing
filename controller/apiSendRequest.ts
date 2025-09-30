import { Request, Response } from "express";
import models from "../models";
import {
  ApiRequestAttributes,
  CreateApiRequestResponse,
} from "../interfaces/apiRequest";
import {
  handleError,
  handleErrorAPIRunner,
  handleSuccess,
} from "../utils/responseHandler";
import { _statuscode, CONSTANT, USERTYPES } from "../utils/constant";
import FormData from "form-data";
import fs from "fs";
import path from "path";
import { _uploadLocal } from "./../utils/fileUpload";
import axiosInstance from "./../utils/axiosInstance";
import { AxiosResponse } from "axios";
import { ErrorResponse } from "types/auth";
import { Op } from "sequelize";
import { getClient } from "../utils/helper";

export const validateAddRequestLimit = async (
  clientId: number,
  collectionId: number,
  req: any,
  res: Response
) => {
  if (
    req.user.userType === USERTYPES.SUPER_ADMIN ||
    req.body.isErrorHandled === false
  ) {
    return { exceeded: false };
  }

  let userIds: number[] = [clientId];

  const allUsers = await models.Users.findAll({
    where: {
      clientId: clientId.toString(),
      deletedAt: null,
    },
    attributes: ["id"],
  });

  const allUserIds = allUsers.map((u) => u.id);
  userIds = [...userIds, ...allUserIds];

  if (req.user.userType === USERTYPES.ADMIN) {
    clientId = await getClient(req);
  }

  const loggedInUser = await models.Users.findByPk(clientId, {
    include: [
      {
        model: models.UserPlans,
        as: "userPlans",
        required: false,
        where: { deletedAt: null },
        include: [
          {
            model: models.Plan,
            as: "plan",
            required: false,
            where: { deletedAt: null },
          },
        ],
      },
    ],
  });

  if (!loggedInUser?.userPlans?.length) {
    return { exceeded: false };
  }

  const userPlan = loggedInUser.userPlans[0];

  const accessModules = userPlan.accessModules ?? {};
  const httpRequestLimit = accessModules?.APIRunner?.HttpRequest ?? 0;

  const checkHttpRequestCount = await models.ApiRequest.count({
    where: {
      deletedAt: null,
      createdBy: { [Op.in]: userIds },
      collectionId,
      isSave: true,
    },
  });

  if (
    checkHttpRequestCount >= httpRequestLimit &&
    httpRequestLimit !== "unlimited"
  ) {
    handleError(
      res,
      `According to your current plan, you can add a maximum of ${httpRequestLimit} HTTP requests per collection. Please upgrade your plan to add more HTTP requests.`,
      req.body,
      {},
      _statuscode.BAD_REQUEST,
      "Create Collection",
      { expired: true }
    );
    return { exceeded: true };
  }

  return { exceeded: false };
};

export const createApiRequest = async (
  req: Request<{}, {}, ApiRequestAttributes>,
  res: Response<CreateApiRequestResponse | ErrorResponse>
) => {
  let insertedId: number | undefined;

  try {
    const requestData = extractRequestData(req);
    const userId = req.user.id;

    const collection = await validateCollection(requestData.collectionId);
    if (!collection) {
      return handleCollectionError(res, req.body);
    }

    if (req.user.userType === USERTYPES.CLIENT_ADMIN) {
      const { exceeded } = await validateAddRequestLimit(
        +userId,
        requestData.collectionId,
        req,
        res
      );
      if (exceeded) return;
    } else if (
      req.user.userType === USERTYPES.QA ||
      req.user.userType === USERTYPES.ADMIN
    ) {
      const loggedInUser = await models.Users.findByPk(+userId, {});
      const { exceeded } = await validateAddRequestLimit(
        +loggedInUser.clientId,
        requestData.collectionId,
        req,
        res
      );
      if (exceeded) return;
    }

    const newApiRequest = await models.ApiRequest.create({
      ...requestData,
      createdBy: userId,
    });
    insertedId = newApiRequest.id;

    const { response, responseTimeMs, responseDataSize } =
      await sendHttpRequest(req, requestData, insertedId);

    return handleSuccess(
      res,
      response?.message,
      {
        status: response.status,
        api_send_requestId: insertedId,
        ...response,
        responseTimeMs,
        responseDataSize,
      },
      {},
      200,
      ""
    );
  } catch (err) {
    return handleInternalError(res, err, insertedId, req.body);
  }
};

function extractRequestData(req: Request): any {
  const {
    name,
    method,
    url,
    headers = {},
    body = {},
    collectionId,
    script = {},
  } = req.body;

  return {
    name,
    method,
    url,
    headers,
    body,
    collectionId,
    script,
  };
}

async function validateCollection(collectionId: number) {
  return await models.Collections.findOne({
    where: { id: collectionId, deletedAt: null },
  });
}

function handleCollectionError(res: Response, body: any) {
  return handleError(
    res,
    CONSTANT.COLLECTION.COLLECTION_NOT_FOUND,
    body,
    {},
    _statuscode.BAD_REQUEST,
    "Invalid Collection ID"
  );
}

async function sendHttpRequest(
  req: Request,
  requestData: any,
  insertedId: number
) {
  let filePath = "";
  let startTime: number;
  let endTime: number;
  const headers =
    typeof requestData.headers === "string"
      ? JSON.parse(requestData.headers)
      : requestData.headers;

  const axiosConfig: any = {
    method: requestData.method.toLowerCase(),
    url: requestData.url,
    headers,
  };

  try {
    if (headers["content-type"]?.startsWith("multipart/form-data")) {
      const form = await prepareFormData(req, headers);
      axiosConfig.data = form;
      axiosConfig.headers = {
        ...headers,
        ...form.getHeaders(),
      };
    } else {
      axiosConfig.data = requestData.body;
    }

    type TimedAxiosResponse<T = any> = AxiosResponse<T> & {
      responseTimeMs: number;
      responseDataSize: number;
    };

    const response: TimedAxiosResponse = await axiosInstance(axiosConfig);
    return {
      response: response.data,
      responseTimeMs: response.responseTimeMs,
      responseDataSize: response.responseDataSize,
    };
  } catch (err: any) {
    return handleHttpError(err, insertedId, startTime, endTime);
  }
}

async function prepareFormData(req: Request, headers: any) {
  const form = new FormData();
  const files = (req as any).files;

  if (files) {
    for (const key in files) {
      const fileArray = Array.isArray(files[key]) ? files[key] : [files[key]];
      for (const file of fileArray) {
        const upload = await _uploadLocal(file);
        form.append(
          key,
          fs.createReadStream(path.join(__dirname, `../temp/${upload.name}`)),
          upload.name
        );
      }
    }
  }

  const parsedBody =
    typeof req.body.body === "string"
      ? JSON.parse(req.body.body)
      : req.body.body;

  for (const key in parsedBody) {
    form.append(key, parsedBody[key]);
  }

  return form;
}

function handleHttpError(
  err: any,
  insertedId: number,
  startTime: number,
  endTime: number
) {
  const responseTimeMs = endTime - startTime;
  const statusCode = err.response?.status ?? 500;
  const payload = err.response?.data;

  const isHtml =
    typeof payload === "string" && payload.startsWith("<!DOCTYPE html>");

  const safePayload =
    typeof payload === "string" ? payload : JSON.stringify(payload ?? {});

  const responseDataSize = Buffer.byteLength(safePayload, "utf8");

  return {
    response: {
      status: statusCode,
      api_send_requestId: insertedId,
      isHtml,
      responsePayload: payload,
    },
    responseTimeMs,
    responseDataSize,
  };
}

function handleInternalError(
  res: Response,
  err: any,
  insertedId: number | undefined,
  requestBody: any
) {
  console.error("Internal Error in API Request:", err);
  return handleErrorAPIRunner(
    res,
    {
      status: _statuscode.ERROR,
      message: `${CONSTANT.INTERNAL_SERVER_ERROR} - Create API Request`,
      data: {
        api_send_requestId: insertedId ?? null,
      },
    },
    requestBody,
    {},
    _statuscode.ERROR,
    "Create API Request"
  );
}

export const updateIsSaveRequest = async (
  req: Request<{ requesId: string }, {}, ApiRequestAttributes>,
  res: Response<CreateApiRequestResponse | ErrorResponse>
) => {
  const { requesId } = req.params;
  const { isSave } = req.body;

  const checkRequest = await models.ApiRequest.findOne({
    where: {
      id: requesId,
    },
  });
  if (!checkRequest) {
    return handleError(
      res,
      CONSTANT.API.API_SEND_REQUEST_NOT_COUND,
      req.body,
      {},
      _statuscode.BAD_REQUEST,
      "Api send request not found"
    );
  }

  if (req.user.userType === USERTYPES.CLIENT_ADMIN) {
    const { exceeded } = await validateAddRequestLimit(
      +req.user.id,
      checkRequest.collectionId,
      req,
      res
    );
    if (exceeded) return;
  } else if (
    req.user.userType === USERTYPES.QA ||
    req.user.userType === USERTYPES.ADMIN
  ) {
    const loggedInUser = await models.Users.findByPk(+req.user.id, {});
    const { exceeded } = await validateAddRequestLimit(
      +loggedInUser.clientId,
      checkRequest.collectionId,
      req,
      res
    );
    if (exceeded) return;
  }

  const [affectedRows, [updatedCollection]] = await models.ApiRequest.update(
    req.body,
    {
      where: {
        id: +requesId,
        deletedAt: null,
      },
      returning: true,
    }
  );

  if (affectedRows === 0) {
    return handleError(
      res,
      CONSTANT.API.API_SEND_REQUEST_NOT_FOUND_OR_UPDATE,
      req.body,
      {},
      _statuscode.NOT_FOUND,
      "Update Failed"
    );
  }
  if (isSave === false && Object.keys(req.body).length === 1) {
    return handleSuccess(
      res,
      CONSTANT.API.API_DELETE_SUCCESS,
      checkRequest,
      {},
      _statuscode.SUCCESS,
      "Marked as deleted"
    );
  }
  return handleSuccess(
    res,
    CONSTANT.API.API_REQUEST_SAVE_SUCCESS,
    updatedCollection,
    {},
    _statuscode.SUCCESS,
    "Update Api send request"
  );
};
