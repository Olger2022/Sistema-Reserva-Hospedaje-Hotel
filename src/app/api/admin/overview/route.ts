import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { checkRolePermission } from "@/lib/auth/rbac";

export async function GET() {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "No autenticado" }, { status: 401 });
  }
  const allowed = await checkRolePermission(session.user.roleSlug, "dashboard", "view");
  if (!allowed) {
    return NextResponse.json({ error: "Acceso denegado" }, { status: 403 });
  }

  const now = new Date();
  const startOfDay = new Date(now);
  startOfDay.setHours(0, 0, 0, 0);
  const endOfDay = new Date(startOfDay.getTime() + 86400000);
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

  const [
    totalRooms,
    occupiedRooms,
    reservations,
    paymentsMonth,
    arrivalsToday,
    departuresToday,
    pendingTransfers,
    openTickets,
  ] = await Promise.all([
    prisma.room.count({ where: { isActive: true } }),
    prisma.room.count({ where: { isActive: true, status: "OCCUPIED" } }),
    prisma.reservation.findMany({
      include: { guest: true, rooms: { include: { roomType: true, room: true } } },
      orderBy: { createdAt: "desc" },
    }),
    prisma.payment.findMany({
      where: { status: "COMPLETED", createdAt: { gte: startOfMonth } },
    }),
    prisma.reservation.count({
      where: {
        checkIn: { gte: startOfDay, lt: endOfDay },
        status: { in: ["CONFIRMED", "PENDING"] },
      },
    }),
    prisma.reservation.count({
      where: {
        checkOut: { gte: startOfDay, lt: endOfDay },
        status: "CHECKED_IN",
      },
    }),
    prisma.payment.count({ where: { status: "UNDER_REVIEW" } }),
    prisma.maintenanceTicket.count({ where: { status: { in: ["OPEN", "IN_PROGRESS"] } } }),
  ]);

  const occupancyRate = totalRooms > 0 ? Math.round((occupiedRooms / totalRooms) * 100) : 0;
  const monthlyRevenue = paymentsMonth.reduce((sum, p) => sum + p.amount, 0);

  const activeReservations = reservations.filter((r) =>
    ["CONFIRMED", "CHECKED_IN", "CHECKED_OUT"].includes(r.status)
  );
  const totalRoomNightsSold = activeReservations.reduce(
    (sum, r) => sum + r.nights * Math.max(r.rooms.length, 1),
    0
  );
  const totalRoomRevenue = activeReservations.reduce((sum, r) => sum + r.subtotal, 0);
  const adr = totalRoomNightsSold > 0 ? Number((totalRoomRevenue / totalRoomNightsSold).toFixed(2)) : 0;
  const revpar = Number(((adr * occupancyRate) / 100).toFixed(2));
  const cancelledCount = reservations.filter((r) => r.status === "CANCELLED").length;

  // Group revenue by source for chart
  const bySourceMap = new Map<string, number>();
  for (const r of activeReservations) {
    bySourceMap.set(r.source, (bySourceMap.get(r.source) || 0) + r.totalAmount);
  }
  const revenueBySource = Array.from(bySourceMap.entries()).map(([source, total]) => ({
    source,
    total: Number(total.toFixed(2)),
  }));

  // Last 7 days trend
  const dailyTrend = Array.from({ length: 7 }).map((_, idx) => {
    const d = new Date(startOfDay.getTime() - (6 - idx) * 86400000);
    const label = d.toLocaleDateString("es-EC", { day: "2-digit", month: "short" });
    const dayEnd = new Date(d.getTime() + 86400000);
    const activeOnDay = activeReservations.filter(
      (r) => r.checkIn < dayEnd && r.checkOut > d
    );
    const occ = totalRooms > 0 ? Math.min(Math.round((activeOnDay.length / totalRooms) * 100), 100) : 0;
    const estRev = activeOnDay.reduce((s, r) => s + r.totalAmount / Math.max(r.nights, 1), 0);
    return { day: label, ocupacion: occ, ingresos: Number(estRev.toFixed(2)) };
  });

  return NextResponse.json({
    kpis: {
      totalRooms,
      occupiedRooms,
      occupancyRate,
      monthlyRevenue: Number(monthlyRevenue.toFixed(2)),
      adr,
      revpar,
      arrivalsToday,
      departuresToday,
      cancelledCount,
      pendingTransfers,
      openTickets,
      totalReservations: reservations.length,
    },
    revenueBySource,
    dailyTrend,
    recentReservations: reservations.slice(0, 6),
  });
}
