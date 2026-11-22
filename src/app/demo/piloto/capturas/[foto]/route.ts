import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { isCreatorDemo } from "@/lib/creator-demo";

export async function GET(
  _: Request,
  context: { params: Promise<{ foto: string }> },
) {
  const { foto } = await context.params;
  const allowed =
    /^(?:(?:oxygen|korvax|melilla|atlas)-(?:aviso|antes|despues)|admin-resuelto|alineaciones)\.png$/;
  if (!isCreatorDemo() || !allowed.test(foto))
    return new Response(null, { status: 404 });
  try {
    const png = await readFile(
      join(process.cwd(), ".data", "piloto-cuatro", foto),
    );
    return new Response(new Uint8Array(png), {
      headers: {
        "Content-Type": "image/png",
        "Cache-Control": "private, no-store",
      },
    });
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT")
      return new Response(null, { status: 404 });
    throw error;
  }
}
