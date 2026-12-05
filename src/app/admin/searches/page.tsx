import { hasPermission, requireActor } from "@/lib/actor";
import { prisma } from "@/lib/prisma";
import { Forbidden, PageIntro, Pager, PAGE_SIZE } from "@/components/ui";
import { formatDateTime } from "@/lib/format";
import { pageOf, type SearchParams } from "@/lib/query";

export default async function SearchesPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const actor = await requireActor();
  if (!hasPermission(actor, "searches.read")) return <Forbidden permission="searches.read" />;
  const params = await searchParams;
  const page = pageOf(params);
  const [rows, total] = await Promise.all([
    prisma.searchQuery.findMany({
      include: { user: true },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
    prisma.searchQuery.count(),
  ]);
  return (
    <div className="grid gap-6">
      <PageIntro eyebrow="Library" title="Searches" lede="Each row is a query someone submitted while searchEnabled was on." />
      <div className="table-wrap card">
        <table className="data">
          <thead>
            <tr>
              <th>Query</th>
              <th>Results</th>
              <th>Who</th>
              <th>When</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id}>
                <td>{row.query}</td>
                <td>{row.resultCount}</td>
                <td>{row.user?.email ?? "—"}</td>
                <td>{formatDateTime(row.createdAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <Pager page={page} total={total} pathname="/admin/searches" params={{}} />
      </div>
    </div>
  );
}
