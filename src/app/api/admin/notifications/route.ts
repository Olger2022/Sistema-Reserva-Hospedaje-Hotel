import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await auth();
  if (!session?.user || session.user.roleSlug === "GUEST") {
    return NextResponse.json({ error: "No autorizado" }, { status: 403 });
  }

  const notifications = await prisma.notification.findMany({
    where: {
      OR: [
        { userId: session.user.id },
        { roleSlug: session.user.roleSlug },
        { roleSlug: null, userId: null },
      ],
    },
    orderBy: { createdAt: "desc" },
    take: 15,
  });

  return NextResponse.json({
    notifications,
    unreadCount: notifications.filter((n) => !n.isRead).length,
  });
}

export async function PATCH() {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "No autorizado" }, { status: 401 });

  await prisma.notification.updateMany({
    where: {
      isRead: false,
      OR: [
        { userId: session.user.id },
        { roleSlug: session.user.roleSlug },
        { roleSlug: null, userId: null },
      ],
    },
    data: { isRead: true },
  });

  return NextResponse.json({ ok: true });
}
