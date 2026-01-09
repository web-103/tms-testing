import * as AWS from "aws-sdk";
import * as fs from "fs";
import * as path from "path";
import { AWS_CONFIG } from "./constant";

const s3 = new AWS.S3();

AWS.config.update({
  accessKeyId: process.env.AWS_ACCESS_KEY as string,
  secretAccessKey: process.env.AWS_ACCESS_SECRET as string,
});

export const s3Instance = new AWS.S3({
  apiVersion: AWS_CONFIG.apiVersion,
  signatureVersion: AWS_CONFIG.signatureVersion,
});

interface UploadResult {
  status: number;
  rese?: string;
  name?: string;
  message?: string;
  extension?: string;
  err?: any;
  error?: any;
}

export const uploadZip = async (filePath) => {
  const fileContent = fs.createReadStream(filePath);
  const timestamp = Date.now();
  const originalName = path.basename(filePath);
  const uniqueName = `${timestamp}-${originalName}`;
  const params: AWS.S3.PutObjectRequest = {
    Bucket: process.env.BUCKET_NAME as string,
    Key: `zip/${uniqueName}`,
    Body: fileContent,
    ContentType: "application/zip",
    ACL: "public-read",
  };
  try {
    const result = await s3Instance.upload(params).promise();
    console.log("✅ File uploaded successfully:", result);
    return result.Key;
  } catch (err) {
    console.error("❌ Error uploading file:", err);
    throw err;
  }
};
