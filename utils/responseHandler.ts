import { ErrorData } from "../interfaces/common";
import { _statuscode } from "./helper";
import { Response } from "express";

export const _success = (
  res: Response,
  message: any = "Data Fetched Successfully.",
  status: number = _statuscode.SUCCESS,
  data: any = {},
  options: any = {}
): any => {
  const response = {
    ...(typeof message === "object" ? message : { message }),
    data,
    options,
  };
  return res.status(status).json({
    status,
    success: true,
    ...response,
  });
};

export const _error = (
  res: Response,
  message: string | object = "Internal Server Error",
  status: number = _statuscode.SERVER_ERROR,
  data: object = {}
): any => {
  const response = {
    ...(typeof message === "object" ? message : { message }),
    data: data,
  };
  return res.status(status).json({ status: status, success: false, response });
};

/**
 * Handles error responses and logs them
 * @param {Object} res - Express response object
 * @param {String} errorKey - Error message key for i18n
 * @param {Object} reqBody - Request body for logging
 * @return {Object} - Error response with corresponding message
 */
export const handleErrorAPIRunner = async (
  res: Response,
  error: string | { status?: number; message?: string; data?: any },
  reqBody: any,
  apiLogsObject: any,
  statusCode: number,
  module: string
) => {
  try {
    const isHtml =
      typeof error === "string" && error.trim().startsWith("<!DOCTYPE html");

    if (isHtml) {
      return res.status(statusCode).send(error); 
    }

    // Ensure object error structure
    const errorResponse =
      typeof error === "object"
        ? {
            status: error.status ?? statusCode,
            success: false,
            message: error.message ?? "An error occurred",
            data: error.data ?? {},
          }
        : {
            status: statusCode,
            success: false,
            message: error,
            data: {},
          };

    return res.status(errorResponse.status).json(errorResponse);
  } catch (err) {
    console.error("error in handleErrorAPIRunner", err);
    return res.status(500).send("Internal Server Error");
  }
};

/**
 * Handles error responses and logs them
 * @param {Object} res - Express response object
 * @param {String} errorKey - Error message key for i18n
 * @param {Object} reqBody - Request body for logging
 * @return {Object} - Error response with corresponding message
 */
export const handleError = async (
  res: Response,
  errorKey: string | ErrorData,
  reqBody: any,
  apiLogsObject: any,
  statusCode: number,
  module: string,
  data?: any
) => {
  try {
    const errorMessage = errorKey;
    return _error(res, errorMessage, statusCode, data);
  } catch (error) {
    console.log("error  ", error);
  }
};

/**
 * Handles successful login responses and logs them
 * @param {Object} res - Express response object
 * @param {String} successKey - Success message key for i18n
 * @param {Object} user - User details
 * @param {String} token - JWT token
 * @return {Object} - Success response with token and user details
 */

export const handleSuccess = async (
  res: Response,
  successKey: string,
  data: any,
  apiLogsObject: any,
  statusCode,
  moduleName?: string
) => {
  const successMessage = successKey;
  apiLogsObject.responseType = "success";
  apiLogsObject.bodyData = JSON.stringify(data) as any;
  return _success(res, successMessage, statusCode, data);
};
