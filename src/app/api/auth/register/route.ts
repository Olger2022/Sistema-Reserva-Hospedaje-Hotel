import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import crypto from "crypto";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import {
  checkRateLimit,
  getRequestClientInfo,
  sanitizeInput,
  validatePasswordPolicy,
} from "@/lib/security";
import { sendEmail } from "@/lib/mailer";
import { getHotelSettings } from "@/lib/settings";
import { logAudit } from "@/lib/audit";

const registerSchema = z.object({
  name: z.string().min(2, "Nombre muy corto").max(100),
  email: z.string().email("Correo invalido"),
  password: z.string().min(8),
  phone: z.string().min(6).max(25).optional(),
  documentType: z.enum(["CEDULA", "PASAPORTE", "RUC"]).optional(),
  documentNumber: z.string().max(25).optional(),
  consentAccepted: z.boolean().refine((v) => v === true, {
    message: "Debes aceptar la Politica de Privacidad (LOPDP Ecuador)",
  }),
});

export async function POST(req: Request) {
  try {
    const { ipAddress } = await getRequestClientInfo();
    const rate = await checkRateLimit(`register:${ipAddress}`, 8, 60_000 * 10);
    if (!rate.allowed) {
      return NextResponse.json(
        { error: "Demasiados intentos de registro. Intenta en unos minutos." },
        { status: 429 }
      );
    }

    const body = await req.json();
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Datos invalidos" },
        { status: 400 }
      );
    }

    const policy = validatePasswordPolicy(parsed.data.password);
    if (!policy.valid) {
      return NextResponse.json(
        { error: `Contraseña insegura: ${policy.errors.join(", ")}` },
        { status: 400 }
      );
    }

    const email = parsed.data.email.toLowerCase().trim();
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return NextResponse.json(
        { error: "Este correo electronico ya esta registrado" },
        { status: 409 }
      );
    }

    const guestRole = await prisma.role.findUnique({ where: { slug: "GUEST" } });
    if (!guestRole) {
      return NextResponse.json(
        { error: "Rol de huesped no inicializado en BD" },
        { status: 500 }
      );
    }

    const passwordHash = await bcrypt.hash(parsed.data.password, 12);
    const cleanName = sanitizeInput(parsed.data.name);
    const parts = cleanName.split(/\s+/);
    const firstName = parts[0] || cleanName;
    const lastName = parts.slice(1).join(" ") || "-";

    const user = await prisma.user.create({
      data: {
        name: cleanName,
        email,
        passwordHash,
        phone: parsed.data.phone ? sanitizeInput(parsed.data.phone) : null,
        documentType: parsed.data.documentType || "CEDULA",
        documentNumber: parsed.data.documentNumber
          ? sanitizeInput(parsed.data.documentNumber)
          : null,
        roleId: guestRole.id,
        consentAcceptedAt: new Date(),
      },
    });

    await prisma.guest.create({
      data: {
        userId: user.id,
        firstName,
        lastName,
        email,
        phone: user.phone,
        documentType: user.documentType || "CEDULA",
        documentNumber: user.documentNumber,
        consentGiven: true,
        consentDate: new Date(),
      },
    });

    const token = crypto.randomBytes(32).toString("hex");
    await prisma.verificationToken.create({
      data: {
        identifier: email,
        token,
        type: "EMAIL_VERIFY",
        expires: new Date(Date.now() + 24 * 60 * 60 * 1000),
      },
    });

    const settings = await getHotelSettings();
    const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
    const verifyUrl = `${appUrl}/verify-email?token=${token}`;

    const mailRes = await sendEmail({
      to: email,
      subject: `Verifica tu cuenta en ${settings.hotel_name}`,
      html: `
        <div style="font-family:sans-serif;max-width:560px;margin:auto;padding:24px;border:1px solid #e2d9c8;border-radius:12px;">
          <h2 style="color:#14532d;">Bienvenido a ${settings.hotel_name}</h2>
          <p>Hola <strong>${cleanName}</strong>, gracias por registrarte.</p>
          <p>Haz clic en el siguiente boton para verificar tu correo electronico:</p>
          <p style="margin:24px 0;">
            <a href="${verifyUrl}" style="background:#14532d;color:#fff;padding:12px 20px;border-radius:8px;text-decoration:none;font-weight:bold;">
              Verificar mi correo
            </a>
          </p>
          <p style="font-size:12px;color:#666;">Este enlace expira en 24 horas. ${settings.hotel_city}, ${settings.hotel_province}, ${settings.hotel_country}.</p>
        </div>
      `,
    });

    await logAudit({
      userId: user.id,
      action: "REGISTER",
      module: "auth",
      entityType: "User",
      entityId: user.id,
      details: `Registro de nuevo usuario: ${email}`,
    });

    return NextResponse.json(
      {
        message:
          "Cuenta creada. Revisa tu correo electronico para verificar tu cuenta.",
        devVerifyUrl:
          mailRes.preview === "DEV_CONSOLE_LOGGED" ? verifyUrl : undefined,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("[Register Error]", error);
    return NextResponse.json(
      { error: "Error interno al registrar usuario" },
      { status: 500 }
    );
  }
}
