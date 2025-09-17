import { FONT_FAMILY } from "../utils/constant";

export const mails = {
  FORGOT_PASSWORD: `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <title>Reset Your Password</title>
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  </head>
  <body style="margin: 0; padding: 0; background-color: #f4f6f8; font-family: ${FONT_FAMILY}; color: #333;">
    <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%">
      <tr>
        <td align="center" style="padding: 40px 20px;">
          <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="max-width: 700px; background-color: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 10px rgba(0, 0, 0, 0.05);">
            <tr>
              <td style="padding: 32px 24px 0px 24px;">
                <p style="font-size: 14pt; line-height: 1.6; margin: 0 0 16px;">
                  <strong>Hello {{firstname}},</strong>
                </p>
                <p style="font-size: 13pt; line-height: 1.6; margin: 0 0 16px;">
                  We’ve received your request to reset the password associated with your <strong>TMS ONE</strong> account.
                </p>
                <p style="font-size: 13pt; line-height: 1.6; margin: 0 0 24px;">
                  To proceed securely, please click the button below to reset your password:
                </p>
                <div style="text-align: center; margin: 30px 0;">
                  <a
                    href="{{tokenMail}}"
                    style="
                      background-color: #0078d4;
                      color: #fff;
                      text-decoration: none;
                      padding: 10px 15px;
                      border-radius: 50px;
                      font-size: 12pt;
                      font-weight: 600;
                      display: inline-block;
                      transition: background-color 0.3s ease;
                      box-shadow: 0 2px 6px rgba(22, 119, 255, 0.3);
                    "
                  >
                    Reset My Password
                  </a>
                </div>
                <p style="font-size: 13pt; line-height: 1.6; margin: 0 0 16px; font-style: italic;">
                  For security purposes, this link will expire 24 hours after being issued.
                </p>
                <p style="font-size: 13pt; line-height: 1.6; margin: 0 0 16px;">
                  If you did not request this reset or experience any issues, please contact our support team immediately at
                  <a href="mailto:support@tmsone.app" style="font-weight: bold;
  text-decoration: underline; color: #0078d4;">support@tmsone.app</a>.
                </p>
                <p style="font-size: 13pt; line-height: 1.6; margin: 0;">
                  We’re here to help should you require any further assistance.
                </p>
                <p style="font-size: 13pt; line-height: 1.6; margin: 12px 0 0;">
                  Best regards,<br />
                  <strong>The TMS ONE Team</strong> – Powered by <strong>IHOQ</strong>
                </p>
                  <p style="font-size: 13pt; line-height: 1.6; margin: 0;">
                     🌐 <a href="https://www.testmanagementsuite.com" style="color: #0078d4; text-decoration: none;">www.testmanagementsuite.com</a> |
                ✉️ <a href="mailto:support@tmsone.app" style="color: #0078d4; text-decoration: none;">support@tmsone.app</a>
                <br /><br />
                </p>
              </td>
            </tr>
            <tr>
              <td align="center">
                <span style=" padding: 16px; border-top: 2px solid #88888863; display: block; font-size: 11px;  line-height: 1.4; max-width: 640px; margin: 0 auto;">
                 This message, including any attachments, is confidential and intended solely for the use of the individual or entity it addresses. If you are not the intended recipient, please delete this email and notify the sender immediately. Unauthorised distribution, disclosure, or copying of this communication is strictly prohibited.
                </span>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`, // unchanged

  VERIFY_EMAIL: `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <title>Verify Your Email</title>
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  </head>
  <body style="margin: 0; padding: 0; background-color: #f4f6f8; font-family: ${FONT_FAMILY}; color: #333;">
    <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%">
      <tr>
        <td align="center" style="padding: 40px 20px;">
          <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="max-width: 700px; background-color: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 10px rgba(0, 0, 0, 0.05);">
            <tr>
              <td style="padding: 32px 24px 0px 24px;">
                <p style="font-size: 14pt; line-height: 1.6; margin: 0 0 16px;">
                  <strong>Hello {{firstname}},</strong>
                </p>
                <p style="font-size: 13pt; line-height: 1.6; margin: 0 0 16px;">
                  Thank you for signing up to <strong style="color: #000;">TMS ONE</strong> – your intelligent Test Management Suite.
                </p>
                <p style="font-size: 13pt; line-height: 1.6; margin: 0 0 24px;">
                  To get started, please verify your email address by clicking the button below:
                </p>
                <div style="text-align: center; margin: 30px 0;">
                  <a
                    href="{{verify_link}}"
                    style="
                      background-color: #0078d4;
                      color: #fff;
                      text-decoration: none;
                      padding: 10px 15px;
                      border-radius: 50px;
                      font-size: 12pt;
                      font-weight: 600;
                      display: inline-block;
                      transition: background-color 0.3s ease;
                      box-shadow: 0 2px 6px rgba(22, 119, 255, 0.3);
                    "
                  >
                    Verify Email
                  </a>
                </div>
                <p style="font-size: 13pt; line-height: 1.6; margin: 0 0 8px;">
                  If the button above doesn’t work, copy and paste this link into your browser:
                </p>
                <p style="font-size: 13pt; line-height: 1.6; color: #0078d4; word-break: break-all; margin: 0 0 16px;">
                  {{verify_link}}
                </p>
                <p style="font-size: 13pt; line-height: 1.6; margin: 0 0 16px;">
                  If you did not sign up for TMS ONE, you can safely ignore this email.
                </p>
                <p style="font-size: 13pt; line-height: 1.6; margin: 12px 0 0;">
                  Welcome aboard,<br />
                  <strong>The TMS ONE Team</strong> – Powered by <strong>IHOQ</strong>
                </p>
                <p style="font-size: 13pt; line-height: 1.6; margin: 0;">
                  🌐 <a href="https://www.testmanagementsuite.com" style="color: #0078d4; text-decoration: none;">www.testmanagementsuite.com</a> |
                  ✉️ <a href="mailto:support@tmsone.app" style="color: #0078d4; text-decoration: none;">support@tmsone.app</a>
                  <br /><br />
                </p>
              </td>
            </tr>
            <tr>
              <td align="center">
                <span style=" padding: 16px; border-top: 2px solid #88888863; display: block; font-size: 11px; line-height: 1.4; max-width: 640px; margin: 0 auto;">
                 This message, including any attachments, is confidential and intended solely for the use of the individual or entity it addresses. If you are not the intended recipient, please delete this email and notify the sender immediately. Unauthorised distribution, disclosure, or copying of this communication is strictly prohibited.
                </span>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`,

  SET_PASSWORD: `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <title>You're Invited to TMS One</title>
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  </head>
  <body style="margin: 0; padding: 0; background-color: #f4f6f8; font-family: ${FONT_FAMILY}; color: #333;">
    <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%">
      <tr>
        <td align="center" style="padding: 40px 20px;">
          <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="max-width: 700px; background-color: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 10px rgba(0, 0, 0, 0.05);">
            <tr>
              <td style="padding: 32px 24px 0px 24px;">
                <h2 style="font-size: 20pt; margin-top: 0; margin-bottom: 16px;">You're Invited to TMS One</h2>
                <p style="font-size: 14pt; line-height: 1.6; margin: 0 0 16px;">
                  <strong>Hello {{firstname}},</strong>
                </p>
                <p style="font-size: 13pt; line-height: 1.6; margin: 0 0 16px;">
                  You've been invited to join <strong>TMS One</strong>. We've created your account and set a temporary password for you.
                </p>
                <p style="font-size: 13pt; line-height: 1.6; margin: 0 0 16px;">
                  <strong>Your Temporary Password:</strong><br />
                  <span style="font-family: 'Cascadia Mono', monospace; font-size: 13pt; background: #f0f0f0; padding: 6px 10px; border-radius: 6px; display: inline-block; margin-top: 6px;">
                    {{tempPassword}}
                  </span>
                </p>
                <p style="font-size: 13pt; line-height: 1.6; margin: 0 0 24px;">
                  To get started, please click the button below to set your own password:
                </p>
                <div style="text-align: center; margin: 30px 0;">
                  <a
                    href="{{verify_link}}"
                    style="
                      background-color: #0078d4;
                      color: #fff;
                      text-decoration: none;
                      padding: 10px 15px;
                      border-radius: 50px;
                      font-size: 12pt;
                      font-weight: 600;
                      display: inline-block;
                      transition: background-color 0.3s ease;
                      box-shadow: 0 2px 6px rgba(22, 119, 255, 0.3);
                    "
                  >
                    Set My Password
                  </a>
                </div>
                <p style="font-size: 13pt; line-height: 1.6; margin: 0 0 16px;">
                  For security reasons, this link will expire in 24 hours.
                </p>
                <p style="font-size: 13pt; line-height: 1.6; margin: 0 0 16px;">
                  If you have any questions or need help, please reach out to our support team at
                  <a href="mailto:support@tmsone.app" style="color: #0078d4; font-weight: 500; text-decoration: underline;">support@tmsone.app</a>.
                </p>
                <p style="font-size: 13pt; line-height: 1.6; margin: 0;">
                  We're excited to have you on board!
                </p>
                <p style="font-size: 13pt; line-height: 1.6; margin: 12px 0 0;">
                  Best regards,<br />
                  <strong>The TMS ONE Team</strong>
                </p>
                <p style="font-size: 13pt; line-height: 1.6; margin: 0;">
                  🌐 <a href="https://www.testmanagementsuite.com" style="color: #0078d4; text-decoration: none;">www.testmanagementsuite.com</a> |
                  ✉️ <a href="mailto:support@tmsone.app" style="color: #0078d4; text-decoration: none;">support@tmsone.app</a>
                  <br /><br />
                </p>
              </td>
            </tr>
            <tr>
              <td align="center">
                <span style=" padding: 16px; border-top: 2px solid #88888863; display: block; font-size: 11px; line-height: 1.4; max-width: 640px; margin: 0 auto;">
                  This message, including any attachments, is confidential and intended solely for the use of the individual or entity it addresses. If you are not the intended recipient, please delete this email and notify the sender immediately. Unauthorised distribution, disclosure, or copying of this communication is strictly prohibited.
                </span>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`,

  USER_INVITE: `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <title>Create Your Account</title>
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  </head>
  <body style="margin: 0; padding: 0; background-color: #f4f6f8; font-family: ${FONT_FAMILY}; color: #333;">
    <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%">
      <tr>
        <td align="center" style="padding: 40px 20px;">
          <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="max-width: 750px; background-color: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 10px rgba(0, 0, 0, 0.05);">
            <tr>
              <td style="padding: 32px 24px 0px 24px;">
                <p style="font-size: 14pt; line-height: 1.6; margin: 0 0 16px;">
                  <strong>Hello {{firstname}},</strong>
                </p>
                <p style="font-size: 13pt; line-height: 1.6; margin: 0 0 16px;">
                  We're excited to invite you to create your account on <strong style="color: #000;">TMS ONE</strong> — our intelligent Test Management Suite.
                </p>
                <p style="font-size: 13pt; line-height: 1.6; margin: 0 0 16px;">
                  With TMS ONE, you’ll be able to:
                </p>
                <ul style="font-size: 13pt; line-height: 1.6; margin: 0 0 24px; padding-left: 20px;">
                  <li>Generate test cases using AI</li>
                  <li>Organise tests by modules and suites</li>
                  <li>Execute, track, and report on test runs</li>
                  <li>Manage everything from a single, intuitive platform</li>
                </ul>
                <p style="font-size: 13pt; line-height: 1.6; margin: 0 0 24px;">
                  To get started, simply click the button below to create your account:
                </p>
                <div style="text-align: center; margin: 30px 0;">
                  <a
                    href="{{verify_link}}"
                    style="
                      background-color: #0078d4;
                      color: #fff;
                      text-decoration: none;
                      padding: 10px 15px;
                      border-radius: 50px;
                      font-size: 12pt;
                      font-weight: 600;
                      display: inline-block;
                      transition: background-color 0.3s ease;
                      box-shadow: 0 2px 6px rgba(22, 119, 255, 0.3);
                    "
                  >
                    Create My Account
                  </a>
                </div>
                <p style="font-size: 13pt; line-height: 1.6; margin: 0 0 8px;">
                  Or copy and paste this link into your browser:
                </p>
                <p style="font-size: 13pt; line-height: 1.6; color: #0078d4; word-break: break-all; margin: 0 0 16px;">
                  {{verify_link}}
                </p>
                <p style="font-size: 13pt; line-height: 1.6; margin: 0 0 16px;">
                  If you have any questions or need help getting set up, feel free to reach out to us at <a href="mailto:support@tmsone.app" style="color: #0078d4; text-decoration: none;">support@tmsone.app</a>
                </p>
                    <p style="font-size: 13pt; line-height: 1.6; margin: 0 0 16px;">
                  We look forward to welcoming you aboard!
                </p>
              <p style="font-size: 13pt; line-height: 1.6; margin: 12px 0 0;">
                Best regards,<br />
                <strong>The TMS ONE Team</strong> – Powered by <strong>IHOQ</strong><br />
                🌐 <a href="https://www.testmanagementsuite.com" style="color: #0078d4; text-decoration: none;">www.testmanagementsuite.com</a> |
                ✉️ <a href="mailto:support@tmsone.app" style="color: #0078d4; text-decoration: none;">support@tmsone.app</a>
              </p>
              </td>
            </tr>
            <tr>
              <td align="center">
                <span style=" padding: 16px; border-top: 2px solid #88888863; display: block; font-size: 11px; line-height: 1.4; max-width: 640px; margin: 0 auto;">
                 This message, including any attachments, is confidential and intended solely for the use of the individual or entity it addresses. If you are not the intended recipient, please delete this email and notify the sender immediately. Unauthorised distribution, disclosure, or copying of this communication is strictly prohibited.
                </span>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`,

  USER_EMAIL_CHANGED: `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <title>Your Email Has Been Changed</title>
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  </head>
  <body style="margin:0; padding:0; background-color:#f4f6f8;  font-family: ${FONT_FAMILY}; color:#333;">
    <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%">
      <tr>
        <td align="center" style="padding:40px 20px;">
          <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="max-width:700px; background:#fff; border-radius:12px; box-shadow:0 4px 10px rgba(0,0,0,0.05); overflow:hidden;">
            <tr>
              <td style="padding:32px 24px;">
                <p style="font-size:14pt; line-height:1.6; margin:0 0 16px;">
                  <strong>Hello {{firstname}},</strong>
                </p>
                <p style="font-size:13pt; line-height:1.6; margin:0 0 24px;">
                  This is a confirmation that your email address associated with your <strong>TMS ONE</strong> account has been successfully changed to:
                </p>
                <p style="font-size:13pt; line-height:1.6; color:#0078d4; font-weight:bold; margin:0 0 24px; word-break: break-word;">
                  {{new_email}}
                </p>
                <p style="font-size:13pt; line-height:1.6; margin:0 0 24px;">
                  If you did not make this change or if you believe an unauthorized person accessed your account, please contact our support team immediately:
                </p>
                <p style="font-size:13pt; line-height:1.6; margin:0 0 30px;">
                  ✉️ <a href="mailto:support@tmsone.app" style="color:#0078d4; text-decoration:none;">support@tmsone.app</a>
                </p>
                <p style="font-size:13pt; line-height:1.6; margin:0;">
                  Thank you for using <strong>TMS ONE</strong> — your intelligent Test Management Suite.<br />
                  <br />
                  Best regards,<br />
                  <strong>The TMS ONE Team</strong> – Powered by <strong>IHOQ</strong>
                </p>
                <p style="font-size:13pt; line-height:1.6; margin-top: 30px;">
                  🌐 <a href="https://www.testmanagementsuite.com" style="color:#0078d4; text-decoration:none;">www.testmanagementsuite.com</a> |
                  ✉️ <a href="mailto:support@tmsone.app" style="color:#0078d4; text-decoration:none;">support@tmsone.app</a>
                </p>
              </td>
            </tr>
            <tr>
              <td align="center">
                <span style="padding:16px; border-top:2px solid #88888863; display:block; font-size:11px; line-height:1.4; max-width:640px; margin:0 auto; color:#666;">
                  This message, including any attachments, is confidential and intended solely for the use of the individual or entity it addresses. If you are not the intended recipient, please delete this email and notify the sender immediately. Unauthorized distribution, disclosure, or copying of this communication is strictly prohibited.
                </span>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>
`,

  DEFECT_ASSIGNMENT_MAIL: `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>New Defect Assigned</title>
  <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
</head>
<body style="
    margin:0;
    padding:0;
    background-color:#f4f6f8;
    font-family: ${FONT_FAMILY};
    color:#333;
">
  <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%">
    <tr>
      <td align="center" style="padding:40px 20px;">
        <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%"
               style="max-width:700px; background-color:#ffffff; border-radius:12px; overflow:hidden; box-shadow:0 4px 10px rgba(0,0,0,0.05);">
          <tr>
            <td style="padding:32px 24px;">
              <p style="font-size:14pt; line-height:1.6; margin:0 0 16px;">
                <strong>Hello {{firstname}},</strong>
              </p>
              <p style="font-size:13pt; line-height:1.6; margin:0 0 24px;">
                You have been assigned a new defect in the <strong>{{projectName}}</strong> project.
              </p>

              <table style="border-collapse:collapse; width:100%; margin-bottom:24px;">
               <tr>
                  <td style="padding:8px; border:1px solid #ccc; font-size:13pt; line-height:1.6;"><strong>Defect Status</strong></td>
                  <td style="padding:8px; border:1px solid #ccc; font-size:13pt; line-height:1.6;">{{defectStatus}}</td>
                </tr>
                <tr>
                  <td style="padding:8px; border:1px solid #ccc; font-size:13pt; line-height:1.6;"><strong>Defect ID</strong></td>
                  <td style="padding:8px; border:1px solid #ccc; font-size:13pt; line-height:1.6;">{{defectIdentifier}}</td>
                </tr>
                <tr>
                  <td style="padding:8px; border:1px solid #ccc; font-size:13pt; line-height:1.6;"><strong>Title</strong></td>
                  <td style="padding:8px; border:1px solid #ccc; font-size:13pt; line-height:1.6;">{{defectTitle}}</td>
                </tr>
                <tr>
                  <td style="padding:8px; border:1px solid #ccc; font-size:13pt; line-height:1.6;"><strong>Project</strong></td>
                  <td style="padding:8px; border:1px solid #ccc; font-size:13pt; line-height:1.6;">{{projectName}}</td>
                </tr>
                <tr>
                  <td style="padding:8px; border:1px solid #ccc; font-size:13pt; line-height:1.6;"><strong>Assigned By</strong></td>
                  <td style="padding:8px; border:1px solid #ccc; font-size:13pt; line-height:1.6;">{{assignedBy}}</td>
                </tr>
              </table>

              <div style="text-align:center; margin-bottom:32px;">
                <a
                  href="{{defectLink}}"
                  style="
                    background-color:#0078d4;
                    color:#fff;
                    text-decoration:none;
                    padding:10px 15px;
                    border-radius:50px;
                    font-size:12pt;
                    font-weight:600;
                    display:inline-block;
                    transition:background-color 0.3s ease;
                    box-shadow:0 2px 6px rgba(22,119,255,0.3);
                  "
                >
                  View Defect
                </a>
              </div>

              <p style="font-size:13pt; line-height:1.6; margin:0;">
                If you have any questions, please reach out to our support team at
                <a href="mailto:support@tmsone.app" style="color:#0078d4; text-decoration:underline;">support@tmsone.app</a>.
              </p>
            </td>
          </tr>
          <tr>
            <td align="center">
              <span style="
                display:block;
                padding:16px;
                border-top:2px solid #88888863;
                font-size:11px;
                line-height:1.4;
                max-width:640px;
                margin:0 auto;
                color:#666;
              ">
                This message, including any attachments, is confidential and intended solely for you. If you are not the intended recipient, please delete it and notify us immediately.
              </span>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
`,
  DEFECT_STATUS_CHANGE_MAIL: `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>Defect Status Updated</title>
  <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
</head>
<body style="
    margin:0;
    padding:0;
    background-color:#f4f6f8;
    font-family: ${FONT_FAMILY};
    color:#333;
">
  <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%">
    <tr>
      <td align="center" style="padding:40px 20px;">
        <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%"
               style="max-width:700px; background-color:#ffffff; border-radius:12px; overflow:hidden; box-shadow:0 4px 10px rgba(0,0,0,0.05);">
          <tr>
            <td style="padding:32px 24px;">
              <p style="font-size:14pt; line-height:1.6; margin:0 0 16px;">
                <strong>Hello {{firstname}},</strong>
              </p>
              <p style="font-size:13pt; line-height:1.6; margin:0 0 24px;">
                The status of a defect in the <strong>{{projectName}}</strong> project has just changed.
              </p>

              <table style="border-collapse:collapse; width:100%; margin-bottom:24px;">
                <tr>
                  <td style="padding:8px; border:1px solid #ccc; font-size:13pt; line-height:1.6;">
                    <strong>Defect ID</strong>
                  </td>
                  <td style="padding:8px; border:1px solid #ccc; font-size:13pt; line-height:1.6;">
                    {{defectIdentifier}}
                  </td>
                </tr>
                <tr>
                  <td style="padding:8px; border:1px solid #ccc; font-size:13pt; line-height:1.6;">
                    <strong>Title</strong>
                  </td>
                  <td style="padding:8px; border:1px solid #ccc; font-size:13pt; line-height:1.6;">
                    {{defectTitle}}
                  </td>
                </tr>
                <tr>
                  <td style="padding:8px; border:1px solid #ccc; font-size:13pt; line-height:1.6;">
                    <strong>New Status</strong>
                  </td>
                  <td style="padding:8px; border:1px solid #ccc; font-size:13pt; line-height:1.6;">
                    {{defectStatus}}
                  </td>
                </tr>
              </table>

              <div style="text-align:center; margin-bottom:32px;">
                <a
                  href="{{defectLink}}"
                  style="
                    background-color:#0078d4;
                    color:#fff;
                    text-decoration:none;
                    padding:10px 15px;
                    border-radius:50px;
                    font-size:12pt;
                    font-weight:600;
                    display:inline-block;
                    transition:background-color 0.3s ease;
                    box-shadow:0 2px 6px rgba(22,119,255,0.3);
                  "
                >
                  View Defect
                </a>
              </div>

              <p style="font-size:13pt; line-height:1.6; margin:0;">
                If you have any questions, please contact
                <a href="mailto:support@tmsone.app" style="color:#0078d4; text-decoration:underline;">
                  support@tmsone.app
                </a>.
              </p>
            </td>
          </tr>
          <tr>
            <td align="center">
              <span style="
                display:block;
                padding:16px;
                border-top:2px solid #88888863;
                font-size:11px;
                line-height:1.4;
                max-width:640px;
                margin:0 auto;
                color:#666;
              ">
                This message and any attachments are confidential and intended solely for you.
              </span>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`,
};
export const mailsSubject = {
  FORGOT_PASSWORD: "TMS ONE – Password Reset Request",
  VERIFY_MAIL: "Verify Your TMS ONE Account",
  SET_PASSWORD: "You're Invited to Join TMS ONE",
  USER_INVITE: "You're Invited to Get Started with TMS ONE",
  EMAIL_CHANGED: "Your Email Has been changed",
  DEFECT_ASSIGNMENT_MAIL: "New Defect Assigned to You in TMS ONE",
  DEFECT_STATUS_CHANGE: "TMS ONE – Defect Status Updated",
  API_REPORT: "API Test Report",
};
