import Link from "next/link";
import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = {
  title: "Find the paragraph that answers the question",
  description:
    "Knowledge Docs stores team documents as title and pasted text, then ranks chunks by keyword overlap.",
};

export default async function HomePage() {
  const [plans, testimonials, posts] = await Promise.all([
    prisma.pricingPlan.findMany({ orderBy: { sortOrder: "asc" } }),
    prisma.testimonial.findMany({ where: { published: true }, orderBy: { createdAt: "asc" } }),
    prisma.blogPost.findMany({ where: { published: true }, orderBy: { publishedAt: "desc" }, take: 2 }),
  ]);

  return (
    <div className="mx-auto grid max-w-6xl gap-16 px-4 py-14">
      <section className="grid items-end gap-10 md:grid-cols-[1.3fr_0.7fr]">
        <div>
          <p className="eyebrow">Team document search</p>
          <h1 className="mt-3 max-w-3xl text-5xl leading-tight tracking-tight md:text-6xl">
            Paste the policy. Search the words. Quote the passage.
          </h1>
          <p className="mt-5 max-w-2xl text-lg text-muted">
            Knowledge Docs keeps a team library of titles and text. Saving splits the text into chunks. Search scores
            each chunk by how many of your words appear in it, then the answer panel quotes the top chunks and names
            the source titles.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link className="btn btn-primary" href="/register">
              Open a library
            </Link>
            <Link className="btn btn-ghost" href="/features">
              How scoring works
            </Link>
          </div>
        </div>
        <aside className="card">
          <p className="eyebrow">A search, in plain arithmetic</p>
          <p className="mt-3 text-sm text-muted">Query: sick leave</p>
          <p className="mt-4 text-2xl">Time off at Harborline Studio</p>
          <p className="mt-2 text-sm text-muted">Chunk from the sick-time section</p>
          <p className="quote mt-4 text-sm">
            Sick time is separate from vacation. It is there for illness, injury, and medical appointments.
          </p>
          <p className="mt-4 text-sm">
            Score 2. Each distinct query word found as a whole word in the chunk adds one point. The source title sits beside the quote.
          </p>
        </aside>
      </section>

      <section className="grid gap-4 md:grid-cols-3">
        {[
          ["Paste, do not upload", "Documents are a title and the text you paste. There is no binary file parser and no embedding API."],
          ["Chunks you can read", "Blank lines start a new chunk. A paragraph longer than about 500 characters splits on a word boundary."],
          ["A queue for later vectors", "INDEX_DOC stamps indexedAt. Keyword search works before that job runs. A future embedding step can reuse the same job."],
        ].map(([title, body]) => (
          <article key={title} className="card">
            <h2 className="text-2xl">{title}</h2>
            <p className="mt-2 text-muted">{body}</p>
          </article>
        ))}
      </section>

      {testimonials.length > 0 ? (
        <section className="grid gap-4 md:grid-cols-2">
          {testimonials.map((item) => (
            <blockquote key={item.id} className="card">
              <p className="text-lg">{item.quote}</p>
              <footer className="mt-3 text-sm text-muted">
                {item.name}, {item.role}
              </footer>
            </blockquote>
          ))}
        </section>
      ) : null}

      {plans.length > 0 ? (
        <section>
          <div className="mb-6 flex items-end justify-between gap-4">
            <h2 className="text-3xl">Plans</h2>
            <Link className="link" href="/pricing">
              Compare plans
            </Link>
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            {plans.map((plan) => (
              <article key={plan.id} className="card">
                <h3 className="text-2xl">{plan.name}</h3>
                <p className="mt-1 text-lg">{plan.priceLabel}</p>
                <p className="mt-2 text-sm text-muted">{plan.description}</p>
              </article>
            ))}
          </div>
        </section>
      ) : null}

      {posts.length > 0 ? (
        <section>
          <div className="mb-6 flex items-end justify-between gap-4">
            <h2 className="text-3xl">From the desk</h2>
            <Link className="link" href="/blog">
              All posts
            </Link>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            {posts.map((post) => (
              <article key={post.id} className="card">
                <h3 className="text-2xl">
                  <Link className="no-underline" href={`/blog/${post.slug}`}>
                    {post.title}
                  </Link>
                </h3>
                <p className="mt-2 text-muted">{post.excerpt}</p>
              </article>
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
