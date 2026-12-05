import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Features",
  description: "How Knowledge Docs chunks pasted text and ranks those chunks by keyword overlap.",
};

export default function FeaturesPage() {
  return (
    <article className="mx-auto grid max-w-3xl gap-6 px-4 py-14">
      <p className="eyebrow">Features</p>
      <h1 className="text-5xl">Search you can explain out loud.</h1>
      <p className="text-lg text-muted">
        A document is a title plus the text someone pasted. On save, the text is cut into chunks. Search does not call
        an embedding model. It counts words.
      </p>
      <section className="card">
        <h2 className="text-2xl">Chunking</h2>
        <p className="mt-2 text-muted">
          A blank line starts a new chunk. If a paragraph is longer than about 500 characters, it is split at the last
          space at or before that length. Each chunk keeps a position, starting at zero. Editing the text replaces the
          chunks and clears indexedAt.
        </p>
      </section>
      <section className="card">
        <h2 className="text-2xl">Scoring</h2>
        <p className="mt-2 text-muted">
          The query is split into distinct words of two letters or more. A chunk scores one point for each of those
          words that appears as a whole word in its text. Higher scores rank first. Equal scores keep the earlier position. The answer
          panel quotes the top chunks and lists the source titles those quotes came from.
        </p>
      </section>
      <section className="card">
        <h2 className="text-2xl">The search flag and the queue</h2>
        <p className="mt-2 text-muted">
          searchEnabled is a setting. When it is off, the search page stops ranking and does not record a query. Admins
          turn it back on from settings. INDEX_DOC is a job whose payload is a document id. Running the queue, from the
          admin button or from npm run jobs, sets indexedAt. That stamp is reserved for a future vector step. Keyword
          search already uses the chunks.
        </p>
      </section>
    </article>
  );
}
