import nodemailer from "nodemailer";

export const resetPassEmail = async (username, email, resetPassToken) => {
  let transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
      user: process.env.TRANSPORTER_USER,
      pass: process.env.TRANSPORTER_PASS,
    },
  });

  let mailOptions = {
    from: process.env.TRANSPORTER_USER,
    to: email,
    subject: "Reset Your Account Password",
    html: `<h2>Prospecta Password Reset</h2>
    <p>Hi ${username},</p>
      <p>We received a request to reset your Prospecta account password. Use the link below to create a new password:</p>
      <a href="${process.env.FRONTEND_URL}/auth/reset-password?token=${resetPassToken}"
      style="
          display: inline-block;
          padding: 10px 20px;
          background-color: #330099;
          color: #ffffff;
          text-decoration: none;
          border-radius: 6px;
          font-size: 16px;
          font-weight: bold;
          text-align: center;
          font-family: Arial, sans-serif;
      ">
      Reset Password
    </a>
    <p>This link will only be valid for 24 hours. If you didn't request a password reset, please ignore this message.</p>
    <br>
    <p>Regards,</p>
    <p>Prospecta Team</p>`,
  };

  await transporter.sendMail(mailOptions);
};
