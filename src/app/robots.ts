import type { MetadataRoute } from "next";
import { publicOrigin } from "@/lib/seo";
export const dynamic = "force-dynamic";
export default function robots(): MetadataRoute.Robots {
  const origin = publicOrigin();
  return origin
    ? {
        rules: {
          userAgent: "*",
          allow: "/",
          disallow: [
            "/admin","/recompensas","/kekocoins",
            "/cuenta",
            "/equipo",
            "/api/",
            "/demo",
            "/acceso","/entrar","/alta","/creadores/invitacion/","/emision-demo",
          ],
        },
        sitemap: origin + "/sitemap.xml",
      }
    : { rules: { userAgent: "*", disallow: "/" } };
}
