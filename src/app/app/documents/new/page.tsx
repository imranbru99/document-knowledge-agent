import { requireActor, hasPermission } from "@/lib/actor";
import { prisma } from "@/lib/prisma";
import { ActionForm } from "@/components/action-form";
import { DocumentFields } from "@/components/document-fields";
import { PageIntro } from "@/components/ui";
import { createDocument } from "@/server/library-actions";
import { redirect } from "next/navigation";

export default async function NewDocumentPage() {
  const actor = await requireActor();
  if (!hasPermission(actor, "documents.write")) redirect("/app/documents?error=You%20cannot%20add%20documents.");
  const collections = await prisma.collection.findMany({ orderBy: { name: "asc" } });
  return (
    <div className="grid gap-6">
      <PageIntro eyebrow="Library" title="Paste a document" lede="Title and text only. The chunks are built when you save." />
      <div className="card">
        <ActionForm action={createDocument} submitLabel="Save document">
          <DocumentFields collections={collections} />
        </ActionForm>
      </div>
    </div>
  );
}
