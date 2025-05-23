// External dependencies
import * as ejs from "ejs";
import * as path from "path";
import { generateRandomToken } from "../utils/helper";
import { mails, mailsSubject } from "./emailTemplate";
import { USERTYPES } from "../utils/constant";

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
  subject: string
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
          from: process.env.MAIL_USERNAME,
          subject: subject,
          html: htmlContent,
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

export const sendVerificationEmail = async (user: any) => {
  // Generate email confirmation token & expiry
  const confirmEmailToken = generateRandomToken();

  const verificationTokenExpiryHours = parseInt(
    process.env.SIGNUP_VERFICATION_TOKEN_VERIFICATION_EXPIRY || "24",
    10
  );
  const tokenExpiry = new Date();

  tokenExpiry.setHours(tokenExpiry.getHours() + verificationTokenExpiryHours);
  const confirmationLink = `${process.env.FRONTED_BASE_URL}/verify-email/${confirmEmailToken}`;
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
