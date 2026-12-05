"use server";

import { hash } from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { audit } from "@/lib/audit";
import { hasPermission, requirePermission } from "@/lib/actor";
import { replaceChunks } from "@/lib/chunks";
import type { FormState } from "@/lib/forms";
import { errorRedirect, noticeRedirect } from "@/lib/http";
import { enqueueIndexDoc, processPendingJobs } from "@/lib/jobs";
import { SYSTEM_ROLES } from "@/lib/permissions";
import { PROTECTED_SETTINGS } from "@/lib/settings";
import { CONTACT_STATUSES, TIMEZONES } from "@/lib/site";
import { checked, clip, isEmail, roleNameOf, settingKeyOf, slugify, str } from "@/lib/text";

function isSystemRole(name: string) {
  return SYSTEM_ROLES.includes(name as (typeof SYSTEM_ROLES)[number]);
}

export async function createUser(_prev: FormState, formData: FormData): Promise<FormState> {
  const actor = await requirePermission("users.write", "/admin/users");
  const name = clip(str(formData, "name"), 80);
  const email = str(formData, "email").toLowerCase();
  const password = str(formData, "password");
  const bio = clip(str(formData, "bio"), 500);
  if (name.length < 2) return { error: "Name is required." };
  if (!isEmail(email)) return { error: "Enter a valid email." };
  if (password.length < 8) return { error: "Use at least 8 characters for the password." };
  if (await prisma.user.findUnique({ where: { email } })) return { error: "That email is already in use." };

  let roleId = str(formData, "roleId");
  if (!hasPermission(actor, "roles.write")) {
    const userRole = await prisma.role.findUnique({ where: { name: "USER" } });
    if (!userRole) return { error: "The member role is missing." };
    roleId = userRole.id;
  }
  const role = await prisma.role.findUnique({ where: { id: roleId } });
  if (!role) return { error: "Choose a role." };

  const user = await prisma.user.create({
    data: { name, email, bio, passwordHash: await hash(password, 10), roleId: role.id },
  });
  await audit(actor.id, "create", "User", user.id, email);
  noticeRedirect("/admin/users", "Account created.");
}

export async function updateUser(_prev: FormState, formData: FormData): Promise<FormState> {
  const actor = await requirePermission("users.write", "/admin/users");
  const id = str(formData, "id");
  const user = await prisma.user.findUnique({ where: { id }, include: { role: true } });
  if (!user) return { error: "Account not found." };
  const name = clip(str(formData, "name"), 80);
  const email = str(formData, "email").toLowerCase();
  const bio = clip(str(formData, "bio"), 500);
  const timezone = str(formData, "timezone");
  const password = str(formData, "password");
  if (name.length < 2) return { error: "Name is required." };
  if (!isEmail(email)) return { error: "Enter a valid email." };
  if (!TIMEZONES.includes(timezone as (typeof TIMEZONES)[number])) return { error: "Choose a timezone." };
  const clash = await prisma.user.findFirst({ where: { email, NOT: { id } } });
  if (clash) return { error: "That email is already in use." };
  if (password && password.length < 8) return { error: "A new password needs at least 8 characters." };

  let roleId = user.roleId;
  const requestedRole = str(formData, "roleId");
  if (requestedRole && requestedRole !== user.roleId) {
    if (!hasPermission(actor, "roles.write")) return { error: "Staff cannot change roles." };
    const role = await prisma.role.findUnique({ where: { id: requestedRole } });
    if (!role) return { error: "Choose a role." };
    if (user.role.name === "ADMIN" && role.name !== "ADMIN") {
      const admins = await prisma.user.count({ where: { role: { name: "ADMIN" } } });
      if (admins <= 1) return { error: "Keep at least one admin account." };
    }
    roleId = role.id;
  }

  await prisma.user.update({
    where: { id },
    data: {
      name,
      email,
      bio,
      timezone,
      digestEnabled: checked(formData, "digestEnabled"),
      roleId,
      ...(password ? { passwordHash: await hash(password, 10) } : {}),
    },
  });
  await audit(actor.id, "update", "User", id, email);
  noticeRedirect(`/admin/users/${id}`, "Account saved.");
}

export async function deleteUser(formData: FormData) {
  const actor = await requirePermission("users.delete", "/admin/users");
  const id = str(formData, "id");
  if (id === actor.id) errorRedirect("/admin/users", "You cannot delete your own account.");
  const user = await prisma.user.findUnique({ where: { id }, include: { role: true } });
  if (!user) errorRedirect("/admin/users", "Account not found.");
  if (user.role.name === "ADMIN") {
    const admins = await prisma.user.count({ where: { role: { name: "ADMIN" } } });
    if (admins <= 1) errorRedirect("/admin/users", "Keep at least one admin account.");
  }
  await prisma.user.delete({ where: { id } });
  await audit(actor.id, "delete", "User", id, user.email);
  noticeRedirect("/admin/users", "Account deleted.");
}

export async function createRole(_prev: FormState, formData: FormData): Promise<FormState> {
  const actor = await requirePermission("roles.write", "/admin/roles");
  const name = roleNameOf(str(formData, "name"));
  const description = clip(str(formData, "description"), 400);
  if (!name) return { error: "Role name is required." };
  if (await prisma.role.findUnique({ where: { name } })) return { error: "That role name is already in use." };
  const permissions = await prisma.permission.findMany({
    where: { id: { in: formData.getAll("permission").map(String) } },
  });
  if (permissions.length === 0) return { error: "Choose at least one permission." };
  const role = await prisma.role.create({ data: { name, description } });
  await prisma.rolePermission.createMany({
    data: permissions.map((permission) => ({ roleId: role.id, permissionId: permission.id })),
  });
  await audit(actor.id, "create", "Role", role.id, name);
  noticeRedirect("/admin/roles", "Role created.");
}

export async function updateRole(_prev: FormState, formData: FormData): Promise<FormState> {
  const actor = await requirePermission("roles.write", "/admin/roles");
  const id = str(formData, "id");
  const role = await prisma.role.findUnique({ where: { id } });
  if (!role) return { error: "Role not found." };
  const description = clip(str(formData, "description"), 400);
  const permissions = await prisma.permission.findMany({
    where: { id: { in: formData.getAll("permission").map(String) } },
  });
  if (permissions.length === 0) return { error: "Choose at least one permission." };
  const keys = new Set(permissions.map((permission) => permission.key));
  if (role.name === "ADMIN" && !keys.has("admin.access")) {
    return { error: "The admin role must keep admin access." };
  }
  if (isSystemRole(role.name) && !keys.has("app.access")) {
    return { error: "System roles must keep library access." };
  }
  let name = role.name;
  if (!isSystemRole(role.name)) {
    name = roleNameOf(str(formData, "name"));
    if (!name) return { error: "Role name is required." };
    const clash = await prisma.role.findFirst({ where: { name, NOT: { id } } });
    if (clash) return { error: "That role name is already in use." };
  }
  await prisma.$transaction([
    prisma.role.update({ where: { id }, data: { name, description } }),
    prisma.rolePermission.deleteMany({ where: { roleId: id } }),
    prisma.rolePermission.createMany({
      data: permissions.map((permission) => ({ roleId: id, permissionId: permission.id })),
    }),
  ]);
  await audit(actor.id, "update", "Role", id, name);
  noticeRedirect(`/admin/roles/${id}`, "Role saved.");
}

export async function deleteRole(formData: FormData) {
  const actor = await requirePermission("roles.write", "/admin/roles");
  const id = str(formData, "id");
  const role = await prisma.role.findUnique({ where: { id } });
  if (!role) errorRedirect("/admin/roles", "Role not found.");
  if (isSystemRole(role.name)) errorRedirect("/admin/roles", "System roles stay in place.");
  const users = await prisma.user.count({ where: { roleId: id } });
  if (users > 0) errorRedirect("/admin/roles", "Move people off this role before deleting it.");
  await prisma.role.delete({ where: { id } });
  await audit(actor.id, "delete", "Role", id, role.name);
  noticeRedirect("/admin/roles", "Role deleted.");
}

async function resolveCollection(collectionId: string) {
  if (!collectionId) return null;
  return prisma.collection.findUnique({ where: { id: collectionId } });
}

export async function adminSaveDocument(_prev: FormState, formData: FormData): Promise<FormState> {
  const actor = await requirePermission("documents.write", "/admin/documents");
  const id = str(formData, "id");
  const title = clip(str(formData, "title"), 180);
  const body = clip(str(formData, "body"), 40000);
  if (!title || !body) return { error: "Title and text are both required." };
  const owner = await prisma.user.findUnique({ where: { id: str(formData, "userId") } });
  if (!owner) return { error: "Choose the author." };
  const requested = str(formData, "collectionId");
  const collection = await resolveCollection(requested);
  if (requested && !collection) return { error: "Choose a collection from the list." };

  if (!id) {
    const document = await prisma.document.create({
      data: { title, body, userId: owner.id, collectionId: collection?.id ?? null },
    });
    await replaceChunks(document.id, body);
    await enqueueIndexDoc(document.id, actor.id);
    await audit(actor.id, "create", "Document", document.id, title);
    noticeRedirect(`/admin/documents/${document.id}`, "Document saved and INDEX_DOC queued.");
  }

  const existing = await prisma.document.findUnique({ where: { id } });
  if (!existing) return { error: "Document not found." };
  const textChanged = existing.body !== body || existing.title !== title;
  await prisma.document.update({
    where: { id },
    data: {
      title,
      body,
      userId: owner.id,
      collectionId: collection?.id ?? null,
      ...(textChanged ? { indexedAt: null } : {}),
    },
  });
  if (existing.body !== body) await replaceChunks(id, body);
  if (textChanged) await enqueueIndexDoc(id, actor.id);
  await audit(actor.id, "update", "Document", id, title);
  noticeRedirect(`/admin/documents/${id}`, "Document saved.");
}

export async function adminDeleteDocument(formData: FormData) {
  const actor = await requirePermission("documents.delete", "/admin/documents");
  const id = str(formData, "id");
  const document = await prisma.document.findUnique({ where: { id } });
  if (!document) errorRedirect("/admin/documents", "Document not found.");
  await prisma.document.delete({ where: { id } });
  await audit(actor.id, "delete", "Document", id, document.title);
  noticeRedirect("/admin/documents", "Document deleted.");
}

export async function adminSaveCollection(_prev: FormState, formData: FormData): Promise<FormState> {
  const actor = await requirePermission("collections.write", "/admin/collections");
  const id = str(formData, "id");
  const name = clip(str(formData, "name"), 80);
  const description = clip(str(formData, "description"), 500);
  if (!name) return { error: "A collection needs a name." };
  const owner = await prisma.user.findUnique({ where: { id: str(formData, "userId") } });
  if (!owner) return { error: "Choose who looks after this collection." };
  const clash = await prisma.collection.findFirst({ where: { name, ...(id ? { NOT: { id } } : {}) } });
  if (clash) return { error: "A collection with that name already exists." };

  if (!id) {
    const collection = await prisma.collection.create({
      data: { name, description, userId: owner.id },
    });
    await audit(actor.id, "create", "Collection", collection.id, name);
    noticeRedirect(`/admin/collections/${collection.id}`, "Collection created.");
  }
  const existing = await prisma.collection.findUnique({ where: { id } });
  if (!existing) return { error: "Collection not found." };
  await prisma.collection.update({ where: { id }, data: { name, description, userId: owner.id } });
  await audit(actor.id, "update", "Collection", id, name);
  noticeRedirect(`/admin/collections/${id}`, "Collection saved.");
}

export async function adminDeleteCollection(formData: FormData) {
  const actor = await requirePermission("collections.write", "/admin/collections");
  const id = str(formData, "id");
  const collection = await prisma.collection.findUnique({ where: { id } });
  if (!collection) errorRedirect("/admin/collections", "Collection not found.");
  await prisma.collection.delete({ where: { id } });
  await audit(actor.id, "delete", "Collection", id, collection.name);
  noticeRedirect("/admin/collections", "Collection deleted. Documents in it are now unfiled.");
}

export async function runJobs() {
  const actor = await requirePermission("jobs.run", "/admin/jobs");
  const result = await processPendingJobs();
  await audit(actor.id, "run", "Job", null, `${result.done} done, ${result.failed} failed`);
  noticeRedirect(
    "/admin/jobs",
    `Processed ${result.processed} job(s): ${result.done} done, ${result.failed} failed.`,
  );
}

export async function enqueueUnindexed() {
  const actor = await requirePermission("jobs.run", "/admin/jobs");
  const documents = await prisma.document.findMany({ where: { indexedAt: null }, select: { id: true } });
  for (const document of documents) {
    await enqueueIndexDoc(document.id, actor.id);
  }
  await audit(actor.id, "enqueue", "Job", null, `INDEX_DOC x${documents.length}`);
  noticeRedirect("/admin/jobs", `Queued indexing for ${documents.length} document(s) that have no indexedAt.`);
}

export async function retryJob(formData: FormData) {
  const actor = await requirePermission("jobs.run", "/admin/jobs");
  const id = str(formData, "id");
  const job = await prisma.job.findUnique({ where: { id } });
  if (!job || job.status === "RUNNING") errorRedirect("/admin/jobs", "That job cannot be retried.");
  await prisma.job.update({
    where: { id },
    data: { status: "PENDING", lastError: "", finishedAt: null, startedAt: null },
  });
  await audit(actor.id, "retry", "Job", id, job.type);
  noticeRedirect("/admin/jobs", "Job returned to the queue.");
}

export async function deleteJob(formData: FormData) {
  const actor = await requirePermission("jobs.run", "/admin/jobs");
  const id = str(formData, "id");
  const job = await prisma.job.findUnique({ where: { id } });
  if (!job) errorRedirect("/admin/jobs", "Job not found.");
  if (job.status === "RUNNING") errorRedirect("/admin/jobs", "Wait until a running job finishes.");
  await prisma.job.delete({ where: { id } });
  await audit(actor.id, "delete", "Job", id, job.type);
  noticeRedirect("/admin/jobs", "Job removed.");
}

export async function upsertSetting(formData: FormData) {
  const actor = await requirePermission("settings.write", "/admin/settings");
  const key = settingKeyOf(str(formData, "key"));
  const value = clip(str(formData, "value"), 2000);
  if (!key) errorRedirect("/admin/settings", "Use a plain setting key, starting with a letter.");
  await prisma.setting.upsert({ where: { key }, update: { value }, create: { key, value } });
  await audit(actor.id, "update", "Setting", null, key);
  noticeRedirect("/admin/settings", "Setting saved.");
}

export async function saveSearchFlag(formData: FormData) {
  const actor = await requirePermission("settings.write", "/admin/settings");
  const value = checked(formData, "searchEnabled") ? "true" : "false";
  await prisma.setting.upsert({
    where: { key: "searchEnabled" },
    update: { value },
    create: { key: "searchEnabled", value },
  });
  await audit(actor.id, "update", "Setting", null, `searchEnabled=${value}`);
  noticeRedirect("/admin/settings", `Search is ${value === "true" ? "on" : "off"}.`);
}

export async function deleteSetting(formData: FormData) {
  const actor = await requirePermission("settings.write", "/admin/settings");
  const id = str(formData, "id");
  const setting = await prisma.setting.findUnique({ where: { id } });
  if (!setting) errorRedirect("/admin/settings", "Setting not found.");
  if (PROTECTED_SETTINGS.includes(setting.key as (typeof PROTECTED_SETTINGS)[number])) {
    errorRedirect("/admin/settings", "That setting stays. Change its value instead of deleting it.");
  }
  await prisma.setting.delete({ where: { id } });
  await audit(actor.id, "delete", "Setting", id, setting.key);
  noticeRedirect("/admin/settings", "Setting removed.");
}

export async function createNotification(_prev: FormState, formData: FormData): Promise<FormState> {
  const actor = await requirePermission("notifications.write", "/admin/notifications");
  const title = clip(str(formData, "title"), 140);
  const body = clip(str(formData, "body"), 2000);
  const user = await prisma.user.findUnique({ where: { id: str(formData, "userId") } });
  if (!title || !body) return { error: "Title and message are both required." };
  if (!user) return { error: "Choose who should receive this." };
  const note = await prisma.notification.create({ data: { title, body, userId: user.id } });
  await audit(actor.id, "create", "Notification", note.id, title);
  noticeRedirect("/admin/notifications", "Notification sent.");
}

export async function markNotificationRead(formData: FormData) {
  const actor = await requirePermission("notifications.write", "/admin/notifications");
  const id = str(formData, "id");
  await prisma.notification.update({ where: { id }, data: { read: true } }).catch(() => null);
  await audit(actor.id, "update", "Notification", id, "read");
  noticeRedirect("/admin/notifications", "Marked read.");
}

export async function deleteNotification(formData: FormData) {
  const actor = await requirePermission("notifications.write", "/admin/notifications");
  const id = str(formData, "id");
  const note = await prisma.notification.findUnique({ where: { id } });
  if (!note) errorRedirect("/admin/notifications", "Notification not found.");
  await prisma.notification.delete({ where: { id } });
  await audit(actor.id, "delete", "Notification", id, note.title);
  noticeRedirect("/admin/notifications", "Notification removed.");
}

export async function deleteAudit(formData: FormData) {
  const actor = await requirePermission("audit.write", "/admin/audit");
  const id = str(formData, "id");
  const row = await prisma.auditLog.findUnique({ where: { id } });
  if (!row) errorRedirect("/admin/audit", "Audit entry not found.");
  await prisma.auditLog.delete({ where: { id } });
  await audit(actor.id, "delete", "AuditLog", id, row.action);
  noticeRedirect("/admin/audit", "Audit entry removed.");
}

async function uniqueSlug(base: string, ignoreId?: string) {
  let slug = slugify(base);
  let n = 2;
  while (await prisma.blogPost.findFirst({ where: { slug, ...(ignoreId ? { NOT: { id: ignoreId } } : {}) } })) {
    slug = `${slugify(base).slice(0, 70)}-${n}`;
    n += 1;
  }
  return slug;
}

export async function saveBlog(_prev: FormState, formData: FormData): Promise<FormState> {
  const actor = await requirePermission("blog.write", "/admin/blog");
  const id = str(formData, "id");
  const title = clip(str(formData, "title"), 160);
  const excerpt = clip(str(formData, "excerpt"), 300);
  const content = clip(str(formData, "content"), 20000);
  const published = checked(formData, "published");
  if (title.length < 3 || excerpt.length < 10 || content.length < 20) {
    return { error: "Title, excerpt, and a real paragraph are required." };
  }
  const slug = await uniqueSlug(str(formData, "slug") || title, id || undefined);
  if (!id) {
    const post = await prisma.blogPost.create({
      data: {
        title,
        excerpt,
        content,
        slug,
        published,
        publishedAt: published ? new Date() : null,
        authorId: actor.id,
      },
    });
    await audit(actor.id, "create", "BlogPost", post.id, title);
    noticeRedirect(`/admin/blog/${post.id}`, "Post saved.");
  }
  const existing = await prisma.blogPost.findUnique({ where: { id } });
  if (!existing) return { error: "Post not found." };
  await prisma.blogPost.update({
    where: { id },
    data: {
      title,
      excerpt,
      content,
      slug,
      published,
      publishedAt: published ? (existing.publishedAt ?? new Date()) : null,
    },
  });
  await audit(actor.id, "update", "BlogPost", id, title);
  noticeRedirect(`/admin/blog/${id}`, "Post saved.");
}

export async function deleteBlog(formData: FormData) {
  const actor = await requirePermission("blog.write", "/admin/blog");
  const id = str(formData, "id");
  const post = await prisma.blogPost.findUnique({ where: { id } });
  if (!post) errorRedirect("/admin/blog", "Post not found.");
  await prisma.blogPost.delete({ where: { id } });
  await audit(actor.id, "delete", "BlogPost", id, post.title);
  noticeRedirect("/admin/blog", "Post deleted.");
}

export async function updateContact(formData: FormData) {
  const actor = await requirePermission("contacts.read", "/admin/contacts");
  const id = str(formData, "id");
  const status = str(formData, "status");
  if (!CONTACT_STATUSES.includes(status as (typeof CONTACT_STATUSES)[number])) {
    errorRedirect("/admin/contacts", "Choose a status from the list.");
  }
  const message = await prisma.contactMessage.findUnique({ where: { id } });
  if (!message) errorRedirect("/admin/contacts", "Message not found.");
  await prisma.contactMessage.update({ where: { id }, data: { status } });
  await audit(actor.id, "update", "ContactMessage", id, status);
  noticeRedirect("/admin/contacts", "Message updated.");
}

export async function deleteContact(formData: FormData) {
  const actor = await requirePermission("contacts.read", "/admin/contacts");
  const id = str(formData, "id");
  const message = await prisma.contactMessage.findUnique({ where: { id } });
  if (!message) errorRedirect("/admin/contacts", "Message not found.");
  await prisma.contactMessage.delete({ where: { id } });
  await audit(actor.id, "delete", "ContactMessage", id, message.subject);
  noticeRedirect("/admin/contacts", "Message removed.");
}

export async function saveTestimonial(_prev: FormState, formData: FormData): Promise<FormState> {
  const actor = await requirePermission("testimonials.write", "/admin/testimonials");
  const id = str(formData, "id");
  const name = clip(str(formData, "name"), 80);
  const role = clip(str(formData, "role"), 120);
  const quote = clip(str(formData, "quote"), 600);
  if (name.length < 2 || role.length < 2 || quote.length < 12) {
    return { error: "Name, role, and a real quote are required." };
  }
  const published = checked(formData, "published");
  if (!id) {
    await prisma.testimonial.create({ data: { name, role, quote, published } });
    await audit(actor.id, "create", "Testimonial", null, name);
    noticeRedirect("/admin/testimonials", "Testimonial added.");
  }
  const existing = await prisma.testimonial.findUnique({ where: { id } });
  if (!existing) return { error: "Testimonial not found." };
  await prisma.testimonial.update({ where: { id }, data: { name, role, quote, published } });
  await audit(actor.id, "update", "Testimonial", id, name);
  noticeRedirect("/admin/testimonials", "Testimonial saved.");
}

export async function deleteTestimonial(formData: FormData) {
  const actor = await requirePermission("testimonials.write", "/admin/testimonials");
  const id = str(formData, "id");
  const row = await prisma.testimonial.findUnique({ where: { id } });
  if (!row) errorRedirect("/admin/testimonials", "Testimonial not found.");
  await prisma.testimonial.delete({ where: { id } });
  await audit(actor.id, "delete", "Testimonial", id, row.name);
  noticeRedirect("/admin/testimonials", "Testimonial removed.");
}

export async function savePlan(_prev: FormState, formData: FormData): Promise<FormState> {
  const actor = await requirePermission("pricing.write", "/admin/pricing");
  const id = str(formData, "id");
  const name = clip(str(formData, "name"), 80);
  const priceLabel = clip(str(formData, "priceLabel"), 80);
  const description = clip(str(formData, "description"), 400);
  const features = clip(str(formData, "features"), 2000);
  const sortOrder = Number(str(formData, "sortOrder"));
  if (!name || !priceLabel || !description) return { error: "Name, price, and description are required." };
  if (!Number.isInteger(sortOrder)) return { error: "Sort order must be a whole number." };
  const data = {
    name,
    priceLabel,
    description,
    features,
    highlighted: checked(formData, "highlighted"),
    sortOrder,
  };
  if (!id) {
    await prisma.pricingPlan.create({ data });
    await audit(actor.id, "create", "PricingPlan", null, name);
    noticeRedirect("/admin/pricing", "Plan added.");
  }
  const existing = await prisma.pricingPlan.findUnique({ where: { id } });
  if (!existing) return { error: "Plan not found." };
  await prisma.pricingPlan.update({ where: { id }, data });
  await audit(actor.id, "update", "PricingPlan", id, name);
  noticeRedirect("/admin/pricing", "Plan saved.");
}

export async function deletePlan(formData: FormData) {
  const actor = await requirePermission("pricing.write", "/admin/pricing");
  const id = str(formData, "id");
  const plan = await prisma.pricingPlan.findUnique({ where: { id } });
  if (!plan) errorRedirect("/admin/pricing", "Plan not found.");
  await prisma.pricingPlan.delete({ where: { id } });
  await audit(actor.id, "delete", "PricingPlan", id, plan.name);
  noticeRedirect("/admin/pricing", "Plan removed.");
}

export async function saveMedia(_prev: FormState, formData: FormData): Promise<FormState> {
  const actor = await requirePermission("media.write", "/admin/media");
  const id = str(formData, "id");
  const filename = clip(str(formData, "filename"), 160);
  const mimeType = clip(str(formData, "mimeType"), 80);
  const url = clip(str(formData, "url"), 300);
  const alt = clip(str(formData, "alt"), 200);
  if (!filename || !mimeType || !url.startsWith("/")) {
    return { error: "Filename, mime type, and a site path starting with / are required. This record does not store a file binary." };
  }
  if (!id) {
    await prisma.mediaAsset.create({ data: { filename, mimeType, url, alt, userId: actor.id } });
    await audit(actor.id, "create", "MediaAsset", null, filename);
    noticeRedirect("/admin/media", "Media record added.");
  }
  const existing = await prisma.mediaAsset.findUnique({ where: { id } });
  if (!existing) return { error: "Media record not found." };
  await prisma.mediaAsset.update({ where: { id }, data: { filename, mimeType, url, alt } });
  await audit(actor.id, "update", "MediaAsset", id, filename);
  noticeRedirect("/admin/media", "Media record saved.");
}

export async function deleteMedia(formData: FormData) {
  const actor = await requirePermission("media.write", "/admin/media");
  const id = str(formData, "id");
  const asset = await prisma.mediaAsset.findUnique({ where: { id } });
  if (!asset) errorRedirect("/admin/media", "Media record not found.");
  await prisma.mediaAsset.delete({ where: { id } });
  await audit(actor.id, "delete", "MediaAsset", id, asset.filename);
  noticeRedirect("/admin/media", "Media record removed.");
}
