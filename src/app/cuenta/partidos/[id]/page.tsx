import { notFound, redirect } from "next/navigation";

export default async function LegacyRoom({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ ok?: string; error?: string }>;
}) {
  const { id } = await params;
  if (!/^\d{1,9}$/.test(id)) notFound();
  const { ok, error } = await searchParams;
  const query = new URLSearchParams();
  if (ok) query.set("ok", ok);
  if (error) query.set("error", error);
  redirect("/partidos/" + id + (query.size ? "?" + query : ""));
}
