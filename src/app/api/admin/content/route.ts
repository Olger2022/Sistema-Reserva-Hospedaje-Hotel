import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { checkRolePermission } from "@/lib/auth/rbac";
import { slugify } from "@/lib/utils";

export async function GET() {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "No autenticado" }, { status: 401 });

  const canContent = await checkRolePermission(session.user.roleSlug, "content", "view");
  const canReviews = await checkRolePermission(session.user.roleSlug, "reviews", "view");
  if (!canContent && !canReviews) {
    return NextResponse.json({ error: "Acceso denegado" }, { status: 403 });
  }

  const [reviews, posts, faqs, templates] = await Promise.all([
    prisma.review.findMany({ include: { roomType: true }, orderBy: { createdAt: "desc" } }),
    prisma.blogPost.findMany({ orderBy: { createdAt: "desc" } }),
    prisma.faq.findMany({ orderBy: { sortOrder: "asc" } }),
    prisma.messageTemplate.findMany({ orderBy: { code: "asc" } }),
  ]);

  return NextResponse.json({ reviews, posts, faqs, templates });
}

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "No autenticado" }, { status: 401 });
  const allowed = await checkRolePermission(session.user.roleSlug, "content", "create");
  if (!allowed) return NextResponse.json({ error: "Acceso denegado" }, { status: 403 });

  const body = await req.json();

  if (body.kind === "BLOG") {
    const post = await prisma.blogPost.create({
      data: {
        title: body.title,
        slug: `${slugify(body.title)}-${Date.now().toString().slice(-3)}`,
        excerpt: body.excerpt || body.content?.slice(0, 140) || "",
        content: body.content,
        coverImage: body.coverImage || null,
        category: body.category || "Turismo Amazonico",
        authorName: session.user.name || "Hospedaje Caballerito",
      },
    });
    return NextResponse.json({ post }, { status: 201 });
  }

  if (body.kind === "FAQ") {
    const faq = await prisma.faq.create({
      data: {
        question: body.question,
        answer: body.answer,
        category: body.category || "GENERAL",
        sortOrder: Number(body.sortOrder || 10),
      },
    });
    return NextResponse.json({ faq }, { status: 201 });
  }

  return NextResponse.json({ error: "Tipo invalido" }, { status: 400 });
}

export async function PATCH(req: Request) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "No autenticado" }, { status: 401 });

  const body = await req.json();

  if (body.kind === "REVIEW") {
    const allowed = await checkRolePermission(session.user.roleSlug, "reviews", "edit");
    if (!allowed) return NextResponse.json({ error: "Acceso denegado" }, { status: 403 });

    const updated = await prisma.review.update({
      where: { id: body.id },
      data: {
        ...(body.status ? { status: body.status } : {}),
        ...(typeof body.adminReply === "string"
          ? { adminReply: body.adminReply, repliedAt: new Date() }
          : {}),
      },
    });
    return NextResponse.json({ review: updated });
  }

  if (body.kind === "TEMPLATE") {
    const allowed = await checkRolePermission(session.user.roleSlug, "communications", "edit");
    if (!allowed) return NextResponse.json({ error: "Acceso denegado" }, { status: 403 });

    const updated = await prisma.messageTemplate.update({
      where: { id: body.id },
      data: { subject: body.subject, body: body.body },
    });
    return NextResponse.json({ template: updated });
  }

  return NextResponse.json({ error: "Accion invalida" }, { status: 400 });
}
