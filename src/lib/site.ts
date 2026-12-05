export const siteName = "Knowledge Docs";

export const siteDescription =
  "A team library for pasted documents. Search ranks chunks by keyword overlap and quotes the passages that matched, with the source titles beside the answer.";

export function siteUrl() {
  return process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
}

export const TIMEZONES = [
  "America/Los_Angeles",
  "America/Denver",
  "America/Chicago",
  "America/New_York",
  "Europe/London",
  "Europe/Berlin",
  "Asia/Dhaka",
  "Asia/Singapore",
  "Australia/Sydney",
  "UTC",
] as const;

export const CONTACT_STATUSES = ["NEW", "READ", "CLOSED"] as const;
