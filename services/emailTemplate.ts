export const mails = {
  FORGOT_PASSWORD: `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <title>Reset Your Password</title>
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  </head>
  <body style="margin: 0; padding: 0; background-color: #f4f6f8; font-family: 'Segoe UI', sans-serif; color: #333;">
    <div style="max-width: 600px; margin: 40px auto; background-color: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 10px rgba(0, 0, 0, 0.05);">
      

      <!-- Body -->
      <div style="padding: 32px 24px;">
        <h2 style="font-size: 20pt; margin-top: 0; margin-bottom: 16px;">Reset Your Password</h2>

        <p style="font-size: 14pt; line-height: 1.6; margin: 0 0 16px;">
          <strong>Hello {{firstname}},</strong>
        </p>

        <p style="font-size: 14pt; line-height: 1.6; margin: 0 0 16px;">
          We received a request to reset your password for your <strong>Tas One</strong> account.
          If you did not request this change, please ignore this email.
        </p>

        <p style="font-size: 14pt; line-height: 1.6; margin: 0 0 24px;">
          To proceed with resetting your password, simply click the button below:
        </p>

        <!-- Reset Button -->
        <div style="text-align: center; margin: 30px 0;">
          <a
            href="{{tokenMail}}"
            style="
              background-color: #6772e5;
              color: #fff;
              text-decoration: none;
              padding: 14px 32px;
              border-radius: 50px;
              font-size: 15pt;
              font-weight: 600;
              display: inline-block;
              transition: background-color 0.3s ease;
            "
          >
            Reset My Password
          </a>
        </div>

        <!-- Info -->
        <p style="font-size: 13pt; line-height: 1.6; margin: 0 0 16px;">
          For security reasons, this link will expire in 24 hours.
        </p>

        <p style="font-size: 13pt; line-height: 1.6; margin: 0 0 16px;">
          If you have any questions or need help, please reach out to our support team at
          <a href="mailto:support@test.com" style="color: #007BFF; font-weight: 500; text-decoration: none;">support@tms.com</a>.
        </p>

        <p style="font-size: 13pt; line-height: 1.6; margin: 0;">
          Thank you for using <strong>Tas One</strong>!
        </p>

        <p style="font-size: 13pt; line-height: 1.6; margin: 12px 0 0;">
          Best regards,<br />
          <strong>The TMS Team</strong>
        </p>
      </div>

      <!-- Footer -->
      <div style="background-color: #f0f2f5; padding: 16px; text-align: center; font-size: 12pt; color: #888;">
        &copy; {{year}} TMS One. All rights reserved.
      </div>
    </div>
  </body>
</html>

  `,
  VERIFY_EMAIL: `
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Verify Your Email</title>
  </head>
  <body style="margin: 0; padding: 0; background-color: #f4f6f8; font-family: 'Segoe UI', 'Helvetica Neue', sans-serif;">
    <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%">
      <tr>
        <td align="center" style="padding: 40px 20px;">
          <!-- Email container -->
          <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="max-width: 600px; background-color: #ffffff; border-radius: 12px; box-shadow: 0 4px 12px rgba(0, 0, 0, 0.05); overflow: hidden;">
            
            <!-- Greeting -->
            <tr>
              <td style="padding: 30px 40px 10px;">
                <h2 style="margin: 0; color: #333333; font-size: 24px;">Welcome, {{firstname}} 👋</h2>
              </td>
            </tr>

            <!-- Message -->
            <tr>
              <td style="padding: 0 40px 10px;">
                <p style="margin: 0; font-size: 16px; line-height: 1.5; color: #555555;">
                  Thanks for signing up for <strong>TMS</strong>! We’re thrilled to have you on board.
                  To get started, please verify your email address by clicking the button below:
                </p>
              </td>
            </tr>

            <!-- Button -->
            <tr>
              <td align="center" style="padding: 10px 40px 20px;">
                <a href="{{verify_link}}" target="_blank" style="
                    background-color: #6772e5;
                    color: #ffffff;
                    padding: 12px 28px;
                    border-radius: 30px;
                    font-size: 16px;
                    text-decoration: none;
                    font-weight: 600;
                    display: inline-block;
                    box-shadow: 0 2px 6px rgba(103, 114, 229, 0.3);
                  ">
                  Verify Email
                </a>
              </td>
            </tr>

            <!-- Optional note -->
            <tr>
              <td style="padding: 0 40px 30px;">
                <p style="margin: 0; font-size: 14px; color: #888888;">
                  If you didn’t sign up for TMS, you can safely ignore this email.
                </p>
              </td>
            </tr>

            <!-- Footer -->
            <tr>
              <td style="padding: 20px 40px; text-align: center; background-color: #f9f9f9;">
                <p style="margin: 0; font-size: 13px; color: #999999;">
                  © 2025 TMS Inc. All rights reserved.<br />
                  Need help? <a href="mailto:support@tms.com" style="color: #6772e5; text-decoration: none;">Contact Support</a>
                </p>
              </td>
            </tr>

          </table>
          <!-- End email container -->
        </td>
      </tr>
    </table>
  </body>
</html>
  `,
};

export const mailsSubject = {
  FORGOT_PASSWORD: "Reset Your Password for Tas One",
  VERIFY_MAIL: "Welcome to Tas One! Please Verify Your Email",
};
