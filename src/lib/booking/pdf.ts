import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import QRCode from "qrcode";
import { getHotelSettings } from "@/lib/settings";
import { formatCurrency, formatDateEC } from "@/lib/utils";

export async function generateReservationPdfBuffer(reservation: {
  code: string;
  status: string;
  checkIn: Date;
  checkOut: Date;
  nights: number;
  adults: number;
  children: number;
  subtotal: number;
  extrasTotal: number;
  discountAmount: number;
  taxRate: number;
  taxAmount: number;
  totalAmount: number;
  paidAmount: number;
  specialRequests?: string | null;
  guest: {
    firstName: string;
    lastName: string;
    email: string;
    phone?: string | null;
    documentType: string;
    documentNumber?: string | null;
  };
  rooms: Array<{
    nightlyRate: number;
    nights: number;
    subtotal: number;
    room: { number: string };
    roomType: { name: string };
  }>;
  extras: Array<{
    quantity: number;
    unitPrice: number;
    totalPrice: number;
    extraService: { name: string };
  }>;
}): Promise<Buffer> {
  const settings = await getHotelSettings();
  const doc = new jsPDF({ unit: "mm", format: "a4" });

  // Header band
  doc.setFillColor(20, 83, 45); // Amazonian deep green #14532d
  doc.rect(0, 0, 210, 34, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(18);
  doc.text(settings.hotel_name, 14, 15);
  doc.setFontSize(9);
  doc.text(
    `${settings.hotel_address} • ${settings.hotel_city}, ${settings.hotel_province}, ${settings.hotel_country}`,
    14,
    22
  );
  doc.text(
    `Tel/WhatsApp: ${settings.hotel_whatsapp} • ${settings.hotel_email} • RUC: ${settings.hotel_ruc}`,
    14,
    28
  );

  // QR Code
  const verifyUrl = `${process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"}/reservar/confirmacion/${reservation.code}`;
  const qrDataUrl = await QRCode.toDataURL(verifyUrl, { margin: 1, width: 120 });
  doc.addImage(qrDataUrl, "PNG", 168, 40, 28, 28);

  // Reservation Info
  doc.setTextColor(24, 35, 28);
  doc.setFontSize(14);
  doc.text(`Comprobante de Reserva: ${reservation.code}`, 14, 46);
  doc.setFontSize(10);
  doc.text(`Estado: ${reservation.status}`, 14, 53);
  doc.text(
    `Huésped: ${reservation.guest.firstName} ${reservation.guest.lastName} (${reservation.guest.documentType}: ${reservation.guest.documentNumber || "N/A"})`,
    14,
    59
  );
  doc.text(`Correo: ${reservation.guest.email} | Tel: ${reservation.guest.phone || "N/A"}`, 14, 65);
  doc.text(
    `Estadía: ${formatDateEC(reservation.checkIn)} al ${formatDateEC(reservation.checkOut)} (${reservation.nights} noches) • ${reservation.adults} adultos, ${reservation.children} niños`,
    14,
    71
  );

  const tableRows: Array<[string, string, string, string]> = reservation.rooms.map((r) => [
    `${r.roomType.name} (Hab. #${r.room.number})`,
    `${r.nights} noches`,
    formatCurrency(r.nightlyRate, settings.currency),
    formatCurrency(r.subtotal, settings.currency),
  ]);

  for (const ex of reservation.extras) {
    tableRows.push([
      `Extra: ${ex.extraService.name}`,
      `${ex.quantity}`,
      formatCurrency(ex.unitPrice, settings.currency),
      formatCurrency(ex.totalPrice, settings.currency),
    ]);
  }

  autoTable(doc, {
    startY: 78,
    head: [["Concepto", "Cant.", "Precio Unit.", "Subtotal"]],
    body: tableRows,
    headStyles: { fillColor: [20, 83, 45] },
    styles: { fontSize: 9 },
  });

  const finalY = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY || 130;
  let y = finalY + 10;

  doc.setFontSize(10);
  doc.text(`Subtotal Alojamiento + Extras: ${formatCurrency(reservation.subtotal + reservation.extrasTotal, settings.currency)}`, 120, y);
  y += 6;
  if (reservation.discountAmount > 0) {
    doc.text(`Descuento aplicado: -${formatCurrency(reservation.discountAmount, settings.currency)}`, 120, y);
    y += 6;
  }
  doc.text(`IVA (${reservation.taxRate}%): ${formatCurrency(reservation.taxAmount, settings.currency)}`, 120, y);
  y += 6;
  doc.setFontSize(12);
  doc.text(`Total Reserva: ${formatCurrency(reservation.totalAmount, settings.currency)}`, 120, y);
  y += 6;
  doc.setFontSize(10);
  doc.text(`Pagado: ${formatCurrency(reservation.paidAmount, settings.currency)}`, 120, y);
  y += 6;
  doc.text(
    `Saldo pendiente: ${formatCurrency(Math.max(reservation.totalAmount - reservation.paidAmount, 0), settings.currency)}`,
    120,
    y
  );

  if (reservation.specialRequests) {
    doc.setFontSize(9);
    doc.text(`Solicitudes especiales: ${reservation.specialRequests}`, 14, y + 12, { maxWidth: 180 });
  }

  doc.setFontSize(8);
  doc.setTextColor(100, 100, 100);
  doc.text(
    `Check-in: ${settings.check_in_time} | Check-out: ${settings.check_out_time} | Cancelación gratuita hasta ${settings.cancellation_hours}h antes.`,
    14,
    280
  );

  return Buffer.from(doc.output("arraybuffer"));
}
