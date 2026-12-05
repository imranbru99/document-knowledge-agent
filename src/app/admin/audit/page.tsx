import { hasPermission, requireActor } from "@/lib/actor";
import { prisma } from "@/lib/prisma";
import { ConfirmSubmit } from "@/components/confirm-submit";
import { Forbidden, PageIntro, Pager, PAGE_SIZE, QueryBanner } from "@/components/ui";
import { formatDateTime } from "@/lib/format";
import { one, pageOf, type SearchParams } from "@/lib/query";
import { deleteAudit } from "@/server/admin-actions";

export default async function AuditPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const actor = await requireActor();
  if (!hasPermission(actor, "audit.read")) return <Forbidden permission="audit.read" />;
  const params = await searchParams;
  const entity = one(params, "entity");
  const page = pageOf(params);
  const where = entity ? { entity } : {};
  const [rows, total, canWrite] = await Promise.all([
    prisma.auditLog.findMany({
      where,
      include: { user: true },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
    prisma.auditLog.count({ where }),
    Promise.resolve(hasPermission(actor, "audit.write")),
  ]);
  return (
    <div className="grid gap-6">
      <PageIntro eyebrow="System" title="Audit log" />
      <QueryBanner notice={one(params, "notice")} error={one(params, "error")} />
      <form className="flex flex-wrap gap-2" action="/admin/audit">
        <input className="field max-w-xs" name="entity" defaultValue={entity} aria-label="Entity" placeholder="Entity, such as Document" />
        <button className="btn btn-ghost" type="submit">
          Filter
        </button>
      </form>
      <div className="table-wrap card">
        <table className="data">
          <thead>
            <tr>
              <th>When</th>
              <th>Who</th>
              <th>Action</th>
              <th>Entity</th>
              <th>Meta</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id}>
                <td>{formatDateTime(row.createdAt)}</td>
                <td>{row.user?.email ?? "—"}</td>
                <td>{row.action}</td>
                <td>{row.entity}</td>
                <td>{row.meta}</td>
                <td>
                  {canWrite ? (
                    <form action={deleteAudit}>
                      <input type="hidden" name="id" value={row.id} />
                      <ConfirmSubmit label="Remove" message="Remove this audit entry?" />
                    </form>
                  ) : null}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <Pager page={page} total={total} pathname="/admin/audit" params={{ entity }} />
      </div>
    </div>
  );
}
