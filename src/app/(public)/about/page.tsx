import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "About",
  description: "Knowledge Docs is a team library for pasted policies, ranked by keyword overlap.",
};

export default function AboutPage() {
  return (
    <article className="mx-auto grid max-w-3xl gap-6 px-4 py-14">
      <p className="eyebrow">About</p>
      <h1 className="text-5xl">A library for the documents a team already has.</h1>
      <p className="text-lg text-muted">
        Harborline Studio kept time off, expenses, and security in a PDF that nobody could quote. Knowledge Docs is the
        replacement we wanted: paste the text, keep the title, and answer a question with the paragraph that actually
        contains the words.
      </p>
      <div className="grid gap-4">
        <section className="card">
          <h2 className="text-2xl">Who it is for</h2>
          <p className="mt-2 text-muted">
            Members read and add documents. Librarians (staff) tend the library, the queue, and the public site. Admins
            also assign roles and can delete accounts. Staff cannot edit roles or delete users.
          </p>
        </section>
        <section className="card">
          <h2 className="text-2xl">What it refuses to pretend</h2>
          <p className="mt-2 text-muted">
            There is no vector database and no paid embedding API. Search is keyword overlap on chunks. The job queue
            exists so a later indexing step can stamp indexedAt without changing the screens that enqueue INDEX_DOC.
          </p>
        </section>
      </div>
    </article>
  );
}
