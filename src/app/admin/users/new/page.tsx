import { hasPermission, requireActor } from "@/lib/actor";
import { prisma } from "@/lib/prisma";
import { ActionForm } from "@/components/action-form";
import { Field, Forbidden, PageIntro, SelectField, TextArea } from "@/components/ui";
import { createUser } from "@/server/admin-actions";

export default async function NewUserPage() {
  const actor = await requireActor();
  if (!hasPermission(actor, "users.write")) return <Forbidden permission="users.write" />;
  const roles = await prisma.role.findMany({ orderBy: { name: "asc" } });
  const member = roles.find((role) => role.name === "USER");
  const canAssign = hasPermission(actor, "roles.write");
  return (
    <div className="grid gap-6">
      <PageIntro
        eyebrow="People"
        title="New user"
        lede={canAssign ? "Choose a role for this account." : "Staff can create members. An admin assigns other roles."}
      />
      <div className="card">
        <ActionForm action={createUser} submitLabel="Create account">
          <Field label="Name" name="name" required />
          <Field label="Email" name="email" type="email" required />
          <Field label="Password" name="password" type="password" required hint="At least 8 characters." />
          <TextArea label="Bio" name="bio" rows={3} />
          {canAssign ? (
            <SelectField
              label="Role"
              name="roleId"
              required
              defaultValue={member?.id ?? ""}
              options={roles.map((role) => ({ value: role.id, label: role.name }))}
            />
          ) : null}
        </ActionForm>
      </div>
    </div>
  );
}
