import Link from "next/link";
import { hasPermission, requireActor } from "@/lib/actor";
import { prisma } from "@/lib/prisma";
import { Forbidden, PageIntro, Pager, PAGE_SIZE, QueryBanner } from "@/components/ui";
import { formatDateTime } from "@/lib/format";
import { one, pageOf, type SearchParams } from "@/lib/query";

export default async function AdminDocumentsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const actor = await requireActor();
  if (!hasPermission(actor, "documents.read")) return <Forbidden permission="documents.read" />;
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
        actions={
          hasPermission(actor, "documents.write") ? (
            <Link className="btn btn-primary" href="/admin/documents/new">
              New document
            </Link>
          ) : null
        }
      />
      <QueryBanner error={one(params, "error")} notice={one(params, "notice")} />
      <form className="flex flex-wrap gap-2" action="/admin/documents">
        <input className="field max-w-sm" name="q" defaultValue={q} aria-label="Title contains" placeholder="Title contains" />
        <button className="btn btn-ghost" type="submit">
          Filter
        </button>
      </form>
      <div className="table-wrap card">
        <table className="data">
          <thead>
            <tr>
              <th>Title</th>
              <th>Collection</th>
              <th>Author</th>
              <th>Chunks</th>
              <th>Indexed</th>
            </tr>
          </thead>
          <tbody>
            {documents.map((document) => (
              <tr key={document.id}>
                <td>
                  <Link className="link" href={`/admin/documents/${document.id}`}>
                    {document.title}
                  </Link>
                </td>
                <td>{document.collection?.name ?? "Unfiled"}</td>
                <td>{document.user.email}</td>
                <td>{document._count.chunks}</td>
                <td>{document.indexedAt ? formatDateTime(document.indexedAt) : "Waiting"}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <Pager page={page} total={total} pathname="/admin/documents" params={{ q }} />
      </div>
    </div>
  );
}
