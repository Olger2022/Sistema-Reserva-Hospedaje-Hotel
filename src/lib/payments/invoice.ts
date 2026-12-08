import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { prisma } from "@/lib/prisma";
import { getHotelSettings } from "@/lib/settings";
import { formatCurrency, formatDateEC } from "@/lib/utils";

/**
 * Generates an Ecuador SRI 49-digit access key (Modulo 11) ready for XML electronic invoicing.
 */
export function generateSriAccessKey(params: {
  issuedAt: Date;
  ruc: string;
  environment: string; // "1" Pruebas | "2" Producción
  establishment: string;
  emissionPoint: string;
  sequential: string;
}): string {
  const dd = String(params.issuedAt.getDate()).padStart(2, "0");
  const mm = String(params.issuedAt.getMonth() + 1).padStart(2, "0");
  const yyyy = String(params.issuedAt.getFullYear());
  const fecha = `${dd}${mm}${yyyy}`; // 8 digits
  const tipoComprobante = "01"; // Factura
  const ruc = params.ruc.padStart(13, "0").slice(0, 13);
  const ambiente = params.environment === "PRODUCCION" ? "2" : "1";
  const serie = `${params.establishment.padStart(3, "0")}${params.emissionPoint.padStart(3, "0")}`;
  const seq = params.sequential.padStart(9, "0");
  const codigoNumerico = "12345678";
  const tipoEmision = "1";

  const base48 = `${fecha}${tipoComprobante}${ruc}${ambiente}${serie}${seq}${codigoNumerico}${tipoEmision}`;

  // Modulo 11 check digit
  let factor = 2;
  let sum = 0;
  for (let i = base48.length - 1; i >= 0; i--) {
    sum += Number(base48[i]) * factor;
    factor = factor === 7 ? 2 : factor + 1;
  }
  const mod = 11 - (sum % 11);
  const digito = mod === 11 ? 0 : mod === 10 ? 1 : mod;
  return `${base48}${digito}`;
}

export async function issueSequentialInvoice(reservationId: string) {
  const existing = await prisma.invoice.findFirst({
    where: { reservationId },
  });
  if (existing) return existing;

  const reservation = await prisma.reservation.findUnique({
    where: { id: reservationId },
    include: { guest: true },
  });
  if (!reservation) throw new Error("Reserva no encontrada para facturar");

  const settings = await getHotelSettings();

  const invoice = await prisma.$transaction(async (tx) => {
    const seqSetting = await tx.setting.findUnique({
      where: { key: "invoice_sequence" },
    });
    const nextSeq = seqSetting ? Number(seqSetting.value) + 1 : 1;

    await tx.setting.upsert({
      where: { key: "invoice_sequence" },
      update: { value: String(nextSeq) },
      create: {
        key: "invoice_sequence",
        value: String(nextSeq),
        type: "NUMBER",
        group: "TAX",
        label: "Secuencial de facturación",
        isPublic: false,
      },
    });

    const est = String(settings.sri_establishment || "001").padStart(3, "0");
    const pto = String(settings.sri_emission_point || "001").padStart(3, "0");
    const seqStr = String(nextSeq).padStart(9, "0");
    const invoiceNumber = `${est}-${pto}-${seqStr}`;
    const now = new Date();

    const sriAccessKey = generateSriAccessKey({
      issuedAt: now,
      ruc: String(settings.hotel_ruc),
      environment: String(settings.sri_environment || "PRUEBAS"),
      establishment: est,
      emissionPoint: pto,
      sequential: seqStr,
    });

    return tx.invoice.create({
      data: {
        invoiceNumber,
        reservationId: reservation.id,
        guestId: reservation.guestId,
        customerName: `${reservation.guest.firstName} ${reservation.guest.lastName}`,
        customerDocument: reservation.guest.documentNumber || "9999999999999",
        customerDocumentType: reservation.guest.documentType || "CEDULA",
        customerEmail: reservation.guest.email,
        customerAddress: reservation.guest.address || reservation.guest.city || "Ecuador",
        subtotal: reservation.subtotal + reservation.extrasTotal,
        taxRate: reservation.taxRate,
        taxAmount: reservation.taxAmount,
        discountAmount: reservation.discountAmount,
        totalAmount: reservation.totalAmount,
        sriAccessKey,
        sriStatus: "READY",
        issuedAt: now,
      },
    });
  });

  return invoice;
}

export async function generateInvoicePdfBuffer(invoiceId: string): Promise<Buffer> {
  const invoice = await prisma.invoice.findUnique({
    where: { id: invoiceId },
    include: {
      reservation: {
        include: {
          rooms: { include: { room: true, roomType: true } },
          extras: { include: { extraService: true } },
        },
      },
    },
  });

  if (!invoice) throw new Error("Factura no encontrada");

  const settings = await getHotelSettings();
  const doc = new jsPDF({ unit: "mm", format: "a4" });

  doc.setFillColor(20, 83, 45);
  doc.rect(0, 0, 210, 32, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(16);
  doc.text(settings.hotel_name, 14, 14);
  doc.setFontSize(9);
  doc.text(`RUC: ${settings.hotel_ruc} | ${settings.hotel_address}, ${settings.hotel_city}`, 14, 21);
  doc.text(`COMPROBANTE DE VENTA / PRE-FACTURA ELECTRÓNICA SRI # ${invoice.invoiceNumber}`, 14, 27);

  doc.setTextColor(24, 35, 28);
  doc.setFontSize(10);
  doc.text(`Cliente: ${invoice.customerName}`, 14, 42);
  doc.text(`${invoice.customerDocumentType}: ${invoice.customerDocument}`, 14, 48);
  doc.text(`Correo: ${invoice.customerEmail}`, 14, 54);
  doc.text(`Fecha Emisión: ${formatDateEC(invoice.issuedAt)}`, 14, 60);
  doc.setFontSize(8);
  doc.text(`Clave Acceso SRI (49 dígitos): ${invoice.sriAccessKey || "PENDIENTE"}`, 14, 67);

  const rows: Array<[string, string, string, string]> = invoice.reservation.rooms.map((r) => [
    `Hospedaje ${r.roomType.name} (Hab ${r.room.number})`,
    `${r.nights}`,
    formatCurrency(r.nightlyRate, settings.currency),
    formatCurrency(r.subtotal, settings.currency),
  ]);

  for (const ex of invoice.reservation.extras) {
    rows.push([
      ex.extraService.name,
      `${ex.quantity}`,
      formatCurrency(ex.unitPrice, settings.currency),
      formatCurrency(ex.totalPrice, settings.currency),
    ]);
  }

  autoTable(doc, {
    startY: 74,
    head: [["Descripción", "Cant.", "P. Unitario", "Total"]],
    body: rows,
    headStyles: { fillColor: [20, 83, 45] },
  });

  const finalY = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY || 130;
  doc.setFontSize(10);
  doc.text(`Subtotal: ${formatCurrency(invoice.subtotal, settings.currency)}`, 135, finalY + 10);
  doc.text(`Descuento: -${formatCurrency(invoice.discountAmount, settings.currency)}`, 135, finalY + 16);
  doc.text(`IVA (${invoice.taxRate}%): ${formatCurrency(invoice.taxAmount, settings.currency)}`, 135, finalY + 22);
  doc.setFontSize(12);
  doc.text(`TOTAL USD: ${formatCurrency(invoice.totalAmount, settings.currency)}`, 135, finalY + 30);

  return Buffer.from(doc.output("arraybuffer"));
}
