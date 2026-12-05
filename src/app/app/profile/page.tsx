import { requireActor } from "@/lib/actor";
import { ActionForm } from "@/components/action-form";
import { Field, PageIntro, QueryBanner, TextArea } from "@/components/ui";
import { one, type SearchParams } from "@/lib/query";
import { updateProfile } from "@/server/library-actions";

export default async function ProfilePage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const actor = await requireActor();
  const params = await searchParams;
  return (
    <div className="grid gap-6">
      <PageIntro eyebrow="Account" title="Profile" lede={`${actor.email} · ${actor.roleName}`} />
      <QueryBanner notice={one(params, "notice")} error={one(params, "error")} />
      <div className="card">
        <ActionForm action={updateProfile} submitLabel="Save profile">
          <Field label="Name" name="name" defaultValue={actor.name} required />
          <Field label="Email" name="email" type="email" defaultValue={actor.email} required />
          <TextArea label="Bio" name="bio" defaultValue={actor.bio} rows={4} />
          <Field label="Current password" name="currentPassword" type="password" autoComplete="current-password" hint="Required only if you change the email or password." />
          <Field label="New password" name="newPassword" type="password" autoComplete="new-password" hint="Leave blank to keep the current password." />
        </ActionForm>
      </div>
    </div>
  );
}
