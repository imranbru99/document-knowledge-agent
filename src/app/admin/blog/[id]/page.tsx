import { notFound } from "next/navigation";
import { hasPermission, requireActor } from "@/lib/actor";
import { prisma } from "@/lib/prisma";
import { ActionForm } from "@/components/action-form";
import { ConfirmSubmit } from "@/components/confirm-submit";
import { Checkbox, Field, Forbidden, PageIntro, QueryBanner, TextArea } from "@/components/ui";
import { one, type SearchParams } from "@/lib/query";
import { deleteBlog, saveBlog } from "@/server/admin-actions";

export default async function EditBlogPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<SearchParams>;
}) {
  const actor = await requireActor();
  if (!hasPermission(actor, "blog.write")) return <Forbidden permission="blog.write" />;
  const { id } = await params;
  const query = await searchParams;
  const post = await prisma.blogPost.findUnique({ where: { id } });
  if (!post) notFound();
  return (
    <div className="grid gap-6">
      <PageIntro eyebrow="Site" title={post.title} />
      <QueryBanner notice={one(query, "notice")} error={one(query, "error")} />
      <div className="card">
        <ActionForm action={saveBlog} submitLabel="Save post">
          <input type="hidden" name="id" value={post.id} />
          <Field label="Title" name="title" defaultValue={post.title} required />
          <Field label="Slug" name="slug" defaultValue={post.slug} />
          <TextArea label="Excerpt" name="excerpt" defaultValue={post.excerpt} required rows={3} />
          <TextArea label="Content" name="content" defaultValue={post.content} required rows={12} />
          <Checkbox label="Published" name="published" defaultChecked={post.published} />
        </ActionForm>
      </div>
      <form action={deleteBlog}>
        <input type="hidden" name="id" value={post.id} />
        <ConfirmSubmit label="Delete post" message="Delete this post?" className="btn btn-danger" />
      </form>
    </div>
  );
}
