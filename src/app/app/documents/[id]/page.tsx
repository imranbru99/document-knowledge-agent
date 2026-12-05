import Link from "next/link";
import { notFound } from "next/navigation";
import { requireActor } from "@/lib/actor";
import { canDeleteDocument, canEditDocument } from "@/lib/access";
import { prisma } from "@/lib/prisma";
import { ConfirmSubmit } from "@/components/confirm-submit";
import { Prose } from "@/components/prose";
import { PageIntro, QueryBanner } from "@/components/ui";
import { formatDateTime } from "@/lib/format";
import { one, type SearchParams } from "@/lib/query";
import { deleteDocument, enqueueOwnIndex } from "@/server/library-actions";

export default async function DocumentPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<SearchParams>;
}) {
  const actor = await requireActor();
  const { id } = await params;
  const query = await searchParams;
  const document = await prisma.document.findUnique({
    where: { id },
    include: { collection: true, user: true, chunks: { orderBy: { position: "asc" } } },
  });
  if (!document) notFound();
  const canEdit = canEditDocument(actor, document.userId);
  const canDelete = canDeleteDocument(actor, document.userId);

  return (
    <div className="grid gap-6">
      <PageIntro
        eyebrow={document.collection?.name ?? "Unfiled"}
        title={document.title}
        lede={`${document.user.name} · ${document.chunks.length} chunks · ${
          document.indexedAt ? `indexed ${formatDateTime(document.indexedAt)}` : "not indexed yet"
        }`}
        actions={
          <>
            {canEdit ? (
              <Link className="btn btn-primary" href={`/app/documents/${document.id}/edit`}>
                Edit
              </Link>
            ) : null}
            {canEdit ? (
              <form action={enqueueOwnIndex}>
                <input type="hidden" name="id" value={document.id} />
                <button className="btn btn-ghost" type="submit">
                  Queue INDEX_DOC
                </button>
              </form>
            ) : null}
            {canDelete ? (
              <form action={deleteDocument}>
                <input type="hidden" name="id" value={document.id} />
                <ConfirmSubmit label="Delete" message="Delete this document and its chunks?" />
              </form>
            ) : null}
          </>
        }
      />
      <QueryBanner error={one(query, "error")} notice={one(query, "notice")} />
      <article className="card">
        <Prose text={document.body} />
      </article>
      <section className="grid gap-3">
        <h2 className="text-2xl">Chunks</h2>
        <p className="text-sm text-muted">
          Keyword search uses these passages now. INDEX_DOC only stamps indexedAt so a later vector step has a place to
          land.
        </p>
        {document.chunks.map((chunk) => (
          <article key={chunk.id} className="card">
            <p className="text-sm text-muted">
              Position {chunk.position} · {chunk.text.length} characters
            </p>
            <p className="mt-2 whitespace-pre-wrap">{chunk.text}</p>
          </article>
        ))}
      </section>
    </div>
  );
}
