import type { Metadata } from "next";
import { ActionForm } from "@/components/action-form";
import { Field, QueryBanner, TextArea } from "@/components/ui";
import { one, type SearchParams } from "@/lib/query";
import { sendContact } from "@/server/site-actions";

export const metadata: Metadata = {
  title: "Contact",
  description: "Write to the Knowledge Docs desk about a team library.",
};

export default async function ContactPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const params = await searchParams;
  return (
    <div className="mx-auto grid max-w-xl gap-6 px-4 py-14">
      <div>
        <p className="eyebrow">Contact</p>
        <h1 className="mt-2 text-5xl">Write to the desk</h1>
        <p className="mt-3 text-muted">A person reads these messages in the admin inbox. There is no chatbot on this form.</p>
      </div>
      <QueryBanner notice={one(params, "notice")} />
      <ActionForm action={sendContact} submitLabel="Send message" pendingLabel="Sending…">
        <Field label="Name" name="name" required />
        <Field label="Email" name="email" type="email" required autoComplete="email" />
        <Field label="Subject" name="subject" required />
        <TextArea label="Message" name="message" required rows={6} />
      </ActionForm>
    </div>
  );
}
