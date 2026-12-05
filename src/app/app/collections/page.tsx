import Link from "next/link";
import { requireActor, hasPermission } from "@/lib/actor";
import { prisma } from "@/lib/prisma";
import { ActionForm } from "@/components/action-form";
import { Field, PageIntro, QueryBanner, TextArea } from "@/components/ui";
import { one, type SearchParams } from "@/lib/query";
import { createCollection } from "@/server/library-actions";

export default async function CollectionsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const actor = await requireActor();
  const params = await searchParams;
  const collections = await prisma.collection.findMany({
    orderBy: { name: "asc" },
    include: { _count: { select: { documents: true } }, user: true },
  });
  return (
    <div className="grid gap-6">
      <PageIntro eyebrow="Library" title="Collections" lede="Collections are shared. A name is unique across the team." />
      <QueryBanner error={one(params, "error")} notice={one(params, "notice")} />
      <div className="grid gap-3">
        {collections.map((collection) => (
          <article key={collection.id} className="card">
            <h2 className="text-2xl">
              <Link className="no-underline" href={`/app/collections/${collection.id}`}>
                {collection.name}
              </Link>
            </h2>
            <p className="mt-2 text-muted">{collection.description}</p>
            <p className="mt-2 text-sm text-muted">
              {collection._count.documents} documents · kept by {collection.user.name}
            </p>
          </article>
        ))}
      </div>
      {hasPermission(actor, "collections.write") ? (
        <div className="card">
          <h2 className="text-2xl">New collection</h2>
          <div className="mt-4">
            <ActionForm action={createCollection} submitLabel="Create collection">
              <Field label="Name" name="name" required />
              <TextArea label="Description" name="description" rows={3} />
            </ActionForm>
          </div>
        </div>
      ) : null}
    </div>
  );
}
