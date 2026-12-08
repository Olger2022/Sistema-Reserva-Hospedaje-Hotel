import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { checkRolePermission } from "@/lib/auth/rbac";
import { logAudit } from "@/lib/audit";

export async function GET() {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "No autenticado" }, { status: 401 });
  const allowed = await checkRolePermission(session.user.roleSlug, "settings", "view");
  if (!allowed) return NextResponse.json({ error: "Acceso denegado" }, { status: 403 });

  const settings = await prisma.setting.findMany({
    orderBy: [{ group: "asc" }, { key: "asc" }],
  });
  return NextResponse.json({ settings });
}

export async function PATCH(req: Request) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "No autenticado" }, { status: 401 });
  const allowed = await checkRolePermission(session.user.roleSlug, "settings", "edit");
  if (!allowed) return NextResponse.json({ error: "Acceso denegado" }, { status: 403 });

  const { updates } = (await req.json()) as {
    updates: Array<{ key: string; value: string }>;
  };

  for (const item of updates) {
    await prisma.setting.upsert({
      where: { key: item.key },
      update: { value: String(item.value) },
      create: {
        key: item.key,
        value: String(item.value),
        type: Number.isFinite(Number(item.value)) && item.key.includes("rate") ? "NUMBER" : "STRING",
        group: "HOTEL",
        isPublic: true,
      },
    });
  }

  await logAudit({
    userId: session.user.id,
    action: "SETTINGS_UPDATED",
    module: "settings",
    details: { count: updates.length },
  });

  return NextResponse.json({ ok: true });
}
