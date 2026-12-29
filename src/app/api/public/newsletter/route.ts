import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";

const schema = z.object({
  email: z.string().email(),
  name: z.string().max(100).optional(),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Correo invalido" }, { status: 400 });
    }

    const email = parsed.data.email.toLowerCase().trim();
    await prisma.newsletterSubscriber.upsert({
      where: { email },
      update: { isActive: true, consentGiven: true },
      create: {
        email,
        name: parsed.data.name,
        isActive: true,
        consentGiven: true,
      },
    });

    return NextResponse.json({ message: "Suscripcion confirmada" });
  } catch (error) {
    console.error("[Newsletter Error]", error);
    return NextResponse.json({ error: "Error interno" }, { status: 500 });
  }
}
