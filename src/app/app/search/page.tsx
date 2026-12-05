import Link from "next/link";
import { requireActor } from "@/lib/actor";
import { prisma } from "@/lib/prisma";
import { PageIntro, QueryBanner } from "@/components/ui";
import { formatDateTime } from "@/lib/format";
import { one, type SearchParams } from "@/lib/query";
import { searchDocuments } from "@/lib/search";
import { searchEnabled } from "@/lib/settings";
import { runSearch } from "@/server/library-actions";

export default async function SearchPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const actor = await requireActor();
  const params = await searchParams;
  const q = one(params, "q");
  const enabled = await searchEnabled();
  const result = enabled && q ? await searchDocuments(q) : { keywords: [], hits: [] };
  const quoted = result.hits.filter((hit) => hit.score > 0).slice(0, 5);
  const fallback = quoted.length === 0 ? result.hits.slice(0, 5) : quoted;
  const sources = [...new Map(fallback.map((hit) => [hit.documentId, hit])).values()];
  const recent = await prisma.searchQuery.findMany({
    where: { userId: actor.id },
    orderBy: { createdAt: "desc" },
    take: 6,
  });

  return (
    <div className="grid gap-6">
      <PageIntro
        eyebrow="Search"
        title="Ask with the words in the document"
        lede="Each chunk scores one point per distinct query word found as a whole word in its text. The answer quotes the top chunks and lists their source titles."
      />
      <QueryBanner error={one(params, "error")} notice={one(params, "notice")} />
      <form className="card flex flex-wrap items-end gap-3" action={runSearch}>
        <label className="grid flex-1 gap-1 text-sm font-semibold" htmlFor="search-q">
          Query
          <input id="search-q" className="field" name="query" defaultValue={q} />
        </label>
        <button className="btn btn-primary" type="submit">
          Search
        </button>
      </form>
      <p className="text-sm text-muted">
        {enabled
          ? "Submitting a search records the query and the number of matching chunks. Refreshing this page does not record it again."
          : "searchEnabled is off. Ranking is paused and new queries are not recorded. An admin can turn the flag back on."}
      </p>
      {enabled && q && result.keywords.length === 0 ? <p role="status">Use at least one word of two letters or more.</p> : null}
      {enabled && q && result.keywords.length > 0 && result.hits.length === 0 ? (
        <p role="status">No chunk contains those words.</p>
      ) : null}
      {fallback.length > 0 ? (
        <section className="grid gap-4">
          <div>
            <h2 className="text-2xl">Answer</h2>
            <p className="mt-1 text-sm text-muted">
              {quoted.length > 0
                ? "Quoted from the highest scoring chunks."
                : "The words matched a title more than a paragraph. These chunks are listed so you can open the source."}
            </p>
          </div>
          {fallback.map((hit) => (
            <blockquote key={hit.chunkId} className="quote card">
              <p className="whitespace-pre-wrap">{hit.text}</p>
              <footer className="mt-3 text-sm text-muted">
                {hit.title} · {hit.collection} · position {hit.position} · {hit.hits} of {hit.keywordCount} keywords
              </footer>
            </blockquote>
          ))}
          <div>
            <h3 className="text-2xl">Sources</h3>
            <ul className="mt-2 grid gap-1">
              {sources.map((hit) => (
                <li key={hit.documentId}>
                  <Link className="link" href={`/app/documents/${hit.documentId}`}>
                    {hit.title}
                  </Link>
                  <span className="text-sm text-muted"> · {hit.collection}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>
      ) : null}
      {recent.length > 0 ? (
        <section>
          <h2 className="text-2xl">Your recent searches</h2>
          <ul className="mt-3 grid gap-2 text-sm">
            {recent.map((row) => (
              <li key={row.id}>
                <Link className="link" href={`/app/search?q=${encodeURIComponent(row.query)}`}>
                  {row.query}
                </Link>
                <span className="text-muted">
                  {" "}
                  · {row.resultCount} chunks · {formatDateTime(row.createdAt)}
                </span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
