import { notFound } from "next/navigation";
import { hasPermission, requireActor } from "@/lib/actor";
import { prisma } from "@/lib/prisma";
import { ActionForm } from "@/components/action-form";
import { ConfirmSubmit } from "@/components/confirm-submit";
import { Field, Forbidden, PageIntro, QueryBanner, SelectField, TextArea } from "@/components/ui";
import { one, type SearchParams } from "@/lib/query";
import { adminDeleteCollection, adminSaveCollection } from "@/server/admin-actions";

export default async function AdminCollectionPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<SearchParams>;
}) {
  const actor = await requireActor();
  if (!hasPermission(actor, "documents.read")) return <Forbidden permission="documents.read" />;
  const { id } = await params;
  const query = await searchParams;
  const collection = await prisma.collection.findUnique({ where: { id } });
  if (!collection) notFound();
  const users = await prisma.user.findMany({ orderBy: { name: "asc" } });
  const canWrite = hasPermission(actor, "collections.write");
  return (
    <div className="grid gap-6">
      <PageIntro eyebrow="Library" title={collection.name} />
      <QueryBanner notice={one(query, "notice")} error={one(query, "error")} />
      {canWrite ? (
        <div className="card">
          <ActionForm action={adminSaveCollection} submitLabel="Save collection">
            <input type="hidden" name="id" value={collection.id} />
            <Field label="Name" name="name" defaultValue={collection.name} required />
            <TextArea label="Description" name="description" defaultValue={collection.description} rows={3} />
            <SelectField
              label="Keeper"
              name="userId"
              defaultValue={collection.userId}
              options={users.map((user) => ({ value: user.id, label: `${user.name} · ${user.email}` }))}
            />
          </ActionForm>
        </div>
      ) : (
        <p className="text-muted">{collection.description}</p>
      )}
      {canWrite ? (
        <form action={adminDeleteCollection}>
          <input type="hidden" name="id" value={collection.id} />
          <ConfirmSubmit label="Delete collection" message="Delete this collection? Documents stay, unfiled." className="btn btn-danger" />
        </form>
      ) : null}
    </div>
  );
}
