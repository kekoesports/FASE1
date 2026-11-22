import { Shell } from "./shell";
import { Container, SectionTitle } from "./ui";
export function TextPage({ title, sections, intro, children }: { title: string; intro?: string; children?: import("react").ReactNode; sections: [string, string][] }) {
  return (
    <Shell>
      <Container className="flex max-w-[860px] flex-col gap-6 py-14">
        <SectionTitle as="h1">{title}</SectionTitle>
        {intro && <p className="m-0 text-xl text-muted">{intro}</p>}
        {children}
        {sections.map(([h, b]) => (
          <section key={h} className="flex flex-col gap-2"><h2 className="m-0 text-2xl font-extrabold">{h}</h2><p className="m-0 max-w-[68ch] text-lg leading-relaxed">{b}</p></section>
        ))}
      </Container>
    </Shell>
  );
}
