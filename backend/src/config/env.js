import dotenv from "dotenv";

dotenv.config();

const required = ["MONGODB_URI", "JWT_SECRET", "FRONTEND_URL"];
const nodeEnv = process.env.NODE_ENV || "development";
const emailDeliveryMode = process.env.EMAIL_DELIVERY_MODE || (nodeEnv === "production" ? "smtp" : "mock");

export function validateEnv() {
  const missing = required.filter((name) => !process.env[name]);
  if (missing.length) {
    throw new Error(`Missing required environment variables: ${missing.join(", ")}`);
  }
  if (!["mock", "smtp"].includes(emailDeliveryMode)) {
    throw new Error("EMAIL_DELIVERY_MODE must be either mock or smtp");
  }
  if (nodeEnv === "production" && emailDeliveryMode !== "smtp") {
    throw new Error("Mock email delivery is disabled in production");
  }
}

export const env = {
  port: Number(process.env.PORT || 5000),
  nodeEnv,
  emailDeliveryMode,
  mongoUri: process.env.MONGODB_URI,
  frontendUrl: process.env.FRONTEND_URL,
  jwtSecret: process.env.JWT_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || "15m",
  jwtIssuer: process.env.JWT_ISSUER || "my-bank",
  jwtAudience: process.env.JWT_AUDIENCE || "my-bank-web",
  smtpHost: process.env.SMTP_HOST || "",
  smtpPort: Number(process.env.SMTP_PORT || 587),
  smtpSecure: process.env.SMTP_SECURE === "true",
  smtpUser: process.env.SMTP_USER || "",
  smtpPassword: process.env.SMTP_PASSWORD || "",
  smtpFrom: process.env.SMTP_FROM || "",
  transferOtpSecret: process.env.TRANSFER_OTP_SECRET || ""
};
