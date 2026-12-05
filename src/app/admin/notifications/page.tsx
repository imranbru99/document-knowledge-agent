import { hasPermission, requireActor } from "@/lib/actor";
import { prisma } from "@/lib/prisma";
import { ActionForm } from "@/components/action-form";
import { ConfirmSubmit } from "@/components/confirm-submit";
import { Field, Forbidden, PageIntro, QueryBanner, SelectField, TextArea } from "@/components/ui";
import { formatDateTime } from "@/lib/format";
import { one, type SearchParams } from "@/lib/query";
import { createNotification, deleteNotification, markNotificationRead } from "@/server/admin-actions";

export default async function NotificationsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const actor = await requireActor();
  if (!hasPermission(actor, "notifications.write")) return <Forbidden permission="notifications.write" />;
  const params = await searchParams;
  const [notes, users] = await Promise.all([
    prisma.notification.findMany({ include: { user: true }, orderBy: { createdAt: "desc" }, take: 40 }),
    prisma.user.findMany({ orderBy: { name: "asc" } }),
  ]);
  return (
    <div className="grid gap-6">
      <PageIntro eyebrow="System" title="Notifications" lede="These show on the recipient’s library dashboard until they mark them read." />
      <QueryBanner notice={one(params, "notice")} error={one(params, "error")} />
      <div className="card">
        <ActionForm action={createNotification} submitLabel="Send notification">
          <SelectField
            label="Recipient"
            name="userId"
            required
            options={users.map((user) => ({ value: user.id, label: `${user.name} · ${user.email}` }))}
          />
          <Field label="Title" name="title" required />
          <TextArea label="Message" name="body" required rows={4} />
        </ActionForm>
      </div>
      <div className="grid gap-3">
        {notes.map((note) => (
          <article key={note.id} className="card">
            <p className="text-sm text-muted">
              {note.user.email} · {note.read ? "Read" : "Unread"} · {formatDateTime(note.createdAt)}
            </p>
            <h2 className="text-2xl">{note.title}</h2>
            <p className="mt-2">{note.body}</p>
            <div className="mt-3 flex gap-2">
              {!note.read ? (
                <form action={markNotificationRead}>
                  <input type="hidden" name="id" value={note.id} />
                  <button className="btn btn-ghost btn-small" type="submit">
                    Mark read
                  </button>
                </form>
              ) : null}
              <form action={deleteNotification}>
                <input type="hidden" name="id" value={note.id} />
                <ConfirmSubmit label="Delete" message="Delete this notification?" />
              </form>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
