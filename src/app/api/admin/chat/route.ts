import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { checkRolePermission } from "@/lib/auth/rbac";
import { sendWhatsAppCloudMessage } from "@/lib/whatsapp/cloud-api";

export async function GET() {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "No autenticado" }, { status: 401 });
  const allowed = await checkRolePermission(session.user.roleSlug, "chat", "view");
  if (!allowed) return NextResponse.json({ error: "Acceso denegado" }, { status: 403 });

  const [conversations, leads, totalBotMsgs, escalatedCount] = await Promise.all([
    prisma.chatConversation.findMany({
      include: {
        assignedTo: { select: { id: true, name: true } },
        messages: { orderBy: { createdAt: "asc" } },
      },
      orderBy: { lastMessageAt: "desc" },
    }),
    prisma.lead.findMany({ orderBy: { createdAt: "desc" }, take: 50 }),
    prisma.chatMessage.count({ where: { senderType: "BOT" } }),
    prisma.chatConversation.count({ where: { channel: "LIVE_CHAT" } }),
  ]);

  return NextResponse.json({
    conversations,
    leads,
    metrics: {
      totalConversations: conversations.length,
      waitingAgent: conversations.filter((c) => c.status === "WAITING_AGENT").length,
      whatsappThreads: conversations.filter((c) => c.channel === "WHATSAPP").length,
      totalBotMsgs,
      escalatedCount,
      totalLeads: leads.length,
    },
  });
}

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "No autenticado" }, { status: 401 });
  const allowed = await checkRolePermission(session.user.roleSlug, "chat", "create");
  if (!allowed) return NextResponse.json({ error: "Acceso denegado" }, { status: 403 });

  const body = (await req.json()) as {
    conversationId: string;
    content?: string;
    isInternalNote?: boolean;
    action?: "REPLY" | "ASSIGN_TO_ME" | "RESOLVE" | "SEND_WHATSAPP_TEMPLATE";
    toPhone?: string;
  };

  if (body.action === "ASSIGN_TO_ME") {
    await prisma.chatConversation.update({
      where: { id: body.conversationId },
      data: { assignedToId: session.user.id, status: "OPEN" },
    });
    return NextResponse.json({ ok: true });
  }

  if (body.action === "RESOLVE") {
    await prisma.chatConversation.update({
      where: { id: body.conversationId },
      data: { status: "RESOLVED" },
    });
    return NextResponse.json({ ok: true });
  }

  if (!body.content?.trim()) {
    return NextResponse.json({ error: "Contenido requerido" }, { status: 400 });
  }

  const conv = await prisma.chatConversation.findUnique({
    where: { id: body.conversationId },
  });
  if (!conv) return NextResponse.json({ error: "Conversacion no encontrada" }, { status: 404 });

  const msg = await prisma.chatMessage.create({
    data: {
      conversationId: conv.id,
      senderType: "AGENT",
      senderId: session.user.id,
      content: body.content.trim(),
      isInternalNote: Boolean(body.isInternalNote),
    },
  });

  if (!body.isInternalNote) {
    await prisma.chatConversation.update({
      where: { id: conv.id },
      data: {
        status: "OPEN",
        assignedToId: conv.assignedToId || session.user.id,
        lastMessageAt: new Date(),
      },
    });

    if (conv.channel === "WHATSAPP" && conv.guestPhone) {
      await sendWhatsAppCloudMessage({
        toPhone: conv.guestPhone,
        text: body.content.trim(),
      });
    }
  }

  return NextResponse.json({ message: msg });
}
