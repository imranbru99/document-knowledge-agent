"use server";

import { compare, hash } from "bcryptjs";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { audit } from "@/lib/audit";
import { canDeleteDocument, canEditCollection, canEditDocument } from "@/lib/access";
import { hasPermission, requireActor } from "@/lib/actor";
import { replaceChunks } from "@/lib/chunks";
import type { FormState } from "@/lib/forms";
import { errorRedirect, noticeRedirect } from "@/lib/http";
import { enqueueIndexDoc } from "@/lib/jobs";
import { searchDocuments } from "@/lib/search";
import { setSessionCookie, signSession } from "@/lib/session";
import { searchEnabled } from "@/lib/settings";
import { TIMEZONES } from "@/lib/site";
import { checked, clip, isEmail, keywordsOf, str } from "@/lib/text";

async function resolveCollection(collectionId: string) {
  if (!collectionId) return null;
  return prisma.collection.findUnique({ where: { id: collectionId } });
}

export async function createDocument(_prev: FormState, formData: FormData): Promise<FormState> {
  const actor = await requireActor();
  if (!hasPermission(actor, "documents.write")) return { error: "You cannot add documents." };
  const title = clip(str(formData, "title"), 180);
  const body = clip(str(formData, "body"), 40000);
  if (!title || !body) return { error: "Title and text are both required." };
  const requested = str(formData, "collectionId");
  const collection = await resolveCollection(requested);
  if (requested && !collection) return { error: "Choose a collection from the list." };

  const document = await prisma.document.create({
    data: { title, body, collectionId: collection?.id ?? null, userId: actor.id },
  });
  await replaceChunks(document.id, body);
  await enqueueIndexDoc(document.id, actor.id);
  await audit(actor.id, "create", "Document", document.id, title);
  redirect(`/app/documents/${document.id}`);
}

export async function updateDocument(_prev: FormState, formData: FormData): Promise<FormState> {
  const actor = await requireActor();
  const id = str(formData, "id");
  const document = await prisma.document.findUnique({ where: { id } });
  if (!document || !canEditDocument(actor, document.userId)) return { error: "You cannot edit that document." };
  const title = clip(str(formData, "title"), 180);
  const body = clip(str(formData, "body"), 40000);
  if (!title || !body) return { error: "Title and text are both required." };
  const requested = str(formData, "collectionId");
  const collection = await resolveCollection(requested);
  if (requested && !collection) return { error: "Choose a collection from the list." };

  const changed = title !== document.title || body !== document.body || (collection?.id ?? null) !== document.collectionId;
  await prisma.document.update({
    where: { id },
    data: {
      title,
      body,
      collectionId: collection?.id ?? null,
      ...(body !== document.body || title !== document.title ? { indexedAt: null } : {}),
    },
  });
  if (body !== document.body) await replaceChunks(id, body);
  if (changed) await enqueueIndexDoc(id, actor.id);
  await audit(actor.id, "update", "Document", id, title);
  redirect(`/app/documents/${id}`);
}

export async function deleteDocument(formData: FormData) {
  const actor = await requireActor();
  const id = str(formData, "id");
  const document = await prisma.document.findUnique({ where: { id } });
  if (!document || !canDeleteDocument(actor, document.userId)) {
    errorRedirect("/app/documents", "You cannot delete that document.");
  }
  await prisma.document.delete({ where: { id } });
  await audit(actor.id, "delete", "Document", id, document.title);
  noticeRedirect("/app/documents", "Document deleted.");
}

export async function enqueueOwnIndex(formData: FormData) {
  const actor = await requireActor();
  const id = str(formData, "id");
  const document = await prisma.document.findUnique({ where: { id } });
  if (!document || !canEditDocument(actor, document.userId)) {
    errorRedirect("/app/documents", "You cannot queue that document.");
  }
  await enqueueIndexDoc(document.id, actor.id);
  await audit(actor.id, "enqueue", "Job", document.id, "INDEX_DOC");
  noticeRedirect(`/app/documents/${document.id}`, "INDEX_DOC queued. Run it from admin, or use npm run jobs.");
}

export async function createCollection(_prev: FormState, formData: FormData): Promise<FormState> {
  const actor = await requireActor();
  if (!hasPermission(actor, "collections.write")) return { error: "You cannot create collections." };
  const name = clip(str(formData, "name"), 80);
  const description = clip(str(formData, "description"), 500);
  if (!name) return { error: "A collection needs a name." };
  const existing = await prisma.collection.findUnique({ where: { name } });
  if (existing) return { error: "A collection with that name already exists." };
  const collection = await prisma.collection.create({
    data: { name, description, userId: actor.id },
  });
  await audit(actor.id, "create", "Collection", collection.id, name);
  redirect(`/app/collections/${collection.id}`);
}

export async function updateCollection(_prev: FormState, formData: FormData): Promise<FormState> {
  const actor = await requireActor();
  const id = str(formData, "id");
  const collection = await prisma.collection.findUnique({ where: { id } });
  if (!collection || !canEditCollection(actor, collection.userId)) return { error: "You cannot edit that collection." };
  const name = clip(str(formData, "name"), 80);
  const description = clip(str(formData, "description"), 500);
  if (!name) return { error: "A collection needs a name." };
  const clash = await prisma.collection.findFirst({ where: { name, NOT: { id } } });
  if (clash) return { error: "A collection with that name already exists." };
  await prisma.collection.update({ where: { id }, data: { name, description } });
  await audit(actor.id, "update", "Collection", id, name);
  redirect(`/app/collections/${id}`);
}

export async function deleteCollection(formData: FormData) {
  const actor = await requireActor();
  const id = str(formData, "id");
  const collection = await prisma.collection.findUnique({ where: { id } });
  if (!collection || !canEditCollection(actor, collection.userId)) {
    errorRedirect("/app/collections", "You cannot delete that collection.");
  }
  await prisma.collection.delete({ where: { id } });
  await audit(actor.id, "delete", "Collection", id, collection.name);
  noticeRedirect("/app/collections", "Collection deleted. Its documents stayed in the library, unfiled.");
}

export async function runSearch(formData: FormData) {
  const actor = await requireActor();
  const query = clip(str(formData, "query"), 200);
  if (!(await searchEnabled())) {
    errorRedirect(
      `/app/search?q=${encodeURIComponent(query)}`,
      "Search is turned off. An admin can set searchEnabled back to true.",
    );
  }
  if (keywordsOf(query).length === 0) {
    errorRedirect("/app/search", "Use at least one word of two letters or more.");
  }
  const { hits } = await searchDocuments(query);
  await prisma.searchQuery.create({
    data: { query, resultCount: hits.length, userId: actor.id },
  });
  await audit(actor.id, "create", "SearchQuery", null, query);
  redirect(`/app/search?q=${encodeURIComponent(query)}`);
}

export async function updateProfile(_prev: FormState, formData: FormData): Promise<FormState> {
  const actor = await requireActor();
  const name = clip(str(formData, "name"), 80);
  const bio = clip(str(formData, "bio"), 500);
  const email = str(formData, "email").toLowerCase();
  const newPassword = str(formData, "newPassword");
  if (name.length < 2) return { error: "Name is required." };
  if (!isEmail(email)) return { error: "Enter a valid email address." };
  if (newPassword && newPassword.length < 8) return { error: "A new password needs at least 8 characters." };

  const user = await prisma.user.findUnique({ where: { id: actor.id } });
  if (!user) return { error: "Account not found." };
  if (email !== actor.email || newPassword) {
    const password = str(formData, "currentPassword");
    if (!(await compare(password, user.passwordHash))) {
      return { error: "Enter your current password to change the email or password." };
    }
  }
  if (email !== actor.email) {
    const taken = await prisma.user.findUnique({ where: { email } });
    if (taken) return { error: "That email is already in use." };
  }

  await prisma.user.update({
    where: { id: actor.id },
    data: {
      name,
      bio,
      email,
      ...(newPassword ? { passwordHash: await hash(newPassword, 10) } : {}),
    },
  });
  await setSessionCookie(await signSession({ sub: actor.id, email, role: actor.roleName, name }));
  await audit(actor.id, "update", "User", actor.id, "profile");
  noticeRedirect("/app/profile", "Profile saved.");
}

export async function updatePreferences(_prev: FormState, formData: FormData): Promise<FormState> {
  const actor = await requireActor();
  const timezone = str(formData, "timezone");
  if (!TIMEZONES.includes(timezone as (typeof TIMEZONES)[number])) {
    return { error: "Choose a timezone from the list." };
  }
  await prisma.user.update({
    where: { id: actor.id },
    data: { timezone, digestEnabled: checked(formData, "digestEnabled") },
  });
  await audit(actor.id, "update", "User", actor.id, "preferences");
  noticeRedirect("/app/settings", "Preferences saved.");
}

export async function markOwnNotification(formData: FormData) {
  const actor = await requireActor();
  const id = str(formData, "id");
  await prisma.notification.updateMany({ where: { id, userId: actor.id }, data: { read: true } });
  noticeRedirect("/app", "Notification marked read.");
}
