import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy",
  description: "What Knowledge Docs stores about accounts, documents, and searches.",
};

export default function PrivacyPage() {
  return (
    <article className="mx-auto grid max-w-3xl gap-4 px-4 py-14">
      <p className="eyebrow">Privacy</p>
      <h1 className="text-5xl">What we keep</h1>
      <p>
        An account stores your name, email, a password hash, a short bio, a timezone, and whether you want a digest.
        The password is hashed with bcrypt. The session is an httpOnly JWT cookie. We do not put the token in
        localStorage.
      </p>
      <p>
        Documents are the title and text you paste, plus the chunks derived from that text. We do not accept file
        binaries and we do not send document text to a paid API. Searches store the query string and how many chunks
        matched, so the admin charts can show volume.
      </p>
      <p>
        Contact messages store the name, email, subject, and message you submit. Audit rows record who changed an
        account, a document, a role, or a setting. An admin can remove an audit row. Staff can read the log.
      </p>
    </article>
  );
}
