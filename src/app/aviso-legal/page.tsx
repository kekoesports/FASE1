import { LegalPage } from "@/components/legal-page";
import { pageMeta } from "@/lib/seo";
export const metadata = pageMeta(
  "Aviso legal",
  "Aviso legal de FASE1, circuito de competición amateur y semiprofesional.",
  "/aviso-legal",
);
export default function Page() {
  return <LegalPage kind="aviso-legal" />;
}
