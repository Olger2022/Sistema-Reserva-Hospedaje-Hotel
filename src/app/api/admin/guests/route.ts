import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { checkRolePermission } from "@/lib/auth/rbac";
import { logAudit } from "@/lib/audit";

export async function GET() {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "No autenticado" }, { status: 401 });
  const allowed = await checkRolePermission(session.user.roleSlug, "guests", "view");
  if (!allowed) return NextResponse.json({ error: "Acceso denegado" }, { status: 403 });

  const guests = await prisma.guest.findMany({
    include: { _count: { select: { reservations: true } } },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json({ guests });
}

export async function PATCH(req: Request) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "No autenticado" }, { status: 401 });
  const allowed = await checkRolePermission(session.user.roleSlug, "guests", "edit");
  if (!allowed) return NextResponse.json({ error: "Acceso denegado" }, { status: 403 });

  const body = await req.json();
  const updated = await prisma.guest.update({
    where: { id: body.guestId },
    data: {
      ...(typeof body.isBlacklisted === "boolean"
        ? {
            isBlacklisted: body.isBlacklisted,
            blacklistReason: body.blacklistReason || null,
          }
        : {}),
      ...(typeof body.loyaltyPoints === "number"
        ? { loyaltyPoints: body.loyaltyPoints }
        : {}),
      ...(body.loyaltyTier ? { loyaltyTier: body.loyaltyTier } : {}),
      ...(typeof body.preferences === "string"
        ? { preferences: body.preferences }
        : {}),
      ...(typeof body.notes === "string" ? { notes: body.notes } : {}),
    },
  });

  await logAudit({
    userId: session.user.id,
    action: "GUEST_CRM_UPDATED",
    module: "guests",
    entityType: "Guest",
    entityId: updated.id,
    details: { isBlacklisted: updated.isBlacklisted, tier: updated.loyaltyTier },
  });

  return NextResponse.json({ guest: updated });
}
