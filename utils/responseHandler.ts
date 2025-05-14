import i18n from "i18n";
import { _statuscode } from "./helper";

interface ResponseObject {
  status: any;
  data: any;
  message: string;
  options?: any;
}

export const _success = (
  res: ResponseObject | any,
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

  res.data = response;

  return res.status(status).json({
    status,
    success: true,
    ...response,
  });
};

export const _error = (
  res: ResponseObject | any,
  message: string | object = "Internal Server Error",
  status: number = _statuscode.SERVER_ERROR,
  data: object = {}
): any => {
  const response = {
    ...(typeof message === "object" ? message : { message }),
    data: data,
  };
  res.data = response;
  return res.status(status).json({ status: status, success: false, response });
};

/**
 * Handles error responses and logs them
 * @param {Object} res - Express response object
 * @param {String} errorKey - Error message key for i18n
 * @param {Object} reqBody - Request body for logging
 * @return {Object} - Error response with corresponding message
 */
export const handleError = async (
  res: Response | any,
  errorKey: string | any,
  reqBody: any,
  apiLogsObject: any,
  statusCode: number,
  module: string
) => {
  try {
    const errorMessage = errorKey;

    return _error(res, errorMessage, statusCode);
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
  res: Response | any,
  successKey: string,
  data: any,
  apiLogsObject: any,
  statusCode,
  moduleName?: string
) => {
  // const successMessage = (i18n.__(successKey) as any).message;
  const successMessage = successKey;
  apiLogsObject.responseType = "success";
  apiLogsObject.bodyData = JSON.stringify(data) as any;
  return _success(res, successMessage, statusCode, data);
};
