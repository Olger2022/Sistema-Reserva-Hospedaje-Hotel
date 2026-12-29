import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { checkRolePermission } from "@/lib/auth/rbac";

export async function GET() {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "No autenticado" }, { status: 401 });
  const allowed = await checkRolePermission(session.user.roleSlug, "housekeeping", "view");
  if (!allowed) return NextResponse.json({ error: "Acceso denegado" }, { status: 403 });

  const [rooms, tasks, tickets, staff] = await Promise.all([
    prisma.room.findMany({ include: { roomType: true }, orderBy: { number: "asc" } }),
    prisma.housekeepingTask.findMany({
      include: { room: true, assignedTo: { select: { name: true, id: true } } },
      orderBy: { createdAt: "desc" },
    }),
    prisma.maintenanceTicket.findMany({
      include: { room: true, reportedBy: { select: { name: true } } },
      orderBy: { createdAt: "desc" },
    }),
    prisma.user.findMany({
      where: { role: { slug: { in: ["HOUSEKEEPING", "RECEPTIONIST", "MANAGER"] } } },
      select: { id: true, name: true },
    }),
  ]);

  return NextResponse.json({ rooms, tasks, tickets, staff });
}

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "No autenticado" }, { status: 401 });
  const allowed = await checkRolePermission(session.user.roleSlug, "housekeeping", "create");
  if (!allowed) return NextResponse.json({ error: "Acceso denegado" }, { status: 403 });

  const body = await req.json();

  if (body.kind === "TICKET") {
    const ticket = await prisma.maintenanceTicket.create({
      data: {
        roomId: body.roomId || null,
        reportedById: session.user.id,
        title: body.title,
        description: body.description || body.title,
        category: body.category || "GENERAL",
        priority: body.priority || "NORMAL",
      },
    });
    if (body.blockRoom && body.roomId) {
      await prisma.room.update({
        where: { id: body.roomId },
        data: { status: "MAINTENANCE" },
      });
    }
    return NextResponse.json({ ticket }, { status: 201 });
  }

  const task = await prisma.housekeepingTask.create({
    data: {
      roomId: body.roomId,
      assignedToId: body.assignedToId || null,
      taskType: body.taskType || "DAILY_CLEANING",
      priority: body.priority || "NORMAL",
      notes: body.notes,
    },
  });

  return NextResponse.json({ task }, { status: 201 });
}

export async function PATCH(req: Request) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "No autenticado" }, { status: 401 });
  const allowed = await checkRolePermission(session.user.roleSlug, "housekeeping", "edit");
  if (!allowed) return NextResponse.json({ error: "Acceso denegado" }, { status: 403 });

  const body = await req.json();

  if (body.kind === "TICKET") {
    const ticket = await prisma.maintenanceTicket.update({
      where: { id: body.id },
      data: {
        status: body.status,
        resolvedAt: body.status === "RESOLVED" ? new Date() : null,
      },
    });
    if (body.status === "RESOLVED" && ticket.roomId) {
      await prisma.room.update({
        where: { id: ticket.roomId },
        data: { status: "AVAILABLE" },
      });
    }
    return NextResponse.json({ ticket });
  }

  if (body.kind === "TASK") {
    const task = await prisma.housekeepingTask.update({
      where: { id: body.id },
      data: {
        status: body.status,
        completedAt: body.status === "COMPLETED" || body.status === "VERIFIED" ? new Date() : null,
      },
    });
    if (body.status === "VERIFIED" || body.status === "COMPLETED") {
      await prisma.room.update({
        where: { id: task.roomId },
        data: {
          cleaningStatus: "CLEAN",
          status: "AVAILABLE",
        },
      });
    }
    return NextResponse.json({ task });
  }

  return NextResponse.json({ error: "Tipo invalido" }, { status: 400 });
}
