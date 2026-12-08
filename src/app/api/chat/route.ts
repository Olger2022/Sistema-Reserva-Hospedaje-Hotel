import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { generateChatbotResponse } from "@/lib/ai/chatbot";
import { sanitizeInput } from "@/lib/security";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const sessionKey = searchParams.get("sessionKey");
  if (!sessionKey) {
    return NextResponse.json({ messages: [], status: "BOT" });
  }

  const conv = await prisma.chatConversation.findUnique({
    where: { sessionKey },
    include: {
      messages: {
        where: { isInternalNote: false },
        orderBy: { createdAt: "asc" },
      },
    },
  });

  return NextResponse.json({
    conversationId: conv?.id ?? null,
    status: conv?.status ?? "BOT",
    messages: conv?.messages ?? [],
  });
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      sessionKey: string;
      message?: string;
      action?: "MESSAGE" | "ESCALATE_HUMAN" | "CAPTURE_LEAD";
      currentPage?: string;
      lead?: { name: string; email?: string; phone?: string };
    };

    if (!body.sessionKey) {
      return NextResponse.json({ error: "sessionKey requerido" }, { status: 400 });
    }

    let conv = await prisma.chatConversation.findUnique({
      where: { sessionKey: body.sessionKey },
    });

    if (!conv) {
      conv = await prisma.chatConversation.create({
        data: {
          sessionKey: body.sessionKey,
          channel: "AI_WIDGET",
          status: "BOT",
          currentPage: body.currentPage || "/",
        },
      });
    }

    if (body.action === "CAPTURE_LEAD" && body.lead?.name) {
      await prisma.chatConversation.update({
        where: { id: conv.id },
        data: {
          guestName: sanitizeInput(body.lead.name),
          guestEmail: body.lead.email ? sanitizeInput(body.lead.email) : null,
          guestPhone: body.lead.phone ? sanitizeInput(body.lead.phone) : null,
        },
      });

      await prisma.lead.create({
        data: {
          name: sanitizeInput(body.lead.name),
          email: body.lead.email ? sanitizeInput(body.lead.email) : null,
          phone: body.lead.phone ? sanitizeInput(body.lead.phone) : null,
          source: "CHATBOT",
          conversationId: conv.id,
          interest: `Página: ${body.currentPage || "/"}`,
        },
      });

      return NextResponse.json({ ok: true });
    }

    if (body.action === "ESCALATE_HUMAN") {
      await prisma.chatConversation.update({
        where: { id: conv.id },
        data: {
          channel: "LIVE_CHAT",
          status: "WAITING_AGENT",
          lastMessageAt: new Date(),
        },
      });

      const sysMsg = await prisma.chatMessage.create({
        data: {
          conversationId: conv.id,
          senderType: "SYSTEM",
          content:
            "Has solicitado hablar con un asesor en vivo. Un recepcionista de Hospedaje Caballerito te atenderá en breve.",
        },
      });

      await prisma.notification.create({
        data: {
          roleSlug: "RECEPTIONIST",
          title: "Chat en vivo en espera",
          message: `${conv.guestName || "Un visitante"} solicitó atención humana.`,
          type: "ALERT",
          link: "/admin/chat",
        },
      });

      return NextResponse.json({ status: "WAITING_AGENT", message: sysMsg });
    }

    if (!body.message?.trim()) {
      return NextResponse.json({ error: "Mensaje vacío" }, { status: 400 });
    }

    const cleanMsg = sanitizeInput(body.message);
    await prisma.chatMessage.create({
      data: {
        conversationId: conv.id,
        senderType: "GUEST",
        content: cleanMsg,
      },
    });

    await prisma.chatConversation.update({
      where: { id: conv.id },
      data: { lastMessageAt: new Date() },
    });

    // If conversation is already in live agent mode, don't generate bot auto-reply
    if (conv.status === "OPEN" || conv.status === "WAITING_AGENT") {
      return NextResponse.json({ status: conv.status, botReply: null });
    }

    const aiRes = await generateChatbotResponse(cleanMsg);
    const botMessage = await prisma.chatMessage.create({
      data: {
        conversationId: conv.id,
        senderType: "BOT",
        content: aiRes.reply,
        metadata: aiRes.suggestedAction
          ? JSON.stringify(aiRes.suggestedAction)
          : null,
      },
    });

    return NextResponse.json({
      status: conv.status,
      botReply: botMessage,
      suggestedAction: aiRes.suggestedAction,
    });
  } catch (error) {
    console.error("[Chat API Error]", error);
    return NextResponse.json({ error: "Error en chat" }, { status: 500 });
  }
}
