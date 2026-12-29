import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { logAudit } from "@/lib/audit";

export async function POST(req: Request) {
  try {
    const { token } = await req.json();
    if (!token || typeof token !== "string") {
      return NextResponse.json({ error: "Token requerido" }, { status: 400 });
    }

    const record = await prisma.verificationToken.findUnique({
      where: { token },
    });

    if (!record || record.type !== "EMAIL_VERIFY") {
      return NextResponse.json(
        { error: "Enlace de verificacion invalido" },
        { status: 400 }
      );
    }

    if (record.expires < new Date()) {
      return NextResponse.json(
        { error: "El enlace de verificacion ha expirado" },
        { status: 400 }
      );
    }

    const user = await prisma.user.update({
      where: { email: record.identifier },
      data: { emailVerified: new Date() },
    });

    await prisma.verificationToken.delete({ where: { id: record.id } });

    await logAudit({
      userId: user.id,
      action: "EMAIL_VERIFIED",
      module: "auth",
      entityType: "User",
      entityId: user.id,
    });

    return NextResponse.json({ message: "Correo verificado correctamente" });
  } catch (error) {
    console.error("[Verify Email Error]", error);
    return NextResponse.json(
      { error: "No se pudo verificar el correo" },
      { status: 500 }
    );
  }
}
