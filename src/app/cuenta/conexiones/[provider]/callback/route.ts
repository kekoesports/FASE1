import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { currentUser } from "@/lib/auth";
import { getDb } from "@/db";
import { gameLinks } from "@/db/schema";
import {
  callbackOrigin,
  isProvider,
  verifiedIdentity,
} from "@/lib/game-accounts";
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ provider: string }> },
) {
  const { provider } = await params;
  if (!isProvider(provider)) return new Response(null, { status: 404 });
  const origin = callbackOrigin(req.headers.get("host") ?? ""),
    path = "/cuenta/conexiones/" + provider + "/callback",
    target = new URL("/cuenta/conexiones", origin),
    name = "fase1_link_" + provider,
    c = await cookies(),
    u = await currentUser(),
    state = req.nextUrl.searchParams.get("state");
  try {
    if (
      !u?.player ||
      !state ||
      !/^[a-f0-9]{64}$/.test(state) ||
      c.get(name)?.value !== u.player.id + "." + state
    )
      throw Error();
    const account = await verifiedIdentity(
      provider,
      origin,
      req.nextUrl.searchParams,
      state,
    );
    const rows = await getDb()
      .insert(gameLinks)
      .values({ ...account, provider, playerId: u.player.id, publicLabel: !u.player.isMinor })
      .onConflictDoNothing()
      .returning({ id: gameLinks.id });
    if (!rows.length) throw Error();
    target.searchParams.set("ok", "Cuenta vinculada y verificada.");
  } catch {
    target.searchParams.set(
      "error",
      "No se pudo verificar el enlace. Comprueba si la cuenta ya está vinculada y vuelve a iniciar el proceso.",
    );
  }
  const res = NextResponse.redirect(target);
  res.cookies.set(name, "", { path, maxAge: 0 });
  res.headers.set("Referrer-Policy", "no-referrer");
  return res;
}
