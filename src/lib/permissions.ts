export type Role = "admin" | "staff" | "player";
export type Action =
  | "news.edit" | "news.publish" | "sponsors.edit" | "games.edit" | "tournaments.edit"
  | "matches.result" | "disputes.resolve" | "rules.draft" | "rules.publish"
  | "standings.publish" | "users.manage" | "trophies.manage" | "panel.access";

const MATRIX: Record<Role, Action[]> = {
  admin: ["news.edit", "news.publish", "sponsors.edit", "games.edit", "tournaments.edit", "matches.result",
    "disputes.resolve", "rules.draft", "rules.publish", "standings.publish", "users.manage", "trophies.manage", "panel.access"],
  staff: ["news.edit", "news.publish", "tournaments.edit", "matches.result", "disputes.resolve", "rules.draft", "panel.access"],
  player: [],
};

export function can(role: Role | undefined | null, action: Action) {
  return !!role && MATRIX[role].includes(action);
}
