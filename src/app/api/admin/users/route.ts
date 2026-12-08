import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { checkRolePermission } from "@/lib/auth/rbac";
import { logAudit } from "@/lib/audit";

export async function GET() {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "No autenticado" }, { status: 401 });
  const allowed = await checkRolePermission(session.user.roleSlug, "users", "view");
  if (!allowed) return NextResponse.json({ error: "Acceso denegado" }, { status: 403 });

  const [users, roles, auditLogs] = await Promise.all([
    prisma.user.findMany({
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        isActive: true,
        twoFactorEnabled: true,
        createdAt: true,
        role: { select: { id: true, name: true, slug: true } },
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.role.findMany({ orderBy: { name: "asc" } }),
    prisma.auditLog.findMany({
      include: { user: { select: { name: true, email: true } } },
      orderBy: { createdAt: "desc" },
      take: 60,
    }),
  ]);

  return NextResponse.json({ users, roles, auditLogs });
}

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "No autenticado" }, { status: 401 });
  const allowed = await checkRolePermission(session.user.roleSlug, "users", "create");
  if (!allowed) return NextResponse.json({ error: "Acceso denegado" }, { status: 403 });

  const body = await req.json();
  const passwordHash = await bcrypt.hash(body.password || "Caballerito2026!", 12);

  const user = await prisma.user.create({
    data: {
      name: body.name,
      email: String(body.email).toLowerCase().trim(),
      phone: body.phone || null,
      roleId: body.roleId,
      passwordHash,
      emailVerified: new Date(),
      isActive: true,
      consentAcceptedAt: new Date(),
    },
  });

  await logAudit({
    userId: session.user.id,
    action: "ADMIN_USER_CREATED",
    module: "users",
    entityType: "User",
    entityId: user.id,
    details: { email: user.email },
  });

  return NextResponse.json({ user }, { status: 201 });
}

export async function PATCH(req: Request) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "No autenticado" }, { status: 401 });
  const allowed = await checkRolePermission(session.user.roleSlug, "users", "edit");
  if (!allowed) return NextResponse.json({ error: "Acceso denegado" }, { status: 403 });

  const body = await req.json();
  const updated = await prisma.user.update({
    where: { id: body.userId },
    data: {
      ...(body.roleId ? { roleId: body.roleId } : {}),
      ...(typeof body.isActive === "boolean" ? { isActive: body.isActive } : {}),
    },
  });

  await logAudit({
    userId: session.user.id,
    action: "ADMIN_USER_UPDATED",
    module: "users",
    entityType: "User",
    entityId: updated.id,
  });

  return NextResponse.json({ user: updated });
}
