import { hasPermission, requireActor } from "@/lib/actor";
import { prisma } from "@/lib/prisma";
import { ActionForm } from "@/components/action-form";
import { Field, Forbidden, PageIntro, SelectField, TextArea } from "@/components/ui";
import { adminSaveCollection } from "@/server/admin-actions";

export default async function AdminNewCollectionPage() {
  const actor = await requireActor();
  if (!hasPermission(actor, "collections.write")) return <Forbidden permission="collections.write" />;
  const users = await prisma.user.findMany({ orderBy: { name: "asc" } });
  return (
    <div className="grid gap-6">
      <PageIntro eyebrow="Library" title="New collection" />
      <div className="card">
        <ActionForm action={adminSaveCollection} submitLabel="Create collection">
          <Field label="Name" name="name" required />
          <TextArea label="Description" name="description" rows={3} />
          <SelectField
            label="Keeper"
            name="userId"
            defaultValue={actor.id}
            required
            options={users.map((user) => ({ value: user.id, label: `${user.name} · ${user.email}` }))}
          />
        </ActionForm>
      </div>
    </div>
  );
}
