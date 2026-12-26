import type { Metadata } from "next";
import { getDesktopDownloadCatalog } from "@/lib/desktop-downloads";
import { DownloadView } from "./download-view";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Download CueAI Desktop",
  description:
    "Download the CueAI desktop app for Windows and macOS. Live meeting overlay, privacy mode, and screen context.",
};

export default async function DownloadPage() {
  const catalog = await getDesktopDownloadCatalog();
  return <DownloadView catalog={catalog} />;
}
