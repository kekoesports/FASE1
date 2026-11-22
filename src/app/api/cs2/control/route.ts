import { timingSafeEqual } from "node:crypto";
import { z } from "zod";
import {
  claimHost,
  hostEnabled,
  matchConfig,
  sampleHost,
} from "@/lib/cs2-host";
import { getDb } from "@/db";
export const dynamic = "force-dynamic";
export async function POST(req: Request) {
  const key = process.env.CS2_AGENT_TOKEN;
  if (!hostEnabled() || !key || key.length < 32)
    return new Response(null, { status: 503 });
  const supplied = Buffer.from(req.headers.get("authorization") ?? ""),
    expected = Buffer.from("Bearer " + key);
  if (
    supplied.length !== expected.length ||
    !timingSafeEqual(supplied, expected)
  )
    return new Response(null, { status: 403 });
  const body = await req.json().catch(() => null);
  if (body?.op === "claim") {
    const r = await claimHost(getDb(), process.env.CS2_SERVER_ADDRESS!);
    return Response.json(
      r
        ? { lease: r.lease, state: r.state, config: matchConfig(r) }
        : { state: "idle" },
    );
  }
  const s = z
    .object({
      op: z.literal("snapshot"),
      lease: z.uuid(),
      ids: z.array(z.string().regex(/^\d{17}$/)).max(64),
      observed: z.iso.datetime(),
      map: z.string().max(48),
    })
    .safeParse(body);
  if (!s.success) return new Response(null, { status: 400 });
  return Response.json({
    state: await sampleHost(
      getDb(),
      s.data.lease,
      s.data.ids,
      new Date(s.data.observed),
      new Date(),
      s.data.map,
    ),
  });
}
