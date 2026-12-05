import nodemailer from "nodemailer";
import { env } from "../config/env.js";
import { AppError } from "../errors/AppError.js";

export class EmailService {
  async sendTransferOtp({ to, customerName, amountPaise, recipientName, recipientAccountNumber, simulatedExternal = false, otp }) {
    const subject = "My Bank transfer verification code";
    const text = [
      `Hello ${customerName},`,
      "",
      `Your verification code for a ₹${(amountPaise / 100).toFixed(2)} transfer to ${recipientName} (account ending ${recipientAccountNumber.slice(-4)}) is ${otp}.`,
      ...(simulatedExternal ? [
        "",
        "DEMO ONLY: This external transfer will only be recorded in the My Bank demo account. No real payment will be sent and the recipient will not receive money."
      ] : []),
      "This code expires in 5 minutes and can be used once.",
      "Never share this code with anyone, including My Bank staff.",
      "",
      "If you did not request this transfer, contact My Bank immediately."
    ].join("\n");

    if (env.emailDeliveryMode === "mock") {
      if (env.nodeEnv === "production") {
        throw new AppError("Mock email delivery is disabled in production", 503);
      }
      return { mode: "mock" };
    }

    if (!env.smtpHost || !env.smtpFrom) {
      throw new AppError("SMTP transfer email delivery is not configured", 503);
    }
    if (Boolean(env.smtpUser) !== Boolean(env.smtpPassword)) {
      throw new AppError("SMTP transfer email authentication is not configured correctly", 503);
    }

    const transport = nodemailer.createTransport({
      host: env.smtpHost,
      port: env.smtpPort,
      secure: env.smtpSecure,
      ...(env.smtpUser ? { auth: { user: env.smtpUser, pass: env.smtpPassword } } : {}),
      connectionTimeout: 10000,
      greetingTimeout: 10000,
      socketTimeout: 15000
    });

    await transport.sendMail({ from: env.smtpFrom, to, subject, text });
    return { mode: "smtp" };
  }
}
