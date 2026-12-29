import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { getPublicHotelSettings } from "@/lib/settings";
import { MarcoAdministracion } from "@/components/administracion/marco-administracion";

export const dynamic = "force-dynamic";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();
  if (!session?.user) {
    redirect("/login?callbackUrl=/admin");
  }
  if (session.user.roleSlug === "GUEST") {
    redirect("/403");
  }

  const settings = await getPublicHotelSettings();

  return (
    <MarcoAdministracion
      hotelName={settings.hotel_name}
      user={{
        name: session.user.name || "Personal",
        email: session.user.email || "",
        roleSlug: session.user.roleSlug,
        roleName: session.user.roleName,
        permissions: session.user.permissions || [],
      }}
    >
      {children}
    </MarcoAdministracion>
  );
}
