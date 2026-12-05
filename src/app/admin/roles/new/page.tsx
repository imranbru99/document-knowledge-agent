import { hasPermission, requireActor } from "@/lib/actor";
import { prisma } from "@/lib/prisma";
import { ActionForm } from "@/components/action-form";
import { PermissionFields } from "@/components/permission-fields";
import { Field, Forbidden, PageIntro, TextArea } from "@/components/ui";
import { createRole } from "@/server/admin-actions";

export default async function NewRolePage() {
  const actor = await requireActor();
  if (!hasPermission(actor, "roles.write")) return <Forbidden permission="roles.write" />;
  const permissions = await prisma.permission.findMany({ orderBy: { key: "asc" } });
  return (
    <div className="grid gap-6">
      <PageIntro eyebrow="People" title="New role" lede="Names are stored in uppercase with underscores." />
      <div className="card">
        <ActionForm action={createRole} submitLabel="Create role">
          <Field label="Name" name="name" required hint="Example: AUDITOR" />
          <TextArea label="Description" name="description" rows={3} />
          <PermissionFields permissions={permissions} selected={new Set()} />
        </ActionForm>
      </div>
    </div>
  );
}
