import { LegalPage } from "@/components/legal-page";
import { pageMeta } from "@/lib/seo";
export const metadata = pageMeta(
  "Política de privacidad",
  "Política de privacidad de FASE1, circuito de competición amateur y semiprofesional.",
  "/privacidad",
);
export default function Page() {
  return <LegalPage kind="privacidad" />;
}
