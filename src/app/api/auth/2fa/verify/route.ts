import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { decryptSensitive } from "@/lib/security";
import { verifyTotpCode } from "@/lib/auth/totp";
import { logAudit } from "@/lib/audit";

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "No autenticado" }, { status: 401 });
  }

  const { code, action } = (await req.json()) as {
    code?: string;
    action?: "enable" | "disable";
  };

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    include: { role: true },
  });

  if (!user) {
    return NextResponse.json({ error: "Usuario no encontrado" }, { status: 404 });
  }

  if (action === "disable") {
    if (
      user.role?.slug === "ADMIN" ||
      user.role?.slug === "SUPER_ADMIN"
    ) {
      return NextResponse.json(
        {
          error:
            "2FA es obligatorio para cuentas de Administrador y Super Administrador.",
        },
        { status: 403 }
      );
    }

    await prisma.user.update({
      where: { id: user.id },
      data: { twoFactorEnabled: false, twoFactorSecret: null },
    });

    await logAudit({
      userId: user.id,
      action: "2FA_DISABLED",
      module: "auth",
      entityType: "User",
      entityId: user.id,
    });

    return NextResponse.json({ message: "2FA desactivado", enabled: false });
  }

  if (!user.twoFactorSecret || !code) {
    return NextResponse.json(
      { error: "Genera el código QR e ingresa el código de 6 dígitos" },
      { status: 400 }
    );
  }

  const secret = decryptSensitive(user.twoFactorSecret);
  if (!verifyTotpCode(secret, code)) {
    return NextResponse.json(
      { error: "Código TOTP incorrecto o expirado" },
      { status: 400 }
    );
  }

  await prisma.user.update({
    where: { id: user.id },
    data: { twoFactorEnabled: true },
  });

  await logAudit({
    userId: user.id,
    action: "2FA_ENABLED",
    module: "auth",
    entityType: "User",
    entityId: user.id,
  });

  return NextResponse.json({
    message: "Autenticación en dos pasos activada correctamente",
    enabled: true,
  });
}
