import dotenv from "dotenv";

import * as aesjs from "aes-js";
import path from "path";

dotenv.config({ path: path.resolve(__dirname, "../.env") });
interface Response {
  status: number;
  message: string;
  data: string;
}

export const encrypt = (text: string): Response => {
  try {
    const key: number[] = process.env.SECRET_KEY ? JSON.parse(process.env.SECRET_KEY) : [];
    const iv: number[] = process.env.SECRET_IV ? JSON.parse(process.env.SECRET_IV) : [];

    const textBytes = aesjs.utils.utf8.toBytes(text);
    const aesOfb = new aesjs.ModeOfOperation.ofb(key, iv);
    const encryptedBytes = aesOfb.encrypt(textBytes);
    const encryptedHex = aesjs.utils.hex.fromBytes(encryptedBytes);

    return {
      status: 1,
      message: "",
      data: encryptedHex,
    };
  } catch (error: any) {
    console.error("Encryption error:", error);
    return {
      status: 0,
      message: error.message || "Unknown error",
      data: "",
    };
  }
};
