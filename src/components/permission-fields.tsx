export function PermissionFields({
  permissions,
  selected,
  readOnly = false,
}: {
  permissions: { id: string; key: string; description: string }[];
  selected: Set<string>;
  readOnly?: boolean;
}) {
  return (
    <fieldset className="grid gap-2" disabled={readOnly}>
      <legend className="text-sm font-semibold">Permissions</legend>
      {permissions.map((permission) => (
        <label key={permission.id} className="flex items-start gap-2 text-sm">
          <input
            type="checkbox"
            name="permission"
            value={permission.id}
            defaultChecked={selected.has(permission.id)}
            className="mt-1"
          />
          <span>
            <span className="font-semibold">{permission.key}</span>
            <span className="block text-muted">{permission.description}</span>
          </span>
        </label>
      ))}
    </fieldset>
  );
}
