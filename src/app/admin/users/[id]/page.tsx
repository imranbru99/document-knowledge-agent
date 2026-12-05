import { notFound } from "next/navigation";
import { hasPermission, requireActor } from "@/lib/actor";
import { prisma } from "@/lib/prisma";
import { ActionForm } from "@/components/action-form";
import { ConfirmSubmit } from "@/components/confirm-submit";
import { Checkbox, Field, Forbidden, PageIntro, QueryBanner, SelectField, TextArea } from "@/components/ui";
import { one, type SearchParams } from "@/lib/query";
import { TIMEZONES } from "@/lib/site";
import { deleteUser, updateUser } from "@/server/admin-actions";

export default async function EditUserPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<SearchParams>;
}) {
  const actor = await requireActor();
  if (!hasPermission(actor, "users.read")) return <Forbidden permission="users.read" />;
  const { id } = await params;
  const query = await searchParams;
  const user = await prisma.user.findUnique({ where: { id }, include: { role: true } });
  if (!user) notFound();
  const roles = await prisma.role.findMany({ orderBy: { name: "asc" } });
  const canWrite = hasPermission(actor, "users.write");
  const canRoles = hasPermission(actor, "roles.write");
  const canDelete = hasPermission(actor, "users.delete") && user.id !== actor.id;
  return (
    <div className="grid gap-6">
      <PageIntro eyebrow="People" title={user.name} lede={`${user.email} · ${user.role.name}`} />
      <QueryBanner notice={one(query, "notice")} error={one(query, "error")} />
      {canWrite ? (
        <div className="card">
          <ActionForm action={updateUser} submitLabel="Save account">
            <input type="hidden" name="id" value={user.id} />
            <Field label="Name" name="name" defaultValue={user.name} required />
            <Field label="Email" name="email" type="email" defaultValue={user.email} required />
            <TextArea label="Bio" name="bio" defaultValue={user.bio} rows={3} />
            <SelectField
              label="Timezone"
              name="timezone"
              defaultValue={user.timezone}
              options={TIMEZONES.map((zone) => ({ value: zone, label: zone }))}
            />
            <Checkbox label="Digest enabled" name="digestEnabled" defaultChecked={user.digestEnabled} />
            <Field label="New password" name="password" type="password" hint="Leave blank to keep the current password." />
            {canRoles ? (
              <SelectField
                label="Role"
                name="roleId"
                defaultValue={user.roleId}
                options={roles.map((role) => ({ value: role.id, label: role.name }))}
              />
            ) : (
              <p className="text-sm text-muted">Role stays {user.role.name}. Staff cannot change roles.</p>
            )}
          </ActionForm>
        </div>
      ) : (
        <p className="text-muted">You can read this account. Editing needs users.write.</p>
      )}
      {canDelete ? (
        <form action={deleteUser}>
          <input type="hidden" name="id" value={user.id} />
          <ConfirmSubmit label="Delete user" message="Delete this account and the documents they own?" className="btn btn-danger" />
        </form>
      ) : null}
    </div>
  );
}
