export function disposableDatabase(url: string) {
  if (url === "pglite:./.data/fase1-demo" || url === "pglite:./.data/rivales")
    return true;
  try {
    const u = new URL(url);
    return (
      ["localhost", "127.0.0.1", "[::1]"].includes(u.hostname) &&
      /^\/(fase1|rivales)_(test|demo|e2e)$/.test(u.pathname)
    );
  } catch {
    return false;
  }
}
