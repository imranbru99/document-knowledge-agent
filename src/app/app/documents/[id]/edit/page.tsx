import { notFound, redirect } from "next/navigation";
import { requireActor } from "@/lib/actor";
import { canEditDocument } from "@/lib/access";
import { prisma } from "@/lib/prisma";
import { ActionForm } from "@/components/action-form";
import { DocumentFields } from "@/components/document-fields";
import { PageIntro } from "@/components/ui";
import { updateDocument } from "@/server/library-actions";

export default async function EditDocumentPage({ params }: { params: Promise<{ id: string }> }) {
  const actor = await requireActor();
  const { id } = await params;
  const document = await prisma.document.findUnique({ where: { id } });
  if (!document) notFound();
  if (!canEditDocument(actor, document.userId)) redirect("/app/documents?error=You%20cannot%20edit%20that%20document.");
  const collections = await prisma.collection.findMany({ orderBy: { name: "asc" } });
  return (
    <div className="grid gap-6">
      <PageIntro eyebrow="Library" title="Edit document" lede="Saving rebuilds chunks when the text changes and queues INDEX_DOC." />
      <div className="card">
        <ActionForm action={updateDocument} submitLabel="Save changes">
          <DocumentFields
            id={document.id}
            title={document.title}
            body={document.body}
            collectionId={document.collectionId ?? ""}
            collections={collections}
          />
        </ActionForm>
      </div>
    </div>
  );
}
