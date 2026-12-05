import { hasPermission, requireActor } from "@/lib/actor";
import { prisma } from "@/lib/prisma";
import { ActionForm } from "@/components/action-form";
import { ConfirmSubmit } from "@/components/confirm-submit";
import { Checkbox, Field, Forbidden, PageIntro, QueryBanner, TextArea } from "@/components/ui";
import { one, type SearchParams } from "@/lib/query";
import { deleteTestimonial, saveTestimonial } from "@/server/admin-actions";

export default async function TestimonialsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const actor = await requireActor();
  if (!hasPermission(actor, "testimonials.write")) return <Forbidden permission="testimonials.write" />;
  const params = await searchParams;
  const rows = await prisma.testimonial.findMany({ orderBy: { createdAt: "asc" } });
  return (
    <div className="grid gap-6">
      <PageIntro eyebrow="Site" title="Testimonials" />
      <QueryBanner notice={one(params, "notice")} error={one(params, "error")} />
      <div className="card">
        <h2 className="text-2xl">Add a quote</h2>
        <div className="mt-4">
          <ActionForm action={saveTestimonial} submitLabel="Add testimonial">
            <Field label="Name" name="name" required />
            <Field label="Role" name="role" required />
            <TextArea label="Quote" name="quote" required rows={4} />
            <Checkbox label="Published" name="published" defaultChecked />
          </ActionForm>
        </div>
      </div>
      {rows.map((row) => (
        <article key={row.id} className="card">
          <ActionForm action={saveTestimonial} submitLabel="Save testimonial">
            <input type="hidden" name="id" value={row.id} />
            <Field label="Name" name="name" defaultValue={row.name} required idPrefix={row.id} />
            <Field label="Role" name="role" defaultValue={row.role} required idPrefix={row.id} />
            <TextArea label="Quote" name="quote" defaultValue={row.quote} required rows={4} idPrefix={row.id} />
            <Checkbox label="Published" name="published" defaultChecked={row.published} />
          </ActionForm>
          <form className="mt-3" action={deleteTestimonial}>
            <input type="hidden" name="id" value={row.id} />
            <ConfirmSubmit label="Delete" message="Delete this testimonial?" />
          </form>
        </article>
      ))}
    </div>
  );
}
