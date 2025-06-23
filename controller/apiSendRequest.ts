import { Request, Response } from "express";
import models from "../models";
import { ApiRequestAttributes } from "../interfaces/apiRequest";
import {
  handleError,
  handleErrorAPIRunner,
  handleSuccess,
} from "../utils/responseHandler";
import { _statuscode, CONSTANT } from "../utils/constant";
import axios from "axios";
import FormData from "form-data";
import fs from "fs";
import path from "path";
import { _uploadLocal } from "./../utils/fileUpload";

export const createApiRequest = async (
  req: Request<{}, {}, ApiRequestAttributes>,
  res: Response
) => {
  let insertedId;

  try {
    const {
      name,
      method,
      url,
      headers = {},
      body = {},
      collectionId,
      script = {},
    } = req.body;

    const userId = req.user.id;

    // Check if collection exists
    const collection = await models.Collections.findOne({
      where: {
        id: collectionId,
        deletedAt: null,
      },
    });

    if (!collection) {
      return handleError(
        res,
        "Collection not found",
        req.body,
        {},
        _statuscode.BAD_REQUEST,
        "Invalid Collection ID"
      );
    }
    const newApiRequest = await models.ApiRequest.create({
      name,
      method,
      url,
      headers,
      body,
      collectionId,
      createdBy: userId,
      script,
    });

    insertedId = newApiRequest.id;
    let filePath = "";
    let startTime;
    let endTime;
    // Create API Request
    try {
      let axiosConfig: any = {
        method: method.toLowerCase(),
        url,
        headers:
          typeof headers === "string" ? JSON.parse(headers as any) : headers,
      };

      let axiosResponse;
      let parsedBody: Record<string, any> = {};
      const checkType =
        typeof headers === "string" ? JSON.parse(headers as any) : headers;
      if (checkType["content-type"]?.startsWith("multipart/form-data")) {
        const form = new FormData();
        const files = (req as any).files;
        if (files) {
          for (const key in files) {
            const fileOrFiles = files[key];

            // Normalize to array
            const fileArray = Array.isArray(fileOrFiles)
              ? fileOrFiles
              : [fileOrFiles];

            for (const file of fileArray) {
              // Upload the file and get back renamed info
              const upload = await _uploadLocal(file);
              filePath = path.join(__dirname, `../temp/${upload.name}`);
              // Append dynamic key and stream from actual saved file path
              form.append(
                key,
                fs.createReadStream(
                  path.join(__dirname, `../temp/${upload.name}`)
                ),
                upload.name
              );
            }
          }
        }
        if (req.body.body) {
          parsedBody =
            typeof req.body.body === "string"
              ? JSON.parse(req.body.body)
              : req.body.body;

          for (const key in parsedBody) {
            if (Object.hasOwn(parsedBody, key)) {
              form.append(key, parsedBody[key]);
            }
          }
        }
        axiosConfig.headers = {
          "Content-Type": "multipart/form-data",
          ...axiosConfig.headers,
        };
        axiosConfig.data = form;
        startTime = Date.now();
        axiosResponse = await axios(axiosConfig);
        endTime = Date.now();

        fs.unlink(filePath, (err) => {
          if (err) {
            console.error("Failed to delete file:", filePath, err);
          } else {
            console.log("Deleted temp file:", filePath);
          }
        });
      } else {
        // Default JSON body
        axiosConfig.data = body;
        startTime = Date.now();
        axiosResponse = await axios(axiosConfig);
        endTime = Date.now();
      }
      // 🔥 Send the request
      const responseTimeMs = endTime - startTime;
      const responseDataSize = Buffer.byteLength(
        JSON.stringify({
          api_send_requestId: insertedId,
          ...axiosResponse.data,
        }),
        "utf8"
      );
      return handleSuccess(
        res,
        axiosResponse.data.message,
        {
          status: axiosResponse.status,
          api_send_requestId: insertedId,
          ...axiosResponse.data,
          responseTimeMs,
          responseDataSize,
        },
        {},
        200,
        ""
      );
    } catch (err: any) {
      if (filePath) {
        fs.unlink(filePath, (err) => {
          if (err) {
            console.error("Failed to delete file:", filePath, err);
          } else {
            console.log("Deleted temp file:", filePath);
          }
        });
      }
      const responseTimeMs = endTime - startTime;
      const responseDataSize = Buffer.byteLength(
        JSON.stringify(err.response.data.response ?? err.response.data),
        "utf8"
      );

      const isHtml =
        typeof err.response?.data === "string" &&
        err.response?.data.startsWith("<!DOCTYPE html");

      const responsePayload = isHtml
        ? err.response?.data // send raw HTML
        : err.response?.data?.response ?? err.response?.data ?? {};

      // Check if status is 401 or 404
      const statusCode = err.response?.data?.status ?? err.response?.status;
      if (statusCode === 401 || statusCode === 404) {
        return handleErrorAPIRunner(
          res,
          {
            status: statusCode,
            responseTimeMs,
            responseDataSize,
            api_send_requestId: insertedId,
            isHtml,
            responsePayload,
            ...(err.response?.data?.response ?? err.response?.data),
            data: {
              ...(err.response?.data?.response?.data ??
                err.response?.data?.data),
              api_send_requestId: insertedId, 
            },
          },
          err.response?.data?.response ?? err.response?.data,
          "",
          200,
          ""
        );
      }

      return handleErrorAPIRunner(
        res,
        {
          status: err.response?.data?.status ?? err.response?.status,
          responseTimeMs,
          responseDataSize,
          api_send_requestId: insertedId,
          isHtml,
          responsePayload,
          ...(err.response?.data?.response ?? err.response?.data),
        },
        err.response?.data?.response ?? err.response?.data,
        "",
        200,
        ""
      );
    }
  } catch (err) {
    console.error("something went Wrong While Making API send Request", err);
    return handleErrorAPIRunner(
      res,
      {
        status: _statuscode.ERROR,
        message: `${CONSTANT.INTERNAL_SERVER_ERROR} - Create API Request`,
        data: {
          api_send_requestId: insertedId ?? null,
        },
      },
      req.body,
      {},
      _statuscode.ERROR,
      "Create API Request"
    );
  }
};

export const updateIsSaveRequest = async (
  req: Request<{ requesId: string }, {}, ApiRequestAttributes>,
  res: Response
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
      "Api send request not found",
      req.body,
      {},
      _statuscode.BAD_REQUEST,
      "Api send request not found"
    );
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
      "Api send request not found or not updated",
      req.body,
      {},
      _statuscode.NOT_FOUND,
      "Update Failed"
    );
  }
  if (isSave === false && Object.keys(req.body).length === 1) {
    return handleSuccess(
      res,
      "API deleted successfully",
      checkRequest,
      {},
      _statuscode.SUCCESS,
      "Marked as deleted"
    );
  }
  return handleSuccess(
    res,
    "API request saved successfully",
    updatedCollection,
    {},
    _statuscode.CREATED,
    "Update Api send request"
  );
};
