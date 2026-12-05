import Link from "next/link";
import { notFound } from "next/navigation";
import { hasPermission, requireActor } from "@/lib/actor";
import { prisma } from "@/lib/prisma";
import { ActionForm } from "@/components/action-form";
import { ConfirmSubmit } from "@/components/confirm-submit";
import { DocumentFields } from "@/components/document-fields";
import { Forbidden, PageIntro, QueryBanner } from "@/components/ui";
import { one, type SearchParams } from "@/lib/query";
import { adminDeleteDocument, adminSaveDocument } from "@/server/admin-actions";

export default async function AdminDocumentPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<SearchParams>;
}) {
  const actor = await requireActor();
  if (!hasPermission(actor, "documents.read")) return <Forbidden permission="documents.read" />;
  const { id } = await params;
  const query = await searchParams;
  const document = await prisma.document.findUnique({
    where: { id },
    include: { chunks: { orderBy: { position: "asc" } } },
  });
  if (!document) notFound();
  const [collections, users] = await Promise.all([
    prisma.collection.findMany({ orderBy: { name: "asc" } }),
    prisma.user.findMany({ orderBy: { name: "asc" } }),
  ]);
  const canWrite = hasPermission(actor, "documents.write");
  return (
    <div className="grid gap-6">
      <PageIntro
        eyebrow="Library"
        title={document.title}
        lede={`${document.chunks.length} chunks`}
        actions={
          <Link className="btn btn-ghost" href={`/app/documents/${document.id}`}>
            Open in library
          </Link>
        }
      />
      <QueryBanner notice={one(query, "notice")} error={one(query, "error")} />
      {canWrite ? (
        <div className="card">
          <ActionForm action={adminSaveDocument} submitLabel="Save document">
            <DocumentFields
              id={document.id}
              title={document.title}
              body={document.body}
              collectionId={document.collectionId ?? ""}
              userId={document.userId}
              collections={collections}
              owners={users.map((user) => ({ id: user.id, label: `${user.name} · ${user.email}` }))}
            />
          </ActionForm>
        </div>
      ) : null}
      <section className="grid gap-2">
        {document.chunks.map((chunk) => (
          <article key={chunk.id} className="card">
            <p className="text-sm text-muted">
              Position {chunk.position} · {chunk.text.length} characters
            </p>
            <p className="mt-2 whitespace-pre-wrap">{chunk.text}</p>
          </article>
        ))}
      </section>
      {hasPermission(actor, "documents.delete") ? (
        <form action={adminDeleteDocument}>
          <input type="hidden" name="id" value={document.id} />
          <ConfirmSubmit label="Delete document" message="Delete this document and its chunks?" className="btn btn-danger" />
        </form>
      ) : null}
    </div>
  );
}
