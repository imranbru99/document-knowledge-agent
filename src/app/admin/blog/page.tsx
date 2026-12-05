import Link from "next/link";
import { hasPermission, requireActor } from "@/lib/actor";
import { prisma } from "@/lib/prisma";
import { Forbidden, PageIntro, QueryBanner } from "@/components/ui";
import { one, type SearchParams } from "@/lib/query";

export default async function AdminBlogPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const actor = await requireActor();
  if (!hasPermission(actor, "blog.write")) return <Forbidden permission="blog.write" />;
  const params = await searchParams;
  const posts = await prisma.blogPost.findMany({ orderBy: { updatedAt: "desc" } });
  return (
    <div className="grid gap-6">
      <PageIntro
        eyebrow="Site"
        title="Blog"
        actions={
          <Link className="btn btn-primary" href="/admin/blog/new">
            New post
          </Link>
        }
      />
      <QueryBanner notice={one(params, "notice")} error={one(params, "error")} />
      <div className="table-wrap card">
        <table className="data">
          <thead>
            <tr>
              <th>Title</th>
              <th>Slug</th>
              <th>Status</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {posts.map((post) => (
              <tr key={post.id}>
                <td>{post.title}</td>
                <td>{post.slug}</td>
                <td>{post.published ? "Published" : "Draft"}</td>
                <td>
                  <Link className="link" href={`/admin/blog/${post.id}`}>
                    Edit
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
