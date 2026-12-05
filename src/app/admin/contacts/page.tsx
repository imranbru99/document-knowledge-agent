import { hasPermission, requireActor } from "@/lib/actor";
import { prisma } from "@/lib/prisma";
import { ConfirmSubmit } from "@/components/confirm-submit";
import { Forbidden, PageIntro, QueryBanner } from "@/components/ui";
import { formatDateTime } from "@/lib/format";
import { one, type SearchParams } from "@/lib/query";
import { CONTACT_STATUSES } from "@/lib/site";
import { deleteContact, updateContact } from "@/server/admin-actions";

export default async function ContactsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const actor = await requireActor();
  if (!hasPermission(actor, "contacts.read")) return <Forbidden permission="contacts.read" />;
  const params = await searchParams;
  const messages = await prisma.contactMessage.findMany({ orderBy: { createdAt: "desc" } });
  return (
    <div className="grid gap-6">
      <PageIntro eyebrow="Site" title="Messages" />
      <QueryBanner notice={one(params, "notice")} error={one(params, "error")} />
      <div className="grid gap-3">
        {messages.map((message) => (
          <article key={message.id} className="card">
            <p className="text-sm text-muted">
              {message.name} · {message.email} · {formatDateTime(message.createdAt)}
            </p>
            <h2 className="text-2xl">{message.subject}</h2>
            <p className="mt-2 whitespace-pre-wrap">{message.message}</p>
            <form className="mt-3 flex flex-wrap items-center gap-2" action={updateContact}>
              <input type="hidden" name="id" value={message.id} />
              <label className="text-sm" htmlFor={`status-${message.id}`}>
                Status
              </label>
              <select id={`status-${message.id}`} className="select max-w-40" name="status" defaultValue={message.status}>
                {CONTACT_STATUSES.map((status) => (
                  <option key={status}>{status}</option>
                ))}
              </select>
              <button className="btn btn-ghost btn-small" type="submit">
                Save
              </button>
            </form>
            <form className="mt-2" action={deleteContact}>
              <input type="hidden" name="id" value={message.id} />
              <ConfirmSubmit label="Delete" message="Delete this message?" />
            </form>
          </article>
        ))}
        {messages.length === 0 ? <p className="text-muted">No messages yet.</p> : null}
      </div>
    </div>
  );
}
