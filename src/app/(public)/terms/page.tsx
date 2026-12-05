import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Terms",
  description: "Terms for using the Knowledge Docs team library.",
};

export default function TermsPage() {
  return (
    <article className="mx-auto grid max-w-3xl gap-4 px-4 py-14">
      <p className="eyebrow">Terms</p>
      <h1 className="text-5xl">Use the library in good faith</h1>
      <p>
        Knowledge Docs is a place to store team documents you have the right to keep. Do not paste secrets you are not
        allowed to share with the other people in the workspace. Members can read the shared library.
      </p>
      <p>
        Search ranks chunks by keyword overlap. It can miss a paraphrase that never uses your words. Treat a quote as
        a pointer back to the source title, and read the document before you act on a policy.
      </p>
      <p>
        Admins may suspend search with the searchEnabled setting, remove accounts, and edit roles. Staff may tend the
        library and the queue. Staff may not edit roles or delete users. We may remove content that breaks these terms.
      </p>
    </article>
  );
}
