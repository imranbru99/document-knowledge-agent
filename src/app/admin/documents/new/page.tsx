import { hasPermission, requireActor } from "@/lib/actor";
import { prisma } from "@/lib/prisma";
import { ActionForm } from "@/components/action-form";
import { DocumentFields } from "@/components/document-fields";
import { Forbidden, PageIntro } from "@/components/ui";
import { adminSaveDocument } from "@/server/admin-actions";

export default async function AdminNewDocumentPage() {
  const actor = await requireActor();
  if (!hasPermission(actor, "documents.write")) return <Forbidden permission="documents.write" />;
  const [collections, users] = await Promise.all([
    prisma.collection.findMany({ orderBy: { name: "asc" } }),
    prisma.user.findMany({ orderBy: { name: "asc" } }),
  ]);
  return (
    <div className="grid gap-6">
      <PageIntro eyebrow="Library" title="New document" lede="Saving chunks the text and queues INDEX_DOC." />
      <div className="card">
        <ActionForm action={adminSaveDocument} submitLabel="Save document">
          <DocumentFields
            collections={collections}
            userId={actor.id}
            owners={users.map((user) => ({ id: user.id, label: `${user.name} · ${user.email}` }))}
          />
        </ActionForm>
      </div>
    </div>
  );
}
