import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { validatePasswordPolicy } from "@/lib/security";
import { logAudit } from "@/lib/audit";

const schema = z.object({
  token: z.string().min(10),
  password: z.string().min(8),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Datos inválidos" }, { status: 400 });
    }

    const policy = validatePasswordPolicy(parsed.data.password);
    if (!policy.valid) {
      return NextResponse.json(
        { error: `Contraseña insegura: ${policy.errors.join(", ")}` },
        { status: 400 }
      );
    }

    const record = await prisma.verificationToken.findUnique({
      where: { token: parsed.data.token },
    });

    if (!record || record.type !== "PASSWORD_RESET") {
      return NextResponse.json(
        { error: "Token de recuperación inválido" },
        { status: 400 }
      );
    }

    if (record.expires < new Date()) {
      return NextResponse.json(
        { error: "El enlace de recuperación ha expirado" },
        { status: 400 }
      );
    }

    const passwordHash = await bcrypt.hash(parsed.data.password, 12);

    const user = await prisma.user.update({
      where: { email: record.identifier },
      data: {
        passwordHash,
        failedLoginAttempts: 0,
        lockedUntil: null,
        tokenVersion: { increment: 1 },
      },
    });

    await prisma.verificationToken.delete({ where: { id: record.id } });

    await logAudit({
      userId: user.id,
      action: "PASSWORD_RESET_COMPLETED",
      module: "auth",
      entityType: "User",
      entityId: user.id,
    });

    return NextResponse.json({
      message: "Contraseña restablecida correctamente. Ya puedes iniciar sesión.",
    });
  } catch (error) {
    console.error("[Reset Password Error]", error);
    return NextResponse.json({ error: "Error del servidor" }, { status: 500 });
  }
}
