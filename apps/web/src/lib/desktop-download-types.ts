export type DesktopDownloadAsset = {
  id: string;
  platform: "windows" | "macos";
  label: string;
  detail: string;
  filename: string;
  href: string;
  sizeBytes?: number;
  version?: string;
  source: "local" | "github";
};

export type DesktopDownloadCatalog = {
  windows: DesktopDownloadAsset[];
  macos: DesktopDownloadAsset[];
  githubReleasesUrl: string;
  updatedAt: string;
};

export function formatDownloadSize(bytes?: number): string | null {
  if (!bytes || bytes <= 0) return null;
  const mb = bytes / (1024 * 1024);
  if (mb >= 100) return `${Math.round(mb)} MB`;
  return `${mb.toFixed(1)} MB`;
}
