import Link from "next/link";
import { requireActor } from "@/lib/actor";
import { prisma } from "@/lib/prisma";
import { Empty, PageIntro, Pager, PAGE_SIZE, QueryBanner } from "@/components/ui";
import { formatDate } from "@/lib/format";
import { one, pageOf, type SearchParams } from "@/lib/query";

export default async function DocumentsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  await requireActor();
  const params = await searchParams;
  const q = one(params, "q");
  const page = pageOf(params);
  const where = q ? { title: { contains: q } } : {};
  const [documents, total] = await Promise.all([
    prisma.document.findMany({
      where,
      include: { collection: true, user: true, _count: { select: { chunks: true } } },
      orderBy: { updatedAt: "desc" },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
    prisma.document.count({ where }),
  ]);

  return (
    <div className="grid gap-6">
      <PageIntro
        eyebrow="Library"
        title="Documents"
        lede="Everyone in the workspace can read these. You can edit the ones you wrote. Staff can edit any of them."
        actions={
          <Link className="btn btn-primary" href="/app/documents/new">
            Paste a document
          </Link>
        }
      />
      <QueryBanner error={one(params, "error")} notice={one(params, "notice")} />
      <form className="flex flex-wrap items-end gap-2" action="/app/documents">
        <label className="grid flex-1 gap-1 text-sm font-semibold" htmlFor="doc-q">
          Title contains
          <input id="doc-q" className="field" name="q" defaultValue={q} />
        </label>
        <button className="btn btn-ghost" type="submit">
          Filter
        </button>
      </form>
      {documents.length === 0 ? (
        <Empty title="Nothing matched" body="Paste a title and the text, or clear the filter." href="/app/documents/new" action="Paste a document" />
      ) : (
        <div className="table-wrap card">
          <table className="data">
            <thead>
              <tr>
                <th>Title</th>
                <th>Collection</th>
                <th>Author</th>
                <th>Chunks</th>
                <th>Updated</th>
              </tr>
            </thead>
            <tbody>
              {documents.map((document) => (
                <tr key={document.id}>
                  <td>
                    <Link className="link" href={`/app/documents/${document.id}`}>
                      {document.title}
                    </Link>
                  </td>
                  <td>{document.collection?.name ?? "Unfiled"}</td>
                  <td>{document.user.name}</td>
                  <td>{document._count.chunks}</td>
                  <td>{formatDate(document.updatedAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <Pager page={page} total={total} pathname="/app/documents" params={{ q }} />
        </div>
      )}
    </div>
  );
}
