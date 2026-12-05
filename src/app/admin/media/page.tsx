import { hasPermission, requireActor } from "@/lib/actor";
import { prisma } from "@/lib/prisma";
import { ActionForm } from "@/components/action-form";
import { ConfirmSubmit } from "@/components/confirm-submit";
import { Field, Forbidden, PageIntro, QueryBanner } from "@/components/ui";
import { one, type SearchParams } from "@/lib/query";
import { deleteMedia, saveMedia } from "@/server/admin-actions";

export default async function MediaPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const actor = await requireActor();
  if (!hasPermission(actor, "media.write")) return <Forbidden permission="media.write" />;
  const params = await searchParams;
  const assets = await prisma.mediaAsset.findMany({ orderBy: { createdAt: "desc" } });
  return (
    <div className="grid gap-6">
      <PageIntro
        eyebrow="Site"
        title="Media"
        lede="These are records: filename, mime type, a site path, and alt text. The app does not parse or store file binaries."
      />
      <QueryBanner notice={one(params, "notice")} error={one(params, "error")} />
      <div className="card">
        <ActionForm action={saveMedia} submitLabel="Add record">
          <Field label="Filename" name="filename" required />
          <Field label="Mime type" name="mimeType" required hint="Example: image/svg+xml" />
          <Field label="URL" name="url" required hint="A path on this site, such as /media/harborline-mark.svg" />
          <Field label="Alt text" name="alt" />
        </ActionForm>
      </div>
      {assets.map((asset) => (
        <article key={asset.id} className="card">
          <ActionForm action={saveMedia} submitLabel="Save record">
            <input type="hidden" name="id" value={asset.id} />
            <Field label="Filename" name="filename" defaultValue={asset.filename} required idPrefix={asset.id} />
            <Field label="Mime type" name="mimeType" defaultValue={asset.mimeType} required idPrefix={asset.id} />
            <Field label="URL" name="url" defaultValue={asset.url} required idPrefix={asset.id} />
            <Field label="Alt text" name="alt" defaultValue={asset.alt} idPrefix={asset.id} />
          </ActionForm>
          <form className="mt-3" action={deleteMedia}>
            <input type="hidden" name="id" value={asset.id} />
            <ConfirmSubmit label="Delete" message="Delete this media record?" />
          </form>
        </article>
      ))}
    </div>
  );
}
