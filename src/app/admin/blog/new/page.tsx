import { hasPermission, requireActor } from "@/lib/actor";
import { ActionForm } from "@/components/action-form";
import { Checkbox, Field, Forbidden, PageIntro, TextArea } from "@/components/ui";
import { saveBlog } from "@/server/admin-actions";

export default async function NewBlogPage() {
  const actor = await requireActor();
  if (!hasPermission(actor, "blog.write")) return <Forbidden permission="blog.write" />;
  return (
    <div className="grid gap-6">
      <PageIntro eyebrow="Site" title="New post" lede="Separate paragraphs with a blank line. Start a line with ## for a heading." />
      <div className="card">
        <ActionForm action={saveBlog} submitLabel="Save post">
          <Field label="Title" name="title" required />
          <Field label="Slug" name="slug" hint="Leave blank to build it from the title." />
          <TextArea label="Excerpt" name="excerpt" required rows={3} />
          <TextArea label="Content" name="content" required rows={12} />
          <Checkbox label="Published" name="published" />
        </ActionForm>
      </div>
    </div>
  );
}
