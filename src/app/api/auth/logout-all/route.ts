import { NextResponse } from "next/server";
import { auth, signOut } from "@/auth";
import { prisma } from "@/lib/prisma";
import { logAudit } from "@/lib/audit";

export async function POST() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "No autenticado" }, { status: 401 });
  }

  await prisma.user.update({
    where: { id: session.user.id },
    data: { tokenVersion: { increment: 1 } },
  });

  await prisma.session.deleteMany({
    where: { userId: session.user.id },
  });

  await logAudit({
    userId: session.user.id,
    action: "LOGOUT_ALL_DEVICES",
    module: "auth",
    entityType: "User",
    entityId: session.user.id,
  });

  await signOut({ redirect: false });
  return NextResponse.json({
    message: "Todas las sesiones activas han sido cerradas.",
  });
}
