import { requireActor } from "@/lib/actor";
import { ActionForm } from "@/components/action-form";
import { Checkbox, PageIntro, QueryBanner, SelectField } from "@/components/ui";
import { one, type SearchParams } from "@/lib/query";
import { TIMEZONES } from "@/lib/site";
import { updatePreferences } from "@/server/library-actions";

export default async function SettingsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const actor = await requireActor();
  const params = await searchParams;
  return (
    <div className="grid gap-6">
      <PageIntro eyebrow="Account" title="Settings" lede="Timezone is stored on your account. Digest is a preference only; this app does not send mail." />
      <QueryBanner notice={one(params, "notice")} error={one(params, "error")} />
      <div className="card">
        <ActionForm action={updatePreferences} submitLabel="Save preferences">
          <SelectField
            label="Timezone"
            name="timezone"
            defaultValue={actor.timezone}
            options={TIMEZONES.map((zone) => ({ value: zone, label: zone }))}
          />
          <Checkbox label="Send me a digest when the library changes" name="digestEnabled" defaultChecked={actor.digestEnabled} />
        </ActionForm>
      </div>
    </div>
  );
}
