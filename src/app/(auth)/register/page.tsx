import type { Metadata } from "next";
import Link from "next/link";
import { ActionForm } from "@/components/action-form";
import { ThemeToggle } from "@/components/theme-toggle";
import { Field } from "@/components/ui";
import { siteName } from "@/lib/site";
import { register } from "@/server/auth-actions";

export const metadata: Metadata = { title: "Create account", description: "Create a Knowledge Docs member account." };

export default function RegisterPage() {
  return (
    <main id="main" className="mx-auto grid w-full max-w-md flex-1 content-center gap-6 px-4 py-16">
      <div className="flex items-center justify-between">
        <Link href="/" className="text-2xl no-underline">
          {siteName}
        </Link>
        <ThemeToggle />
      </div>
      <div>
        <h1 className="text-4xl">Create an account</h1>
        <p className="mt-2 text-muted">New accounts are members. An admin can later assign librarian or admin access.</p>
      </div>
      <ActionForm action={register} submitLabel="Create account" pendingLabel="Creating…">
        <Field name="name" label="Name" required autoComplete="name" />
        <Field name="email" label="Email" type="email" required autoComplete="email" />
        <Field name="password" label="Password" type="password" required autoComplete="new-password" hint="At least 8 characters." />
      </ActionForm>
      <p className="text-sm text-muted">
        Already have an account?{" "}
        <Link className="link" href="/login">
          Sign in
        </Link>
      </p>
    </main>
  );
}
