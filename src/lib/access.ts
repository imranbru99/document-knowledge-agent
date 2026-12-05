import { hasPermission, type Actor } from "./actor";

export function canEditDocument(actor: Actor, ownerId: string) {
  if (!hasPermission(actor, "documents.write")) return false;
  if (ownerId === actor.id) return true;
  return hasPermission(actor, "admin.access");
}

export function canDeleteDocument(actor: Actor, ownerId: string) {
  if (ownerId === actor.id && hasPermission(actor, "documents.write")) return true;
  return hasPermission(actor, "documents.delete");
}

export function canEditCollection(actor: Actor, ownerId: string) {
  if (!hasPermission(actor, "collections.write")) return false;
  if (ownerId === actor.id) return true;
  return hasPermission(actor, "admin.access");
}
