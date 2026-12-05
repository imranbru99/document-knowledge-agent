import { notFound } from "next/navigation";
import { hasPermission, requireActor } from "@/lib/actor";
import { prisma } from "@/lib/prisma";
import { ActionForm } from "@/components/action-form";
import { ConfirmSubmit } from "@/components/confirm-submit";
import { PermissionFields } from "@/components/permission-fields";
import { Field, Forbidden, PageIntro, QueryBanner, TextArea } from "@/components/ui";
import { SYSTEM_ROLES } from "@/lib/permissions";
import { one, type SearchParams } from "@/lib/query";
import { deleteRole, updateRole } from "@/server/admin-actions";

export default async function EditRolePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<SearchParams>;
}) {
  const actor = await requireActor();
  if (!hasPermission(actor, "roles.read")) return <Forbidden permission="roles.read" />;
  const { id } = await params;
  const query = await searchParams;
  const role = await prisma.role.findUnique({
    where: { id },
    include: { permissions: true, _count: { select: { users: true } } },
  });
  if (!role) notFound();
  const permissions = await prisma.permission.findMany({ orderBy: { key: "asc" } });
  const selected = new Set(role.permissions.map((row) => row.permissionId));
  const system = SYSTEM_ROLES.includes(role.name as (typeof SYSTEM_ROLES)[number]);
  const canWrite = hasPermission(actor, "roles.write");
  return (
    <div className="grid gap-6">
      <PageIntro eyebrow="People" title={role.name} lede={`${role._count.users} people · ${role.description}`} />
      <QueryBanner notice={one(query, "notice")} error={one(query, "error")} />
      {canWrite ? (
        <div className="card">
          <ActionForm action={updateRole} submitLabel="Save role">
            <input type="hidden" name="id" value={role.id} />
            <Field label="Name" name="name" defaultValue={role.name} required hint={system ? "System role names stay fixed." : undefined} />
            <TextArea label="Description" name="description" defaultValue={role.description} rows={3} />
            <PermissionFields permissions={permissions} selected={selected} />
          </ActionForm>
        </div>
      ) : (
        <div className="card">
          <p className="mb-3 text-sm text-muted">Read only. Staff cannot edit roles.</p>
          <PermissionFields permissions={permissions} selected={selected} readOnly />
        </div>
      )}
      {canWrite && !system ? (
        <form action={deleteRole}>
          <input type="hidden" name="id" value={role.id} />
          <ConfirmSubmit label="Delete role" message="Delete this role? It must have no people assigned." className="btn btn-danger" />
        </form>
      ) : null}
    </div>
  );
}
