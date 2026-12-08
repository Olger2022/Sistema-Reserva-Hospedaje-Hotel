import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const mode = searchParams.get("hub.mode");
  const token = searchParams.get("hub.verify_token");
  const challenge = searchParams.get("hub.challenge");

  const expected = process.env.WHATSAPP_VERIFY_TOKEN || "caballerito_whatsapp_verify_2026";
  if (mode === "subscribe" && token === expected) {
    return new NextResponse(challenge || "", { status: 200 });
  }
  return NextResponse.json({ error: "Verificación fallida" }, { status: 403 });
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const entry = body.entry?.[0];
    const change = entry?.changes?.[0]?.value;
    const messages = change?.messages;

    if (Array.isArray(messages)) {
      for (const msg of messages) {
        const from = msg.from as string;
        const text = msg.text?.body || "[Mensaje multimedia de WhatsApp]";
        const contactName =
          change?.contacts?.[0]?.profile?.name || `WhatsApp +${from}`;
        const sessionKey = `wa_${from}`;

        let conv = await prisma.chatConversation.findUnique({
          where: { sessionKey },
        });
        if (!conv) {
          conv = await prisma.chatConversation.create({
            data: {
              sessionKey,
              channel: "WHATSAPP",
              status: "WAITING_AGENT",
              guestName: contactName,
              guestPhone: `+${from}`,
            },
          });
        }

        await prisma.chatMessage.create({
          data: {
            conversationId: conv.id,
            senderType: "GUEST",
            content: text,
            externalMessageId: msg.id,
          },
        });

        await prisma.chatConversation.update({
          where: { id: conv.id },
          data: { lastMessageAt: new Date(), status: "OPEN" },
        });
      }
    }

    return NextResponse.json({ received: true });
  } catch (error) {
    console.error("[WhatsApp Webhook Error]", error);
    return NextResponse.json({ error: "Error webhook" }, { status: 500 });
  }
}
