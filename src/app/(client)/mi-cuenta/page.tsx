import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { getPublicHotelSettings } from "@/lib/settings";
import { BarraNavegacion } from "@/components/publico/barra-navegacion";
import { PiePagina } from "@/components/publico/pie-pagina";
import { PanelMiCuenta } from "@/components/cliente/panel-mi-cuenta";

export const dynamic = "force-dynamic";

export default async function MiCuentaPage() {
  const session = await auth();
  if (!session?.user?.id) {
    redirect("/login?callbackUrl=/mi-cuenta");
  }

  const [settings, user, reservations, auditLogs] = await Promise.all([
    getPublicHotelSettings(),
    prisma.user.findUnique({
      where: { id: session.user.id },
      include: { role: true },
    }),
    prisma.reservation.findMany({
      where: {
        OR: [
          { userId: session.user.id },
          { guest: { email: session.user.email || "" } },
        ],
      },
      include: {
        rooms: { include: { roomType: true, room: true } },
        invoices: { select: { id: true } },
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.auditLog.findMany({
      where: { userId: session.user.id },
      orderBy: { createdAt: "desc" },
      take: 10,
    }),
  ]);

  if (!user) redirect("/login");

  return (
    <div className="min-h-screen flex flex-col">
      <BarraNavegacion settings={settings} />
      <main className="flex-1 mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8 w-full space-y-6">
        <div>
          <h1 className="text-3xl font-extrabold">Mi Cuenta</h1>
          <p className="text-muted-foreground text-sm">
            Gestiona tus reservaciones, comprobantes y seguridad en {settings.hotel_name}.
          </p>
        </div>

        <PanelMiCuenta
          user={{
            id: user.id,
            name: user.name,
            email: user.email,
            phone: user.phone,
            documentType: user.documentType,
            documentNumber: user.documentNumber,
            twoFactorEnabled: user.twoFactorEnabled,
            roleName: user.role?.name || "Huesped",
          }}
          reservations={reservations.map((r) => ({
            id: r.id,
            code: r.code,
            status: r.status,
            checkIn: r.checkIn.toISOString(),
            checkOut: r.checkOut.toISOString(),
            nights: r.nights,
            totalAmount: r.totalAmount,
            paidAmount: r.paidAmount,
            currency: r.currency,
            roomNames: r.rooms.map((rm) => `${rm.roomType.name} (#${rm.room.number})`),
            invoiceId: r.invoices[0]?.id ?? null,
          }))}
          auditLogs={auditLogs.map((a) => ({
            id: a.id,
            action: a.action,
            details: a.details,
            ipAddress: a.ipAddress,
            createdAt: a.createdAt.toISOString(),
          }))}
        />
      </main>
      <PiePagina settings={settings} />
    </div>
  );
}
