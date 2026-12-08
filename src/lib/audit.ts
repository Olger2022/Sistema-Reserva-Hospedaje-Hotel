import { prisma } from "@/lib/prisma";
import { getRequestClientInfo } from "@/lib/security";

export interface AuditInput {
  userId?: string | null;
  action: string;
  module: string;
  entityType?: string;
  entityId?: string;
  details?: string | Record<string, unknown>;
}

export async function logAudit(input: AuditInput): Promise<void> {
  try {
    const { ipAddress, userAgent } = await getRequestClientInfo();
    const detailsStr =
      typeof input.details === "string"
        ? input.details
        : input.details
        ? JSON.stringify(input.details)
        : undefined;

    await prisma.auditLog.create({
      data: {
        userId: input.userId ?? null,
        action: input.action,
        module: input.module,
        entityType: input.entityType,
        entityId: input.entityId,
        details: detailsStr,
        ipAddress,
        userAgent,
      },
    });
  } catch (err) {
    console.error("[AuditLog Error]", err);
  }
}
