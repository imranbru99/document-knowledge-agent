import { hasPermission, requireActor } from "@/lib/actor";
import { prisma } from "@/lib/prisma";
import { ActionForm } from "@/components/action-form";
import { ConfirmSubmit } from "@/components/confirm-submit";
import { Checkbox, Field, Forbidden, PageIntro, QueryBanner, TextArea } from "@/components/ui";
import { one, type SearchParams } from "@/lib/query";
import { deletePlan, savePlan } from "@/server/admin-actions";

export default async function PricingAdminPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const actor = await requireActor();
  if (!hasPermission(actor, "pricing.write")) return <Forbidden permission="pricing.write" />;
  const params = await searchParams;
  const plans = await prisma.pricingPlan.findMany({ orderBy: { sortOrder: "asc" } });
  return (
    <div className="grid gap-6">
      <PageIntro eyebrow="Site" title="Pricing" lede="Put one feature per line." />
      <QueryBanner notice={one(params, "notice")} error={one(params, "error")} />
      <div className="card">
        <h2 className="text-2xl">Add a plan</h2>
        <div className="mt-4">
          <ActionForm action={savePlan} submitLabel="Add plan">
            <Field label="Name" name="name" required />
            <Field label="Price label" name="priceLabel" required />
            <TextArea label="Description" name="description" required rows={3} />
            <TextArea label="Features" name="features" rows={4} hint="One feature per line." />
            <Field label="Sort order" name="sortOrder" type="number" defaultValue="0" />
            <Checkbox label="Highlighted" name="highlighted" />
          </ActionForm>
        </div>
      </div>
      {plans.map((plan) => (
        <article key={plan.id} className="card">
          <ActionForm action={savePlan} submitLabel="Save plan">
            <input type="hidden" name="id" value={plan.id} />
            <Field label="Name" name="name" defaultValue={plan.name} required idPrefix={plan.id} />
            <Field label="Price label" name="priceLabel" defaultValue={plan.priceLabel} required idPrefix={plan.id} />
            <TextArea label="Description" name="description" defaultValue={plan.description} required rows={3} idPrefix={plan.id} />
            <TextArea label="Features" name="features" defaultValue={plan.features} rows={4} idPrefix={plan.id} />
            <Field label="Sort order" name="sortOrder" type="number" defaultValue={String(plan.sortOrder)} idPrefix={plan.id} />
            <Checkbox label="Highlighted" name="highlighted" defaultChecked={plan.highlighted} />
          </ActionForm>
          <form className="mt-3" action={deletePlan}>
            <input type="hidden" name="id" value={plan.id} />
            <ConfirmSubmit label="Delete" message="Delete this plan?" />
          </form>
        </article>
      ))}
    </div>
  );
}
