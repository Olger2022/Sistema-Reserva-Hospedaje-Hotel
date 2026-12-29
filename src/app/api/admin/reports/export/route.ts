import { NextResponse } from "next/server";
import * as XLSX from "xlsx";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { checkRolePermission } from "@/lib/auth/rbac";
import { getHotelSettings } from "@/lib/settings";
import { formatDateEC } from "@/lib/utils";
import { logAudit } from "@/lib/audit";

export async function GET(req: Request) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "No autenticado" }, { status: 401 });
  const allowed = await checkRolePermission(session.user.roleSlug, "reports", "export");
  if (!allowed) return NextResponse.json({ error: "Acceso denegado" }, { status: 403 });

  const { searchParams } = new URL(req.url);
  const type = searchParams.get("type") || "revenue";
  const format = (searchParams.get("format") || "csv").toLowerCase();
  const settings = await getHotelSettings();

  let title = "Reporte de Ingresos y Reservas";
  let headers: string[] = [];
  let rows: Array<Array<string | number>> = [];

  if (type === "revenue" || type === "occupancy" || type === "cancellations") {
    const reservations = await prisma.reservation.findMany({
      where: type === "cancellations" ? { status: "CANCELLED" } : undefined,
      include: { guest: true, rooms: { include: { room: true, roomType: true } } },
      orderBy: { checkIn: "desc" },
    });
    title =
      type === "cancellations"
        ? "Reporte de Cancelaciones"
        : type === "occupancy"
        ? "Reporte de Ocupacion por Reserva"
        : "Reporte de Ingresos";
    headers = ["Codigo", "Huesped", "Canal", "Habitacion", "Llegada", "Salida", "Noches", "Estado", "Total USD", "Pagado USD"];
    rows = reservations.map((r) => [
      r.code,
      `${r.guest.firstName} ${r.guest.lastName}`,
      r.source,
      r.rooms.map((rm) => `#${rm.room.number} ${rm.roomType.name}`).join(", "),
      formatDateEC(r.checkIn),
      formatDateEC(r.checkOut),
      r.nights,
      r.status,
      Number(r.totalAmount.toFixed(2)),
      Number(r.paidAmount.toFixed(2)),
    ]);
  } else if (type === "channels") {
    const reservations = await prisma.reservation.findMany({
      where: { status: { in: ["CONFIRMED", "CHECKED_IN", "CHECKED_OUT"] } },
    });
    title = "Reporte por Canales de Venta";
    const map = new Map<string, { count: number; total: number }>();
    for (const r of reservations) {
      const cur = map.get(r.source) || { count: 0, total: 0 };
      cur.count += 1;
      cur.total += r.totalAmount;
      map.set(r.source, cur);
    }
    headers = ["Canal", "Cantidad Reservas", "Ingresos Totales USD"];
    rows = Array.from(map.entries()).map(([src, val]) => [
      src,
      val.count,
      Number(val.total.toFixed(2)),
    ]);
  } else if (type === "housekeeping") {
    const tasks = await prisma.housekeepingTask.findMany({
      include: { room: true, assignedTo: true },
      orderBy: { createdAt: "desc" },
    });
    title = "Productividad Housekeeping";
    headers = ["Habitacion", "Tipo Tarea", "Prioridad", "Estado", "Responsable", "Fecha"];
    rows = tasks.map((t) => [
      `#${t.room.number}`,
      t.taskType,
      t.priority,
      t.status,
      t.assignedTo?.name || "Sin asignar",
      formatDateEC(t.createdAt),
    ]);
  }

  await logAudit({
    userId: session.user.id,
    action: "REPORT_EXPORTED",
    module: "reports",
    details: { type, format },
  });

  if (format === "csv") {
    const csvLines = [
      headers.join(","),
      ...rows.map((r) =>
        r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(",")
      ),
    ];
    return new NextResponse(csvLines.join("\r\n"), {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${type}-hospedaje-caballerito.csv"`,
      },
    });
  }

  if (format === "xlsx") {
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.aoa_to_sheet([headers, ...rows]);
    XLSX.utils.book_append_sheet(wb, ws, "Reporte");
    const buf = XLSX.write(wb, { type: "buffer", bookType: "xlsx" }) as Buffer;
    return new NextResponse(new Uint8Array(buf), {
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="${type}-hospedaje-caballerito.xlsx"`,
      },
    });
  }

  // PDF
  const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
  doc.setFillColor(20, 83, 45);
  doc.rect(0, 0, 297, 24, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(14);
  doc.text(`${settings.hotel_name} — ${title}`, 14, 12);
  doc.setFontSize(9);
  doc.text(
    `${settings.hotel_city}, ${settings.hotel_province} • Generado: ${formatDateEC(new Date())}`,
    14,
    18
  );

  autoTable(doc, {
    startY: 30,
    head: [headers],
    body: rows.map((r) => r.map(String)),
    headStyles: { fillColor: [20, 83, 45] },
    styles: { fontSize: 8 },
  });

  const pdfBuf = Buffer.from(doc.output("arraybuffer"));
  return new NextResponse(new Uint8Array(pdfBuf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${type}-hospedaje-caballerito.pdf"`,
    },
  });
}
