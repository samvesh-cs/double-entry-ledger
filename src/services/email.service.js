import { env } from "../config/env.js";
import nodemailer from "nodemailer"

const hasEmailConfig = env.EMAIL_USER && env.CLIENT_ID && env.CLIENT_SECRET && env.REFRESH_TOKEN;

const transporter = hasEmailConfig
  ? nodemailer.createTransport({
    service: 'gmail',
    auth: {
      type: 'OAuth2',
      user: env.EMAIL_USER,
      clientId: env.CLIENT_ID,
      clientSecret: env.CLIENT_SECRET,
      refreshToken: env.REFRESH_TOKEN,
    },
  }) : null

// Verify the connection configuration
if (transporter) {
  transporter.verify((error, success) => {
    if (error) {
      console.error('Error connecting to email server:', error);
    } else {
      console.log('Email server is ready to send messages');
    }
  });
}


const escapeHtml = (value = "") =>
    String(value)
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#39;");


// Function to send email
const sendEmail = async (to, subject, text, html) => {
  if (!transporter) {
    console.log(`[Email skipped - not configured] To: ${to} | Subject: ${subject}`);
    return;
  }

  try {
    const info = await transporter.sendMail({
      from: `"Bank Ledger" <${env.EMAIL_USER}>`, // sender address
      to, // list of receivers
      subject, // Subject line
      text, // plain text body
      html, // html body
    });

    console.log('Message sent: %s', info.messageId);
    console.log('Preview URL: %s', nodemailer.getTestMessageUrl(info));
  } catch (error) {
    console.error('Error sending email:', error);
  }
};

async function sendRegisterEmail(email, name) {
  const to = email;
  const subject = "Welcome to Backend Ledger";

  const text = `Hi ${escapeHtml(name) || "there"},

Thank you for registering with Backend Ledger! We're glad to have you on board.`;

  const html = `
  <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; color: #333;">
    <h2>Welcome aboard, ${escapeHtml(name) || "there"}!</h2>
    <p>Thank you for registering with Backend Ledger! We're glad to have you on board.</p>
    <hr style="border: none; border-top: 1px solid #eee; margin: 24px 0;" />
    <p style="font-size: 12px; color: #999;">
      If you didn't sign up for this account, please ignore this email.
    </p>
  </div>
`;

  await sendEmail(to, subject, text, html);
}

async function sendTransactionEmail(email, name, amount, toAccount) {
  const to = email;
  const subject = "Transaction Confirmation - Backend Ledger";

  const text = `Hi ${escapeHtml(name) || "there"},

Your transaction of ${escapeHtml(amount)} to account ${escapeHtml(toAccount)} has been completed successfully.`;

  const html = `
  <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; color: #333;">
    <h2>Transaction Successful</h2>
    <p>Hi ${escapeHtml(name) || "there"},</p>
    <p>Your transaction has been processed successfully. Here are the details:</p>
    <div style="background-color: #f8f9fa; padding: 16px; border-radius: 6px; margin: 20px 0;">
      <p style="margin: 4px 0;"><strong>Amount:</strong> ${escapeHtml(amount)}</p>
      <p style="margin: 4px 0;"><strong>To Account:</strong> ${escapeHtml(toAccount)}</p>
    </div>
    <hr style="border: none; border-top: 1px solid #eee; margin: 24px 0;" />
    <p style="font-size: 12px; color: #999;">
      If you didn't authorize this transaction, please contact support immediately.
    </p>
  </div>
`;

  await sendEmail(to, subject, text, html);
}

export {
  sendRegisterEmail,
  sendTransactionEmail,
}