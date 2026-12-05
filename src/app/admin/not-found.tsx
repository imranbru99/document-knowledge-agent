import Link from "next/link";

export default function AdminNotFound() {
  return (
    <div className="card">
      <h1 className="text-3xl">That record is not in the console.</h1>
      <Link className="btn btn-ghost mt-4" href="/admin">
        Back to admin
      </Link>
    </div>
  );
}
