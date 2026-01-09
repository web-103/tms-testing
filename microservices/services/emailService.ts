import * as path from "path";
import fs from "fs";

interface EmailResponse {
  status: number;
  message: string;
}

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
