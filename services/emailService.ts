// External dependencies
import * as ejs from "ejs";
import * as path from "path";
import { generateRandomToken, getFEUrl } from "../utils/helper";
import { mails, mailsSubject } from "./emailTemplate";
import fs from "fs";

interface EmailResponse {
  status: number;
  message: string;
}

interface UserData {
  email: string;
  // Add other properties of userData as needed
  userName?: string;
  CompanyName?: string;
  RejectionReason?: string;
  SuspensionReason?: string;
  SupportEmail?: string;
  vendorName?: string;
}

export const sendEmail = async (
  mailContent: string,
  userData: any,
  subject: string,
  attachments: { filename: string; path: string }[] = []
): Promise<EmailResponse> => {
  try {
    let content = await formatEmail(mailContent, userData);

    const htmlContent = await ejs.renderFile(
      path.resolve(__dirname, "../views/emails/general_email.ejs"),
      { content: content }
    );

    return new Promise((resolve, reject) => {
      (global as any).transporter.sendMail(
        {
          to: userData.email,
          from: process.env.EMAIL_FROM_ADDRESS,
          subject: subject,
          html: htmlContent,
          attachments: attachments,
        },
        (error, info) => {
          if (error) {
            console.error("Email sending error:", error);
            resolve({
              status: 0,
              message: error.message ?? "Failed to  email",
            });
          } else {
            resolve({
              status: 1,
              message: info.messageId,
            });
            console.log(`Email sent to: ${userData.email}`);
          }
        }
      );
    });
  } catch (err) {
    const errorMessage = (err as Error).message || "Unexpected error occurred";

    console.error("Error during email sending:", err);
    return {
      status: 0,
      message: errorMessage,
    };
  }
};

export const formatEmail = async (
  emailContent: string,
  data: Record<string, any>
): Promise<string> => {
  const rex = /{{(.*?)}}/g;
  let key;
  if ("object" in data) {
    data = data.object;
  }
  let tempEmailContent = emailContent;

  while ((key = rex.exec(emailContent))) {
    let tempVar = "";
    if (Array.isArray(data[key[1]])) {
      tempVar = data[key[1]]
        .map((each: any) => JSON.stringify(each))
        .join("<br>");
    } else {
      tempVar = data[key[1].trim()];
    }
    tempEmailContent = tempEmailContent.replace(
      key[0],
      data[key[1].trim()] ? tempVar : ""
    );
  }

  return tempEmailContent;
};

export const sendVerificationEmail = async (user: any, req: any) => {
  // Generate email confirmation token & expiry
  const confirmEmailToken = generateRandomToken();

  const verificationTokenExpiryHours = parseInt(
    process.env.SIGNUP_VERFICATION_TOKEN_VERIFICATION_EXPIRY || "24",
    10
  );
  const tokenExpiry = new Date();

  const feUrl = getFEUrl(req);
  tokenExpiry.setHours(tokenExpiry.getHours() + verificationTokenExpiryHours);
  const confirmationLink = `${feUrl}/verify-email/${confirmEmailToken}`;
  sendEmail(
    mails.VERIFY_EMAIL,
    {
      firstname: user.firstName,
      verify_link: confirmationLink,
      email: user.email,
    },
    mailsSubject.VERIFY_MAIL
  );

  return {
    confirmEmailToken,
    verificationTokenExpiryHours: tokenExpiry,
  };
};

export const sendUIAutomationTestResult = async (
  userData: any,
  subject: string,
  attachmentFilePath?: string
): Promise<EmailResponse> => {
  try {
    const attachments = [];

    if (attachmentFilePath) {
      const absolutePath = path.resolve(attachmentFilePath);

      if (fs.existsSync(absolutePath)) {
        const fileContent = fs.readFileSync(absolutePath, {
          encoding: "utf-8",
        });

        if (!fileContent.trim()) {
          console.warn("Warning: Attachment file is empty.");
        }

        attachments.push({
          filename: "playwright-report.zip",
          path: attachmentFilePath,
          contentType: "application/zip",
        });
      } else {
        console.error("Attachment file not found:", absolutePath);
      }
    }

    return new Promise((resolve) => {
      (global as any).transporter.sendMail(
        {
          to: userData.email,
          from: process.env.EMAIL_FROM_ADDRESS,
          subject: subject,
          html: `
      <div style="font-family: Arial, sans-serif; padding: 16px; color: #333;">
        <h2 style="color: #4CAF50;">UI Automation Test Report</h2>
        <p>Dear ${userData.firstName || "User"},</p>

        <p>Your requested <strong>UI automation test</strong> has been executed successfully.</p>

        <p>Please find the detailed <strong>test report</strong> attached with this email.</p>

        <hr style="margin: 20px 0; border: none; border-top: 1px solid #eee;" />

        <p>If you have any questions or need further assistance, feel free to reach out to the QA team.</p>

        <p style="margin-top: 32px;">Regards,<br />
        UI Automation System</p>
      </div>
    `,
          attachments: attachments,
        },
        (error, info) => {
          if (error) {
            console.error("Email sending error:", error);
            resolve({
              status: 0,
              message: error.message ?? "Failed to email",
            });
          } else {
            console.log(`Email sent to: ${userData.email}`);
            resolve({
              status: 1,
              message: info.messageId,
            });
          }
        }
      );
    });
  } catch (err) {
    const errorMessage = (err as Error).message || "Unexpected error occurred";
    console.error("Error during email sending:", err);
    return {
      status: 0,
      message: errorMessage,
    };
  }
};

export const sendAPITestReport = async (
  userData: any,
  subject: string,
  s3FileUrl: string
): Promise<EmailResponse> => {
  try {
    return new Promise((resolve) => {
      (global as any).transporter.sendMail(
        {
          to: userData.email,
          from: process.env.EMAIL_FROM_ADDRESS,
          subject: subject,
          html: `
      <div style="font-family: Arial, sans-serif; padding: 16px; color: #333;">
        <p>Attached is the Postman test run report.</p>

        <p><a href="${s3FileUrl}" target="_blank" style="color: #1E90FF;">Download Postman Test Report</a></p>

        <hr style="margin: 20px 0; border: none; border-top: 1px solid #eee;" />
      </div>
    `,
        },
        (error, info) => {
          if (error) {
            console.error("Email sending error:", error);
            resolve({
              status: 0,
              message: error.message ?? "Failed to email",
            });
          } else {
            console.log(`Email sent to: ${userData.email}`);
            resolve({
              status: 1,
              message: info.messageId,
            });
          }
        }
      );
    });
  } catch (err) {
    const errorMessage = (err as Error).message || "Unexpected error occurred";
    console.error("Error during email sending:", err);
    return {
      status: 0,
      message: errorMessage,
    };
  }
};
