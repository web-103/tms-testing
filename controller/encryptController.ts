import { handleSuccess } from "../utils/responseHandler";
import { encrypt } from "../config/encrypt";
import { CONSTANT, _statuscode } from "../utils/constant";
import { Request, Response, NextFunction } from "express";

export const encryptDetails = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const encryptedData: Record<string, string> = {};

    for (const [key, value] of Object.entries(req.body)) {
      const enc = encrypt(String(value));
      console.log(`${key} = ${enc.data}`);
      encryptedData[key] = enc.data;
    }

    return handleSuccess(
      res,
      CONSTANT.AUTH.ENCRYPED_DETAILS,
      encryptedData,
      {},
      _statuscode.CREATED,
      "Encrypt Values"
    );
  } catch (error) {
    next(error);
  }
};
