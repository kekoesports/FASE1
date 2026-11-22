import { LegalPage } from "@/components/legal-page";
import { pageMeta } from "@/lib/seo";
export const metadata = pageMeta(
  "Cookies y almacenamiento",
  "Cookies y almacenamiento de FASE1, circuito de competición amateur y semiprofesional.",
  "/cookies",
);
export default function Page() {
  return <LegalPage kind="cookies" />;
}
