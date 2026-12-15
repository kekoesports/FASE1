import { runtimeDatabase } from "./lib/runtime-db";
export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs" && process.env.NEXT_PHASE !== "phase-production-build")
    runtimeDatabase(process.env);
  if (
    process.env.NEXT_RUNTIME !== "nodejs" ||
    process.env.FASE1_CREATOR_DEMO !== "1"
  )
    return;
  const { isCreatorDemo } = await import("./lib/creator-demo");
  if (!isCreatorDemo()) return;
  const { getDb } = await import("./db");
  const { startDueMatches } = await import("./lib/jobs");
  const runtime = globalThis as typeof globalThis & {
    demoMatchTimer?: NodeJS.Timeout;
  };
  if (runtime.demoMatchTimer) return;
  let running = false;
  runtime.demoMatchTimer = setInterval(async () => {
    if (running) return;
    running = true;
    try {
      await startDueMatches(getDb());
    } catch {
      console.error("No se pudo revisar el inicio de partidos de la demo.");
    } finally {
      running = false;
    }
  }, 60000);
  runtime.demoMatchTimer.unref();
}
