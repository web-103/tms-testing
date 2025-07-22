import { Request, Response } from "express";
import { handleError, handleSuccess } from "../utils/responseHandler";
import { AUTH } from "../utils/constant";
import { _statuscode } from "../utils/helper";

export const createCiCdPipeline = async (req: Request, res: Response) => {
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
