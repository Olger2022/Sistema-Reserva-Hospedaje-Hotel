import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { checkRolePermission } from "@/lib/auth/rbac";
import { logAudit } from "@/lib/audit";

export async function GET() {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "No autenticado" }, { status: 401 });
  }

  const allowed = await checkRolePermission(session.user.roleSlug, "users", "view");
  if (!allowed) {
    return NextResponse.json({ error: "Acceso denegado" }, { status: 403 });
  }

  const [roles, permissions] = await Promise.all([
    prisma.role.findMany({
      include: {
        rolePermissions: {
          include: { permission: true },
        },
        _count: { select: { users: true } },
      },
      orderBy: { name: "asc" },
    }),
    prisma.permission.findMany({
      orderBy: [{ module: "asc" }, { action: "asc" }],
    }),
  ]);

  return NextResponse.json({ roles, permissions });
}

export async function PATCH(req: Request) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "No autenticado" }, { status: 401 });
  }

  const allowed = await checkRolePermission(session.user.roleSlug, "users", "edit");
  if (!allowed) {
    return NextResponse.json({ error: "Acceso denegado" }, { status: 403 });
  }

  const { roleId, permissionId, isAllowed } = (await req.json()) as {
    roleId: string;
    permissionId: string;
    isAllowed: boolean;
  };

  if (!roleId || !permissionId || typeof isAllowed !== "boolean") {
    return NextResponse.json({ error: "Parámetros inválidos" }, { status: 400 });
  }

  const role = await prisma.role.findUnique({ where: { id: roleId } });
  if (!role) {
    return NextResponse.json({ error: "Rol no encontrado" }, { status: 404 });
  }
  if (role.slug === "SUPER_ADMIN") {
    return NextResponse.json(
      { error: "No se pueden revocar permisos de Super Administrador" },
      { status: 400 }
    );
  }

  await prisma.rolePermission.upsert({
    where: { roleId_permissionId: { roleId, permissionId } },
    update: { allowed: isAllowed },
    create: { roleId, permissionId, allowed: isAllowed },
  });

  await logAudit({
    userId: session.user.id,
    action: "PERMISSION_UPDATED",
    module: "users",
    entityType: "RolePermission",
    entityId: `${roleId}:${permissionId}`,
    details: { role: role.slug, isAllowed },
  });

  return NextResponse.json({ ok: true });
}
