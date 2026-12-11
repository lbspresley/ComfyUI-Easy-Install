import { ensureDataRoot, getConfig } from "@/lib/config";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  let dataRootWritable = false;
  try {
    ensureDataRoot(getConfig());
    dataRootWritable = true;
  } catch {
    dataRootWritable = false;
  }

  const cfg = getConfig();
  return Response.json(
    {
      ok: dataRootWritable,
      dataRootWritable,
      publicBaseUrl: cfg.publicBaseUrl,
    },
    {
      status: dataRootWritable ? 200 : 503,
      headers: { "Content-Type": "application/json; charset=utf-8" },
    },
  );
}
