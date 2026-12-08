import nodemailer from "nodemailer";
import { getHotelSettings } from "@/lib/settings";

export interface SendEmailPayload {
  to: string;
  subject: string;
  html: string;
  text?: string;
  attachments?: Array<{
    filename: string;
    content: Buffer | string;
    contentType?: string;
  }>;
}

export async function sendEmail(payload: SendEmailPayload): Promise<{
  sent: boolean;
  preview?: string;
}> {
  const settings = await getHotelSettings();
  const host = process.env.SMTP_HOST;
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;

  const isPlaceholder =
    !host ||
    !user ||
    !pass ||
    pass.includes("tu-app-password") ||
    pass === "";

  if (isPlaceholder) {
    console.info(
      `[MAIL DEV FALLBACK] To: ${payload.to} | Subject: ${payload.subject} | Hotel: ${settings.hotel_name}`
    );
    return { sent: true, preview: "DEV_CONSOLE_LOGGED" };
  }

  try {
    const transporter = nodemailer.createTransport({
      host,
      port: Number(process.env.SMTP_PORT || 587),
      secure: process.env.SMTP_SECURE === "true",
      auth: { user, pass },
    });

    await transporter.sendMail({
      from:
        process.env.SMTP_FROM ||
        `${settings.hotel_name} <${settings.hotel_email}>`,
      to: payload.to,
      subject: payload.subject,
      html: payload.html,
      text: payload.text,
      attachments: payload.attachments,
    });

    return { sent: true };
  } catch (error) {
    console.error("[SMTP Error]", error);
    return { sent: false };
  }
}
