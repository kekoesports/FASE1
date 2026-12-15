export function runtimeDatabase(env: NodeJS.ProcessEnv, worker = false) {
  const url = env.DATABASE_URL;
  const demo = env.FASE1_DEMO === "1";
  if (!worker && demo && ["pglite:./.data/creator-cup", "pglite:./.data/fase1-demo", "pglite:./.data/rivales"].includes(url ?? "")) return url!;
  if (demo || env.FASE1_CREATOR_DEMO === "1" || env.FASE1_AKROS_PILOT === "1")
    throw Error("El modo de ensayo requiere una base local de demostración.");
  if (!url || !/^postgres(ql)?:\/\//.test(url) || !new URL(url).hostname)
    throw Error("Configura DATABASE_URL con PostgreSQL antes de arrancar FASE1.");
  return url;
}
