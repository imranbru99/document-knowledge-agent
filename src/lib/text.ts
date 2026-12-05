export function str(form: FormData, key: string) {
  const value = form.get(key);
  return typeof value === "string" ? value.trim() : "";
}

export function checked(form: FormData, key: string) {
  return form.get(key) === "on";
}

export function clip(value: string, max: number) {
  return value.length > max ? value.slice(0, max) : value;
}

export function slugify(value: string) {
  const slug = value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  return (slug || "post").slice(0, 80);
}

export function excerpt(text: string, length = 180) {
  const flat = text.replace(/\s+/g, " ").trim();
  if (flat.length <= length) return flat;
  return `${flat.slice(0, length - 1).trimEnd()}…`;
}

export function isEmail(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) && value.length <= 160;
}

export function keywordsOf(query: string) {
  return [
    ...new Set(
      query
        .toLowerCase()
        .split(/[^a-z0-9]+/)
        .map((word) => word.replace(/[%_]/g, ""))
        .filter((word) => word.length > 1),
    ),
  ];
}

export function roleNameOf(raw: string) {
  return raw
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, "_")
    .replace(/^_|_$/g, "")
    .slice(0, 40);
}

export function settingKeyOf(raw: string) {
  const key = raw.trim();
  if (!/^[A-Za-z][A-Za-z0-9_.-]{0,60}$/.test(key)) return "";
  return key;
}
