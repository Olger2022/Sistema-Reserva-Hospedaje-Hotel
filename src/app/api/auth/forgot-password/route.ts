import { NextResponse } from "next/server";
import crypto from "crypto";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { checkRateLimit, getRequestClientInfo } from "@/lib/security";
import { sendEmail } from "@/lib/mailer";
import { getHotelSettings } from "@/lib/settings";
import { logAudit } from "@/lib/audit";

const schema = z.object({
  email: z.string().email(),
});

export async function POST(req: Request) {
  try {
    const { ipAddress } = await getRequestClientInfo();
    const rate = await checkRateLimit(`forgot:${ipAddress}`, 5, 60_000 * 15);
    if (!rate.allowed) {
      return NextResponse.json(
        { error: "Has superado el límite de solicitudes. Espera unos minutos." },
        { status: 429 }
      );
    }

    const body = await req.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Correo inválido" }, { status: 400 });
    }

    const email = parsed.data.email.toLowerCase().trim();
    const user = await prisma.user.findUnique({ where: { email } });

    // Always return generic success message to prevent user enumeration
    if (!user) {
      return NextResponse.json({
        message:
          "Si el correo existe en nuestro sistema, recibirás un enlace para restablecer tu contraseña.",
      });
    }

    const token = crypto.randomBytes(32).toString("hex");
    await prisma.verificationToken.create({
      data: {
        identifier: email,
        token,
        type: "PASSWORD_RESET",
        expires: new Date(Date.now() + 60 * 60 * 1000), // 1 hour
      },
    });

    const settings = await getHotelSettings();
    const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
    const resetUrl = `${appUrl}/reset-password?token=${token}`;

    const mailRes = await sendEmail({
      to: email,
      subject: `Restablecer contraseña - ${settings.hotel_name}`,
      html: `
        <div style="font-family:sans-serif;max-width:560px;margin:auto;padding:24px;border:1px solid #e2d9c8;border-radius:12px;">
          <h2 style="color:#14532d;">Recuperación de contraseña</h2>
          <p>Hola ${user.name}, recibimos una solicitud para restablecer tu contraseña en <strong>${settings.hotel_name}</strong>.</p>
          <p style="margin:24px 0;">
            <a href="${resetUrl}" style="background:#b45309;color:#fff;padding:12px 20px;border-radius:8px;text-decoration:none;font-weight:bold;">
              Restablecer contraseña
            </a>
          </p>
          <p style="font-size:12px;color:#666;">Este enlace expira en 1 hora. Si no solicitaste este cambio, ignora este mensaje.</p>
        </div>
      `,
    });

    await logAudit({
      userId: user.id,
      action: "PASSWORD_RESET_REQUESTED",
      module: "auth",
      entityType: "User",
      entityId: user.id,
    });

    return NextResponse.json({
      message:
        "Si el correo existe en nuestro sistema, recibirás un enlace para restablecer tu contraseña.",
      devResetUrl:
        mailRes.preview === "DEV_CONSOLE_LOGGED" ? resetUrl : undefined,
    });
  } catch (error) {
    console.error("[Forgot Password Error]", error);
    return NextResponse.json({ error: "Error del servidor" }, { status: 500 });
  }
}
