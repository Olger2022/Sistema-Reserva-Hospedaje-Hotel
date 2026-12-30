import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET() {
  const startedAt = Date.now();
  try {
    await prisma.$queryRaw`SELECT 1`;
    return NextResponse.json({
      status: "ok",
      service: "hospedaje-caballerito",
      database: "connected",
      platform: process.env.RENDER
        ? "render"
        : process.env.VERCEL
          ? "vercel"
          : "local",
      latencyMs: Date.now() - startedAt,
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    return NextResponse.json(
      {
        status: "error",
        database: "disconnected",
        error: String(err),
        timestamp: new Date().toISOString(),
      },
      { status: 500 }
    );
  }
}
