import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { generateTotpQrCode, generateTotpSecret } from "@/lib/auth/totp";
import { encryptSensitive } from "@/lib/security";
import { getHotelSettings } from "@/lib/settings";

export async function POST() {
  const session = await auth();
  if (!session?.user?.id || !session.user.email) {
    return NextResponse.json({ error: "No autenticado" }, { status: 401 });
  }

  const secret = generateTotpSecret();
  const settings = await getHotelSettings();
  const { otpauthUrl, qrDataUrl } = await generateTotpQrCode(
    session.user.email,
    secret,
    settings.hotel_name
  );

  await prisma.user.update({
    where: { id: session.user.id },
    data: {
      twoFactorSecret: encryptSensitive(secret),
    },
  });

  return NextResponse.json({
    secret,
    otpauthUrl,
    qrDataUrl,
  });
}
