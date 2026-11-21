export function Flash({ ok, error }: { ok?: string; error?: string }) {
  if (!ok && !error) return null;
  return (
    <p role={error ? "alert" : "status"} className={`m-0 rounded-lg border px-4 py-3 text-[15px] ${error ? "border-warn text-warn" : "border-brand text-brand"}`}>
      {error ?? ok}
    </p>
  );
}
