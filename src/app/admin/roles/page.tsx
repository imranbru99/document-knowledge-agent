import Link from "next/link";
import { hasPermission, requireActor } from "@/lib/actor";
import { prisma } from "@/lib/prisma";
import { Forbidden, PageIntro, QueryBanner } from "@/components/ui";
import { one, type SearchParams } from "@/lib/query";

export default async function RolesPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const actor = await requireActor();
  if (!hasPermission(actor, "roles.read")) return <Forbidden permission="roles.read" />;
  const params = await searchParams;
  const roles = await prisma.role.findMany({
    orderBy: { name: "asc" },
    include: { _count: { select: { users: true, permissions: true } } },
  });
  const canWrite = hasPermission(actor, "roles.write");
  return (
    <div className="grid gap-6">
      <PageIntro
        eyebrow="People"
        title="Roles"
        lede={canWrite ? "System roles ADMIN, STAFF, and USER stay in place." : "Staff can read roles. Editing them is reserved for admins."}
        actions={
          canWrite ? (
            <Link className="btn btn-primary" href="/admin/roles/new">
              New role
            </Link>
          ) : null
        }
      />
      <QueryBanner error={one(params, "error")} notice={one(params, "notice")} />
      <div className="table-wrap card">
        <table className="data">
          <thead>
            <tr>
              <th>Role</th>
              <th>People</th>
              <th>Permissions</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {roles.map((role) => (
              <tr key={role.id}>
                <td>{role.name}</td>
                <td>{role._count.users}</td>
                <td>{role._count.permissions}</td>
                <td>
                  <Link className="link" href={`/admin/roles/${role.id}`}>
                    {canWrite ? "Edit" : "View"}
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
