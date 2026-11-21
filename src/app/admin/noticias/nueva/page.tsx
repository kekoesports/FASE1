import { NewsForm } from "@/components/news-form";
import { Flash } from "@/components/flash";
import { currentUser } from "@/lib/auth";
import { can } from "@/lib/permissions";

export default async function Nueva({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const u = await currentUser();
  return (<><h1 className="m-0 text-4xl font-extrabold uppercase">Nueva noticia</h1><Flash error={(await searchParams).error} /><NewsForm canPublish={can(u?.role, "news.publish")} /></>);
}
