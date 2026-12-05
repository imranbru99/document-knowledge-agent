import Link from "next/link";

export default function AppNotFound() {
  return (
    <div className="card">
      <h1 className="text-3xl">That document is not in the library.</h1>
      <p className="mt-2 text-muted">The link may be old, or the document was deleted.</p>
      <Link className="btn btn-ghost mt-4" href="/app/documents">
        All documents
      </Link>
    </div>
  );
}
