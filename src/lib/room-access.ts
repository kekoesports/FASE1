import { currentUser } from "./auth";
import { can } from "./permissions";
export async function roomAccess() {
  const u = await currentUser();
  if (!u) return null;
  const actor = can(u.role, "matches.result")
    ? { staffId: u.id }
    : u.player?.id;
  return actor
    ? { actor, userId: u.id, staff: typeof actor !== "number" }
    : null;
}
