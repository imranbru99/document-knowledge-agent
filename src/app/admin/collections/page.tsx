import Link from "next/link";
import { hasPermission, requireActor } from "@/lib/actor";
import { prisma } from "@/lib/prisma";
import { Forbidden, PageIntro, QueryBanner } from "@/components/ui";
import { one, type SearchParams } from "@/lib/query";

export default async function AdminCollectionsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const actor = await requireActor();
  if (!hasPermission(actor, "documents.read")) return <Forbidden permission="documents.read" />;
  const params = await searchParams;
  const collections = await prisma.collection.findMany({
    orderBy: { name: "asc" },
    include: { user: true, _count: { select: { documents: true } } },
  });
  return (
    <div className="grid gap-6">
      <PageIntro
        eyebrow="Library"
        title="Collections"
        actions={
          hasPermission(actor, "collections.write") ? (
            <Link className="btn btn-primary" href="/admin/collections/new">
              New collection
            </Link>
          ) : null
        }
      />
      <QueryBanner error={one(params, "error")} notice={one(params, "notice")} />
      <div className="table-wrap card">
        <table className="data">
          <thead>
            <tr>
              <th>Name</th>
              <th>Documents</th>
              <th>Keeper</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {collections.map((collection) => (
              <tr key={collection.id}>
                <td>{collection.name}</td>
                <td>{collection._count.documents}</td>
                <td>{collection.user.email}</td>
                <td>
                  <Link className="link" href={`/admin/collections/${collection.id}`}>
                    Edit
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
