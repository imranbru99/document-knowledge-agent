import Link from "next/link";
import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { formatDate } from "@/lib/format";

export const metadata: Metadata = {
  title: "Blog",
  description: "Notes from the Knowledge Docs desk on chunking, titles, and keyword search.",
};

export default async function BlogPage() {
  const posts = await prisma.blogPost.findMany({
    where: { published: true },
    orderBy: { publishedAt: "desc" },
  });
  return (
    <div className="mx-auto grid max-w-3xl gap-6 px-4 py-14">
      <div>
        <p className="eyebrow">Blog</p>
        <h1 className="mt-2 text-5xl">From the desk</h1>
      </div>
      {posts.length === 0 ? <p>No published posts yet.</p> : null}
      {posts.map((post) => (
        <article key={post.id} className="card">
          <p className="text-sm text-muted">{post.publishedAt ? formatDate(post.publishedAt) : "Draft"}</p>
          <h2 className="mt-1 text-3xl">
            <Link className="no-underline" href={`/blog/${post.slug}`}>
              {post.title}
            </Link>
          </h2>
          <p className="mt-2 text-muted">{post.excerpt}</p>
        </article>
      ))}
    </div>
  );
}
