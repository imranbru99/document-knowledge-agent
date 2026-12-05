import Link from "next/link";
import { notFound } from "next/navigation";
import { requireActor } from "@/lib/actor";
import { canEditCollection } from "@/lib/access";
import { prisma } from "@/lib/prisma";
import { ActionForm } from "@/components/action-form";
import { ConfirmSubmit } from "@/components/confirm-submit";
import { Field, PageIntro, TextArea } from "@/components/ui";
import { deleteCollection, updateCollection } from "@/server/library-actions";

export default async function CollectionPage({ params }: { params: Promise<{ id: string }> }) {
  const actor = await requireActor();
  const { id } = await params;
  const collection = await prisma.collection.findUnique({
    where: { id },
    include: { documents: { orderBy: { title: "asc" } }, user: true },
  });
  if (!collection) notFound();
  const canEdit = canEditCollection(actor, collection.userId);
  return (
    <div className="grid gap-6">
      <PageIntro eyebrow="Collection" title={collection.name} lede={collection.description || `Kept by ${collection.user.name}.`} />
      <ul className="grid gap-2">
        {collection.documents.map((document) => (
          <li key={document.id}>
            <Link className="link" href={`/app/documents/${document.id}`}>
              {document.title}
            </Link>
          </li>
        ))}
        {collection.documents.length === 0 ? <li className="text-muted">No documents in this collection yet.</li> : null}
      </ul>
      {canEdit ? (
        <div className="card">
          <h2 className="text-2xl">Edit collection</h2>
          <div className="mt-4">
            <ActionForm action={updateCollection} submitLabel="Save collection">
              <input type="hidden" name="id" value={collection.id} />
              <Field label="Name" name="name" defaultValue={collection.name} required />
              <TextArea label="Description" name="description" defaultValue={collection.description} rows={3} />
            </ActionForm>
          </div>
          <form className="mt-4" action={deleteCollection}>
            <input type="hidden" name="id" value={collection.id} />
            <ConfirmSubmit label="Delete collection" message="Delete this collection? Documents will stay, unfiled." className="btn btn-danger" />
          </form>
        </div>
      ) : null}
    </div>
  );
}
