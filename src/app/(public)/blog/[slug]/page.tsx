import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { Prose } from "@/components/prose";
import { formatDate } from "@/lib/format";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const post = await prisma.blogPost.findUnique({ where: { slug } });
  if (!post || !post.published) return { title: "Post" };
  return { title: post.title, description: post.excerpt };
}

export default async function BlogPostPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = await prisma.blogPost.findUnique({ where: { slug }, include: { author: true } });
  if (!post || !post.published) notFound();
  return (
    <article className="mx-auto grid max-w-3xl gap-4 px-4 py-14">
      <p className="eyebrow">Blog</p>
      <h1 className="text-5xl">{post.title}</h1>
      <p className="text-sm text-muted">
        {post.publishedAt ? formatDate(post.publishedAt) : null}
        {post.author ? ` · ${post.author.name}` : ""}
      </p>
      <Prose text={post.content} />
    </article>
  );
}
