import {
  CONSTANT,
} from "./../utils/constant";
import {
  _statuscode,
} from "./../utils/helper";
import { UploadedFile } from "express-fileupload";
import { _upload } from "../utils/fileUpload";

export const handleHistoryAttachments = async (
  files: UploadedFile | UploadedFile[] | undefined
): Promise<string[]> => {
  const attachmentNames: string[] = [];

  if (!files) return attachmentNames;

  let fileArray: UploadedFile[] = [];
  if (Array.isArray(files)) {
    fileArray = files;
  } else if (files) {
    fileArray = [files];
  }

  const allowedTypes = CONSTANT.TEST_CASE.ALLOWED_FILE_TYPES;
  const maxSize = 100 * 1024 * 1024;

  for (const file of fileArray) {
    if (!allowedTypes.includes(file.mimetype)) continue;
    if (file.size > maxSize) continue;

    const result = await _upload(file);
    if (result.status === 1) {
      attachmentNames.push(result.name);
    } else {
      console.error("Upload failed:", result.err);
    }
  }

  return attachmentNames;
};
