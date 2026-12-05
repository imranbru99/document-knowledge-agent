import { hasPermission, requireActor } from "@/lib/actor";
import { prisma } from "@/lib/prisma";
import { ConfirmSubmit } from "@/components/confirm-submit";
import { Checkbox, Field, Forbidden, PageIntro, QueryBanner } from "@/components/ui";
import { one, type SearchParams } from "@/lib/query";
import { PROTECTED_SETTINGS, searchEnabled } from "@/lib/settings";
import { deleteSetting, saveSearchFlag, upsertSetting } from "@/server/admin-actions";

export default async function SettingsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const actor = await requireActor();
  if (!hasPermission(actor, "settings.write") && !hasPermission(actor, "admin.access")) {
    return <Forbidden permission="settings.write" />;
  }
  const params = await searchParams;
  const [settings, enabled, canWrite] = await Promise.all([
    prisma.setting.findMany({ orderBy: { key: "asc" } }),
    searchEnabled(),
    Promise.resolve(hasPermission(actor, "settings.write")),
  ]);
  const protectedKeys = new Set<string>(PROTECTED_SETTINGS);
  return (
    <div className="grid gap-6">
      <PageIntro
        eyebrow="System"
        title="Settings"
        lede="searchEnabled turns keyword ranking on or off. siteName and supportEmail stay even if you change their values."
      />
      <QueryBanner notice={one(params, "notice")} error={one(params, "error")} />
      {canWrite ? (
        <form className="card grid gap-3" action={saveSearchFlag}>
          <Checkbox label="searchEnabled — rank chunks and record queries" name="searchEnabled" defaultChecked={enabled} />
          <div>
            <button className="btn btn-primary" type="submit">
              Save search flag
            </button>
          </div>
        </form>
      ) : (
        <p>Search is {enabled ? "on" : "off"}.</p>
      )}
      {canWrite ? (
        <form className="card grid gap-3 md:grid-cols-[1fr_1fr_auto] md:items-end" action={upsertSetting}>
          <Field label="Key" name="key" required idPrefix="setting" />
          <Field label="Value" name="value" required idPrefix="setting" />
          <button className="btn btn-ghost" type="submit">
            Save setting
          </button>
        </form>
      ) : null}
      <div className="table-wrap card">
        <table className="data">
          <thead>
            <tr>
              <th>Key</th>
              <th>Value</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {settings.map((setting) => (
              <tr key={setting.id}>
                <td>{setting.key}</td>
                <td className="break-all">{setting.value}</td>
                <td>
                  {canWrite && !protectedKeys.has(setting.key) ? (
                    <form action={deleteSetting}>
                      <input type="hidden" name="id" value={setting.id} />
                      <ConfirmSubmit label="Delete" message="Delete this setting?" />
                    </form>
                  ) : (
                    "Kept"
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
