import { NextResponse } from "next/server";
import { getDesktopDownloadCatalog } from "@/lib/desktop-downloads";

export const dynamic = "force-dynamic";

export async function GET() {
  const catalog = await getDesktopDownloadCatalog();
  return NextResponse.json(catalog, {
    headers: {
      "Cache-Control": "public, max-age=60, stale-while-revalidate=300",
    },
  });
}
