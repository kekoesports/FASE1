import Link from "next/link";
export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-screen max-w-[640px] flex-col justify-center gap-4 px-6">
      <h1 className="m-0 text-5xl font-extrabold uppercase">No encontrado<span className="text-brand">.</span></h1>
      <p className="m-0 text-muted">Esta página no existe o el juego está oculto.</p>
      <Link href="/" className="link">Volver al inicio</Link>
    </main>
  );
}
