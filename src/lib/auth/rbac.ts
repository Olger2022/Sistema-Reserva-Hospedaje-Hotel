import { prisma } from "@/lib/prisma";

export const ADMIN_MODULES = [
  "dashboard",
  "reservations",
  "rooms",
  "rates",
  "guests",
  "promotions",
  "payments",
  "housekeeping",
  "services",
  "reviews",
  "content",
  "communications",
  "users",
  "settings",
  "reports",
  "chat",
] as const;

export type AdminModule = (typeof ADMIN_MODULES)[number];
export type PermissionAction = "view" | "create" | "edit" | "delete" | "export";

export async function getPermissionsForRoleSlug(
  roleSlug: string
): Promise<string[]> {
  if (roleSlug === "SUPER_ADMIN") {
    const all: string[] = [];
    for (const m of ADMIN_MODULES) {
      for (const a of ["view", "create", "edit", "delete", "export"]) {
        all.push(`${m}:${a}`);
      }
    }
    return all;
  }

  const role = await prisma.role.findUnique({
    where: { slug: roleSlug },
    include: {
      rolePermissions: {
        where: { allowed: true },
        include: { permission: true },
      },
    },
  });

  if (!role) return [];
  return role.rolePermissions.map(
    (rp) => `${rp.permission.module}:${rp.permission.action}`
  );
}

export async function checkRolePermission(
  roleSlug: string,
  module: AdminModule,
  action: PermissionAction
): Promise<boolean> {
  if (roleSlug === "SUPER_ADMIN") return true;
  if (roleSlug === "GUEST") return false;

  const perms = await getPermissionsForRoleSlug(roleSlug);
  return perms.includes(`${module}:${action}`);
}

export function canAccessModuleFromList(
  permissions: string[],
  roleSlug: string,
  module: string,
  action: PermissionAction = "view"
): boolean {
  if (roleSlug === "SUPER_ADMIN") return true;
  if (roleSlug === "GUEST") return false;
  return permissions.includes(`${module}:${action}`);
}
