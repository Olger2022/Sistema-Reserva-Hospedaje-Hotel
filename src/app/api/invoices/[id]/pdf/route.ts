import { NextResponse } from "next/server";
import { generateInvoicePdfBuffer } from "@/lib/payments/invoice";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const pdfBuf = await generateInvoicePdfBuffer(id);
    return new NextResponse(new Uint8Array(pdfBuf), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="Factura-${id}.pdf"`,
      },
    });
  } catch {
    return NextResponse.json({ error: "Factura no encontrada" }, { status: 404 });
  }
}
