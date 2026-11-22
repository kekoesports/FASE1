import {admitted} from "./membership";
import {getDb} from "@/db";
import { redirect } from "next/navigation";
import { currentUser } from "./auth";
import { can, type Action } from "./permissions";

export async function requireUser(next = "/cuenta") {
  const u = await currentUser();
  if (!u) redirect(`/entrar?next=${encodeURIComponent(next)}`);
  return u;
}
export async function requireMember(next:string) {
  const u = await requireUser(next);
  if (!await admitted(getDb(),u.id)) back("/cuenta","error","Tu acceso de miembro requiere un club admitido o un canal verificado.");
  return u;
}
export async function requirePermission(action: Action) {
  const u = await requireUser("/admin");
  if (!can(u.role, action)) throw new Error(`Permiso denegado: ${action}`);
  return u;
}
export function back(path: string, kind: "ok" | "error", msg: string): never {
  const sep = path.includes("?") ? "&" : "?";
  redirect(`${path}${sep}${kind}=${encodeURIComponent(msg)}`);
}
