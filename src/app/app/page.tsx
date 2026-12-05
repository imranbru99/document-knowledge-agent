import Link from "next/link";
import { requireActor } from "@/lib/actor";
import { prisma } from "@/lib/prisma";
import { PageIntro, QueryBanner } from "@/components/ui";
import { formatDateTime } from "@/lib/format";
import { one, type SearchParams } from "@/lib/query";
import { searchEnabled } from "@/lib/settings";
import { markOwnNotification } from "@/server/library-actions";

export default async function AppHome({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const actor = await requireActor();
  const params = await searchParams;
  const [documents, mine, chunks, notes, flag] = await Promise.all([
    prisma.document.findMany({ orderBy: { updatedAt: "desc" }, take: 5, include: { collection: true } }),
    prisma.document.count({ where: { userId: actor.id } }),
    prisma.chunk.count(),
    prisma.notification.findMany({ where: { userId: actor.id, read: false }, orderBy: { createdAt: "desc" }, take: 5 }),
    searchEnabled(),
  ]);

  return (
    <div className="grid gap-6">
      <PageIntro
        eyebrow="Library"
        title={`Hello, ${actor.name.split(" ")[0]}`}
        lede={`${documents.length > 0 ? "Recent team documents are below." : "The library is empty."} You have written ${mine}. ${chunks} chunks are searchable. Search is ${flag ? "on" : "off"}.`}
        actions={
          <>
            <Link className="btn btn-primary" href="/app/search">
              Search
            </Link>
            <Link className="btn btn-ghost" href="/app/documents/new">
              Paste a document
            </Link>
          </>
        }
      />
      <QueryBanner notice={one(params, "notice")} error={one(params, "error")} />
      {notes.length > 0 ? (
        <section className="grid gap-3">
          <h2 className="text-2xl">Unread</h2>
          {notes.map((note) => (
            <article key={note.id} className="card">
              <h3 className="text-xl">{note.title}</h3>
              <p className="mt-1 text-muted">{note.body}</p>
              <p className="mt-2 text-sm text-muted">{formatDateTime(note.createdAt)}</p>
              <form className="mt-3" action={markOwnNotification}>
                <input type="hidden" name="id" value={note.id} />
                <button className="btn btn-ghost btn-small" type="submit">
                  Mark read
                </button>
              </form>
            </article>
          ))}
        </section>
      ) : null}
      <section className="grid gap-3">
        <h2 className="text-2xl">Recently updated</h2>
        {documents.map((document) => (
          <article key={document.id} className="card">
            <p className="text-sm text-muted">{document.collection?.name ?? "Unfiled"}</p>
            <h3 className="text-2xl">
              <Link className="no-underline" href={`/app/documents/${document.id}`}>
                {document.title}
              </Link>
            </h3>
            <p className="mt-2 text-sm text-muted">
              {document.indexedAt ? `Indexed ${formatDateTime(document.indexedAt)}` : "Waiting on INDEX_DOC"}
            </p>
          </article>
        ))}
      </section>
    </div>
  );
}
