import { NextResponse } from "next/server";
import { getActor, hasPermission } from "@/lib/actor";
import { csvEscape } from "@/lib/csv";
import { prisma } from "@/lib/prisma";

export async function GET(request: Request) {
  const actor = await getActor();
  if (!actor) return NextResponse.redirect(new URL("/login", request.url));
  if (!hasPermission(actor, "export.documents")) {
    return new NextResponse("Forbidden", { status: 403 });
  }
  const documents = await prisma.document.findMany({
    include: { collection: true, user: true, _count: { select: { chunks: true } } },
    orderBy: { updatedAt: "desc" },
  });
  const header = ["id", "title", "body", "collection", "authorEmail", "chunks", "indexedAt", "createdAt", "updatedAt"];
  const lines = [header.join(",")];
  for (const document of documents) {
    lines.push(
      [
        document.id,
        document.title,
        document.body,
        document.collection?.name ?? "",
        document.user.email,
        String(document._count.chunks),
        document.indexedAt?.toISOString() ?? "",
        document.createdAt.toISOString(),
        document.updatedAt.toISOString(),
      ]
        .map(csvEscape)
        .join(","),
    );
  }
  return new NextResponse(lines.join("\n"), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="documents.csv"',
    },
  });
}
