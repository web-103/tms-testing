export const mails = {
  FORGOT_PASSWORD: `<html>
    <head>
      <title></title>
    </head>
    <body>
      <div class="row" style="display: flex">
        <div
          class="col-xl-6 box_view"
          style="
            width: 585px;
            display: flex;
            justify-content: center;
            margin-left: auto;
            margin-right: auto;
            margin-top: auto;
            margin-bottom: auto;
            justify-content: center !important;
            align-items: center;
            background-color: #f6f9fc;
            border-radius: 10px;
          "
        >
          <div
            class="instruction_message"
            style="background-color: #f6f9fc; padding: 15px"
          >
            <p
              style="
                font-family: 'Basic', sans-serif;
                font-size: 12pt;
                line-height: 20pt;
                color: black;
              "
            >
              <b>Hello {{firstname}}</b>,
            </p>
            <p
              style="
                font-family: 'Basic', sans-serif;
                font-size: 12pt;
                line-height: 20pt;
                color: black;
              "
            >
              We received a request to reset your password for your Tas One account. If you did not make this request, please ignore this email.             
            </p>
            <p
              style="
                font-family: 'Basic', sans-serif;
                font-size: 12pt;
                line-height: 20pt;
                color: black;
              "
            >
            To reset your password, please click the button below:
            </p>
            <div
              class="text-center mb-3"
              style="
                justify-content: center;
                text-align: center;
                margin-top: auto;
                margin-bottom: auto;
                width: max-content;
                margin: auto;
                padding-bottom: 15px;
                padding-top: 15px;
              "
            >
              <a
                href="{{tokenMail}}"
                class="button_display"
                style="
                  background-color: rgb(103, 114, 229);
                  padding: 12px 30px;
                  text-align: center;
                  border-radius: 50px;
                  color: white;
                  border: none;
                  max-width: 100%;
                  width: 100%;
                  margin: 0 auto;
                  font-family: 'Basic', sans-serif;
                  font-size: 14pt;
                  text-decoration: none;
                "
              >
                Reset My Password
              </a>
              </div>
            <p
              style="
                font-weight: 300;
                color: #54596c;
                font-family: 'Basic', sans-serif;
                font-size: 12pt;
                line-height: 20pt;
                color: black;
              "
            >
              For security reasons, this link will expire in 24 hours.
            </p>
            <p
              style="
                font-weight: 300;
                color: #54596c;
                font-family: 'Basic', sans-serif;
                font-size: 12pt;
                line-height: 20pt;
                color: black;
              "
            >
              If you have any questions or need further assistance, please contact our support team at 
              <a 
                href="mailto:support@tasone.com" 
                style="color: #007BFF; text-decoration: none; font-weight: bold;"
              >
                support@test.com
              </a>
            </p>
            <p
              style="
                font-weight: 300;
                color: #54596c;
                font-family: 'Basic', sans-serif;
                font-size: 12pt;
                line-height: 20pt;
                color: black;
              "
            >
                Thank you for using Tas One!
            </p>
            <p
              style="
                font-weight: 300;
                color: #54596c;
                font-family: 'Basic', sans-serif;
                font-size: 12pt;
                line-height: 20pt;
                color: black;
              "
            >
              Best regards, Tas One Team
            </p>
          </div>
        </div>
      </div>
    </body>
  </html>
  `,
  VERIFY_EMAIL: `<html>
  <head>
    <title></title>
  </head>
  <body>
    <div class="row" style="display: flex">
      <div
        class="col-xl-6 box_view"
        style="
          width: 585px;
          display: flex;
          justify-content: center;
          margin-left: auto;
          margin-right: auto;
          margin-top: auto;
          margin-bottom: auto;
          justify-content: center !important;
          align-items: center;
          background-color: #f6f9fc;
          border-radius: 10px;
        "
      >
        <div
          class="instruction_message"
          style="background-color: #f6f9fc; padding: 15px"
        >
          <p
            style="
              font-family: 'Basic', sans-serif;
              font-size: 12pt;
              line-height: 20pt;
              color: black;
            "
          >
            <b>Hi {{firstname}}</b>,
          </p>
          <p
            style="
              font-family: 'Basic', sans-serif;
              font-size: 12pt;
              line-height: 20pt;
              color: black;
            "
          >
            Thanks for changing email to Tas One! We're excited to have you
            join us.
            <br />
            <br />
            Please click the link below to verify your email address and
            complete your verification.
          </p>

          <div
            class="text-center mb-3"
            style="
              justify-content: center;
              text-align: center;
              margin-top: auto;
              margin-bottom: auto;
              width: max-content;
              margin: auto;
              padding-bottom: 15px;
            "
          >
            <a
              href="{{verify_link}}"
              class="button_display"
              style="
                background-color: rgb(103, 114, 229);
                padding: 12px 30px;
                text-align: center;
                border-radius: 50px;
                color: white;
                border: none;
                max-width: 100%;
                width: 100%;
                margin: 0 auto;
                font-family: 'Basic', sans-serif;
                font-size: 14pt;
                text-decoration: none;
              "
            >
              Verification Link
            </a>
          </div>

          <p
            style="
              font-family: 'Basic', sans-serif;
              font-size: 12pt;
              line-height: 20pt;
              color: black;
            "
          >
            Looking forward to having you with us!
            <br />
          </p>

          <p
            style="
              font-family: 'Basic', sans-serif;
              font-size: 12pt;
              line-height: 20pt;
              color: black;
            "
          >
            Best, Tas One Team
            <br />
          </p>
        </div>
      </div>
    </div>
  </body>
</html>
  `,
};

export const mailsSubject = {
  FORGOT_PASSWORD: "Reset Your Password for Tas One",
  VERIFY_MAIL: "Welcome to Tas One! Please Verify Your Email",
};
