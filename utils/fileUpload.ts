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
  signatureVersion: AWS_CONFIG.signatureVersion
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

export const _upload = async (filePath: any): Promise<UploadResult> => {
  try {
    const fileName = Math.floor(
      1000000000 + Math.random() * 9000000000
    ).toString();
    const sampleFile = filePath;

    // Check if the file size exceeds the maximum allowed size
    if (sampleFile.size > Number(process.env.MAX_FILE_SIZE) * 1024 * 1024) {
      return {
        status: 0,
        message: `Max file size is ${process.env.MAX_FILE_SIZE} MB`,
      };
    }

    // Determine the file extension from the MIME type
    const fileExtension = sampleFile.mimetype;
    const extension = sampleFile.mimetype.split("/")[1];

    // Create a temporary directory path for file storage
    const imagePath = path.join(__dirname, `../temp_upload`);
    fs.mkdirSync(imagePath, { recursive: true });

    if (process.env.NODE_ENV === "development") {
      // Development environment: Save file locally
      const localFilePath = path.join(
        __dirname,
        `../temp/${fileName}.${extension}`
      );

      return new Promise<UploadResult>((resolve) => {
        sampleFile.mv(localFilePath, (err: any) => {
          if (err) {
            console.log("Error moving file:", err);
            resolve({
              status: 0,
              rese: `${process.env.URL}/${fileName}.${extension}`,
              name: `${fileName}.${extension}`,
              extension: fileExtension,
            });
          } else {
            resolve({
              status: 1,
              rese: `${process.env.URL}/${fileName}.${extension}`,
              name: `${fileName}.${extension}`,
              extension: fileExtension,
            });
          }
        });
      });
    } else {
      // Production environment: Upload file to AWS S3
      return new Promise<UploadResult>((resolve) => {
        fs.readFile(sampleFile.tempFilePath, (err, data) => {
          if (err) {
            console.log("Error reading file:", err);
            resolve({
              status: 0,
              err: err,
            });
          } else {
            const s3Params = {
              Bucket: process.env.BUCKET_NAME as string,
              Key: `${process.env.AWS_STORAGE_KEY}/${fileName}.${extension}`,
              Body: data,
              ContentType: sampleFile.mimetype,
              ACL: 'public-read',
            };

            s3Instance.putObject(s3Params, (err, rese) => {
              console.log("S3 upload result:", err, rese);
              if (err) {
                resolve({
                  status: 0,
                  err: err,
                });
              } else {
                resolve({
                  status: 1,
                  rese: `${process.env.AWS_S3_URL}/profile/${fileName}.${extension}`,
                  name: `${fileName}.${extension}`,
                  extension: fileExtension,
                });
              }
            });
          }
        });
      });
    }
  } catch (error) {
    console.log("Error in upload function:", error);
    return {
      status: 0,
      error: error,
    };
  }
};

export const _uploadLocal = async (filePath: any): Promise<UploadResult> => {
  try {
    const fileName = Math.floor(
      1000000000 + Math.random() * 9000000000
    ).toString();
    const sampleFile = filePath;

    // Check if the file size exceeds the maximum allowed size
    if (sampleFile.size > Number(process.env.MAX_FILE_SIZE) * 1024 * 1024) {
      return {
        status: 0,
        message: `Max file size is ${process.env.MAX_FILE_SIZE} MB`,
      };
    }

    // Determine the file extension from the MIME type
    const fileExtension = sampleFile.mimetype;
    const extension = sampleFile.mimetype.split("/")[1];

    // Create a temporary directory path for file storage
    const imagePath = path.join(__dirname, `../temp_upload`);
    fs.mkdirSync(imagePath, { recursive: true });

    // Development environment: Save file locally
    const localFilePath = path.join(
      __dirname,
      `../temp/${fileName}.${extension}`
    );

    return new Promise<UploadResult>((resolve) => {
      sampleFile.mv(localFilePath, (err: any) => {
        if (err) {
          console.log("Error moving file:", err);
          resolve({
            status: 0,
            rese: `${process.env.URL}/${fileName}.${extension}`,
            name: `${fileName}.${extension}`,
            extension: fileExtension,
          });
        } else {
          resolve({
            status: 1,
            rese: `${process.env.URL}/${fileName}.${extension}`,
            name: `${fileName}.${extension}`,
            extension: fileExtension,
          });
        }
      });
    });
  } catch (error) {
    console.log("Error in upload function:", error);
    return {
      status: 0,
      error: error,
    };
  }
};

export const uploadZip = async (filePath) => {
  const fileContent = fs.createReadStream(filePath);
  const timestamp = Date.now(); // e.g., 1692967393000
  const originalName = path.basename(filePath); // myfile.zip
  const uniqueName = `${timestamp}-${originalName}`;
  const params: AWS.S3.PutObjectRequest = {
    Bucket: process.env.BUCKET_NAME as string,
    Key: `zip/${uniqueName}`, // e.g., uploads/myfile.zip
    Body: fileContent,
    ContentType: "application/zip",
    ACL: 'public-read',
  };
  try {
    const result = await s3Instance.upload(params).promise();
    console.log("✅ File uploaded successfully:", result);
    return result.Key;
  }
  catch (err) {
    console.error("❌ Error uploading file:", err);
    throw err;
  }
}
