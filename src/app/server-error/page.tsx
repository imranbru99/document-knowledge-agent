import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Server error",
  description: "The designed stop for a failed server render.",
  robots: { index: false, follow: false },
};

export default function ServerErrorPage() {
  return (
    <main id="main" className="mx-auto grid max-w-xl flex-1 content-center gap-4 px-4 py-20">
      <p className="eyebrow">Server error</p>
      <h1 className="text-5xl">The library could not finish that request.</h1>
      <p className="text-muted">
        This page is the designed stop for a failed render. When a live screen throws, the error boundary shows the
        same kind of message with a retry button. There is no separate /500 route.
      </p>
      <div className="flex flex-wrap gap-2">
        <Link className="btn btn-primary" href="/">
          Home
        </Link>
        <Link className="btn btn-ghost" href="/contact">
          Contact
        </Link>
      </div>
    </main>
  );
}
