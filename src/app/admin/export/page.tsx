import Link from "next/link";
import { hasPermission, requireActor } from "@/lib/actor";
import { Forbidden, PageIntro } from "@/components/ui";

export default async function ExportPage() {
  const actor = await requireActor();
  if (!hasPermission(actor, "export.documents")) return <Forbidden permission="export.documents" />;
  return (
    <div className="grid gap-6">
      <PageIntro
        eyebrow="System"
        title="Export"
        lede="Download every document as CSV: id, title, body, collection, author, chunk count, and indexedAt. The file is generated on request."
      />
      <div>
        <Link className="btn btn-primary" href="/admin/export/documents">
          Download documents.csv
        </Link>
      </div>
    </div>
  );
}
