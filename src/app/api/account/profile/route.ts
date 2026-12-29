import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { sanitizeInput, validatePasswordPolicy } from "@/lib/security";
import { logAudit } from "@/lib/audit";

const profileSchema = z.object({
  name: z.string().min(2).max(100),
  phone: z.string().max(30).optional().nullable(),
  documentType: z.enum(["CEDULA", "PASAPORTE", "RUC"]).optional(),
  documentNumber: z.string().max(30).optional().nullable(),
  image: z.string().url().optional().or(z.literal("")).nullable(),
});

const passwordSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: z.string().min(8),
});

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "No autenticado" }, { status: 401 });
  }

  const [user, logs] = await Promise.all([
    prisma.user.findUnique({
      where: { id: session.user.id },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        image: true,
        documentType: true,
        documentNumber: true,
        twoFactorEnabled: true,
        createdAt: true,
        role: { select: { name: true, slug: true } },
      },
    }),
    prisma.auditLog.findMany({
      where: { userId: session.user.id },
      orderBy: { createdAt: "desc" },
      take: 20,
    }),
  ]);

  return NextResponse.json({ user, history: logs });
}

export async function PATCH(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "No autenticado" }, { status: 401 });
  }

  const body = await req.json();

  if (body.newPassword) {
    const parsedPass = passwordSchema.safeParse(body);
    if (!parsedPass.success) {
      return NextResponse.json(
        { error: "Completa tu contraseña actual y la nueva" },
        { status: 400 }
      );
    }

    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
    });
    if (!user?.passwordHash) {
      return NextResponse.json(
        { error: "Tu cuenta usa inicio de sesion con Google" },
        { status: 400 }
      );
    }

    const matches = await bcrypt.compare(
      parsedPass.data.currentPassword,
      user.passwordHash
    );
    if (!matches) {
      return NextResponse.json(
        { error: "La contraseña actual no coincide" },
        { status: 400 }
      );
    }

    const policy = validatePasswordPolicy(parsedPass.data.newPassword);
    if (!policy.valid) {
      return NextResponse.json(
        { error: `Contraseña insegura: ${policy.errors.join(", ")}` },
        { status: 400 }
      );
    }

    const passwordHash = await bcrypt.hash(parsedPass.data.newPassword, 12);
    await prisma.user.update({
      where: { id: user.id },
      data: { passwordHash, tokenVersion: { increment: 1 } },
    });

    await logAudit({
      userId: user.id,
      action: "PASSWORD_CHANGED",
      module: "auth",
      entityType: "User",
      entityId: user.id,
    });

    return NextResponse.json({ message: "Contraseña actualizada con exito" });
  }

  const parsed = profileSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Datos invalidos" },
      { status: 400 }
    );
  }

  const updated = await prisma.user.update({
    where: { id: session.user.id },
    data: {
      name: sanitizeInput(parsed.data.name),
      phone: parsed.data.phone ? sanitizeInput(parsed.data.phone) : null,
      documentType: parsed.data.documentType || "CEDULA",
      documentNumber: parsed.data.documentNumber
        ? sanitizeInput(parsed.data.documentNumber)
        : null,
      image: parsed.data.image || null,
    },
  });

  await logAudit({
    userId: session.user.id,
    action: "PROFILE_UPDATED",
    module: "auth",
    entityType: "User",
    entityId: updated.id,
  });

  return NextResponse.json({
    message: "Perfil actualizado correctamente",
    user: {
      id: updated.id,
      name: updated.name,
      phone: updated.phone,
      image: updated.image,
      documentType: updated.documentType,
      documentNumber: updated.documentNumber,
    },
  });
}
