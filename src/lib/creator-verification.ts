import { createHash } from "node:crypto";
/** Identifies the application the reviewer must find on the claimed channel. */
export function channelProof(userId: number, channel: string) {
  return (
    "FASE1-" +
    createHash("sha256")
      .update(userId + "|" + channel)
      .digest("hex")
      .slice(0, 12)
      .toUpperCase()
  );
}
