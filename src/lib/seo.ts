import type { Metadata } from "next";
export function publicOrigin() {
  try {
    const u = new URL(process.env.SITE_ORIGIN ?? "");
    return u.protocol === "https:" &&
      process.env.FASE1_CREATOR_DEMO !== "1" &&
      process.env.FASE1_DEMO !== "1"
      ? u.origin
      : null;
  } catch {
    return null;
  }
}
export function pageMeta(
  title: string,
  description: string,
  path: string,
): Metadata {
  const origin = publicOrigin();
  return {
    title,
    description,
    ...(origin
      ? {
          alternates: { canonical: origin + path },
          openGraph: {
            title,
            description,
            locale: "es_ES",
            url: origin + path,
            images: [origin + "/arena.webp"],
          },
          twitter: { card: "summary_large_image" },
        }
      : { robots: { index: false, follow: false } }),
  };
}
