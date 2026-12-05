import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = {
  title: "Pricing",
  description: "Plans for a team document library scored by keyword overlap.",
};

export default async function PricingPage() {
  const plans = await prisma.pricingPlan.findMany({ orderBy: { sortOrder: "asc" } });
  return (
    <div className="mx-auto grid max-w-6xl gap-8 px-4 py-14">
      <div className="max-w-2xl">
        <p className="eyebrow">Pricing</p>
        <h1 className="mt-2 text-5xl">Pay for the library, not for an embedding bill.</h1>
        <p className="mt-3 text-muted">
          Every plan stores pasted text, chunks it, and ranks those chunks by keyword overlap. The prices below come
          from the database, so an admin can edit them.
        </p>
      </div>
      <div className="grid gap-4 md:grid-cols-3">
        {plans.map((plan) => (
          <article key={plan.id} className={`card ${plan.highlighted ? "ring-2 ring-accent" : ""}`}>
            <h2 className="text-2xl">{plan.name}</h2>
            <p className="mt-2 text-xl">{plan.priceLabel}</p>
            <p className="mt-2 text-muted">{plan.description}</p>
            <ul className="mt-4 grid gap-2 text-sm">
              {plan.features
                .split("\n")
                .map((line) => line.trim())
                .filter(Boolean)
                .map((line) => (
                  <li key={line}>{line}</li>
                ))}
            </ul>
          </article>
        ))}
      </div>
    </div>
  );
}
