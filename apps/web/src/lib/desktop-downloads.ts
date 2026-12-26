import { existsSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import type {
  DesktopDownloadAsset,
  DesktopDownloadCatalog,
} from "@/lib/desktop-download-types";

export type { DesktopDownloadAsset, DesktopDownloadCatalog };
export { formatDownloadSize } from "@/lib/desktop-download-types";

export const CUEAI_GITHUB_REPO = "indrakiran7b/CueAI";
export const CUEAI_GITHUB_RELEASES_URL = `https://github.com/${CUEAI_GITHUB_REPO}/releases`;

const MAC_FALLBACK_TAG = "cueai-macos-1.0.8-11";
const MAC_FALLBACK_VERSION = "1.0.8";

type GithubAsset = {
  name: string;
  size: number;
  browser_download_url: string;
};

type GithubRelease = {
  tag_name: string;
  name: string | null;
  draft: boolean;
  prerelease: boolean;
  published_at: string | null;
  assets: GithubAsset[];
};

const LOCAL_DOWNLOAD_DIR = path.join(process.cwd(), "public", "downloads");

function formatMacFallback(filename: string, label: string, detail: string): DesktopDownloadAsset {
  return {
    id: `macos-${filename}`,
    platform: "macos",
    label,
    detail,
    filename,
    href: `https://github.com/${CUEAI_GITHUB_REPO}/releases/download/${MAC_FALLBACK_TAG}/${filename}`,
    version: MAC_FALLBACK_VERSION,
    source: "github",
  };
}

function localAsset(
  filename: string,
  platform: DesktopDownloadAsset["platform"],
  label: string,
  detail: string,
): DesktopDownloadAsset | null {
  const filePath = path.join(LOCAL_DOWNLOAD_DIR, filename);
  if (!existsSync(filePath)) return null;
  const stat = statSync(filePath);
  // Ignore incomplete NSIS stubs from failed packaging runs.
  if (!stat.isFile() || stat.size < 1_000_000) return null;
  return {
    id: `${platform}-${filename}`,
    platform,
    label,
    detail,
    filename,
    href: `/downloads/${filename}`,
    sizeBytes: stat.size,
    source: "local",
  };
}

function classifyLocalFile(filename: string): DesktopDownloadAsset | null {
  const lower = filename.toLowerCase();
  if (lower.endsWith(".exe") && (lower.includes("setup") || lower.includes("installer"))) {
    return localAsset(filename, "windows", "Windows installer", "Recommended NSIS setup for Windows 10/11 x64");
  }
  if (lower.endsWith(".exe") && lower.includes("portable")) {
    return localAsset(filename, "windows", "Windows portable", "No installer — run CueAI directly");
  }
  if (lower.endsWith(".exe")) {
    return localAsset(filename, "windows", "Windows desktop app", "CueAI for Windows x64");
  }
  if (lower.endsWith(".dmg") && lower.includes("arm64")) {
    return localAsset(filename, "macos", "macOS Apple Silicon", "DMG for M1/M2/M3/M4 Macs");
  }
  if (lower.endsWith(".dmg") && (lower.includes("x64") || lower.includes("intel"))) {
    return localAsset(filename, "macos", "macOS Intel", "DMG for Intel Macs");
  }
  if (lower.endsWith(".dmg")) {
    return localAsset(filename, "macos", "macOS desktop app", "CueAI DMG installer");
  }
  return null;
}

function localCatalog(): Pick<DesktopDownloadCatalog, "windows" | "macos"> {
  const windows: DesktopDownloadAsset[] = [];
  const macos: DesktopDownloadAsset[] = [];
  if (!existsSync(LOCAL_DOWNLOAD_DIR)) return { windows, macos };

  for (const filename of readdirSync(LOCAL_DOWNLOAD_DIR)) {
    const asset = classifyLocalFile(filename);
    if (!asset) continue;
    if (asset.platform === "windows") windows.push(asset);
    else macos.push(asset);
  }
  return { windows, macos };
}

function versionFromRelease(release: GithubRelease): string | undefined {
  const fromName = release.name?.match(/(\d+\.\d+\.\d+)/)?.[1];
  if (fromName) return fromName;
  return release.tag_name.match(/(\d+\.\d+\.\d+)/)?.[1];
}

function githubAsset(
  release: GithubRelease,
  asset: GithubAsset,
  platform: DesktopDownloadAsset["platform"],
  label: string,
  detail: string,
): DesktopDownloadAsset {
  return {
    id: `${platform}-${asset.name}-${release.tag_name}`,
    platform,
    label,
    detail,
    filename: asset.name,
    href: asset.browser_download_url,
    sizeBytes: asset.size,
    version: versionFromRelease(release),
    source: "github",
  };
}

function classifyGithubAsset(release: GithubRelease, asset: GithubAsset): DesktopDownloadAsset | null {
  const lower = asset.name.toLowerCase();
  if (lower.endsWith(".exe") && (lower.includes("setup") || lower.includes("installer"))) {
    return githubAsset(release, asset, "windows", "Windows installer", "Recommended NSIS setup for Windows 10/11 x64");
  }
  if (lower.endsWith(".exe") && lower.includes("portable")) {
    return githubAsset(release, asset, "windows", "Windows portable", "No installer — run CueAI directly");
  }
  if (lower.endsWith(".exe")) {
    return githubAsset(release, asset, "windows", "Windows desktop app", "CueAI for Windows x64");
  }
  if ((lower.endsWith(".dmg") || lower.endsWith(".zip")) && lower.includes("arm64") && lower.endsWith(".dmg")) {
    return githubAsset(release, asset, "macos", "macOS Apple Silicon", "DMG for M1/M2/M3/M4 Macs");
  }
  if (lower.endsWith(".dmg") && (lower.includes("x64") || lower.includes("intel"))) {
    return githubAsset(release, asset, "macos", "macOS Intel", "DMG for Intel Macs");
  }
  return null;
}

async function fetchGithubReleases(): Promise<GithubRelease[]> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);
  try {
    const res = await fetch(`https://api.github.com/repos/${CUEAI_GITHUB_REPO}/releases?per_page=30`, {
      headers: {
        Accept: "application/vnd.github+json",
        "User-Agent": "CueAI-download-page",
      },
      signal: controller.signal,
      next: { revalidate: 300 },
    });
    if (!res.ok) return [];
    const data = (await res.json()) as GithubRelease[];
    return Array.isArray(data) ? data.filter((release) => !release.draft) : [];
  } catch {
    return [];
  } finally {
    clearTimeout(timeout);
  }
}

function newestAssets(
  releases: GithubRelease[],
  platform: DesktopDownloadAsset["platform"],
): DesktopDownloadAsset[] {
  const ranked = [...releases].sort((a, b) => {
    const aTime = Date.parse(a.published_at || "") || 0;
    const bTime = Date.parse(b.published_at || "") || 0;
    return bTime - aTime;
  });

  for (const release of ranked) {
    const assets = release.assets
      .map((asset) => classifyGithubAsset(release, asset))
      .filter((asset): asset is DesktopDownloadAsset => Boolean(asset && asset.platform === platform));
    if (assets.length) {
      const order = platform === "windows"
        ? ["Windows installer", "Windows portable", "Windows desktop app"]
        : ["macOS Apple Silicon", "macOS Intel"];
      return assets.sort((a, b) => order.indexOf(a.label) - order.indexOf(b.label));
    }
  }
  return [];
}

function mergePreferred(local: DesktopDownloadAsset[], remote: DesktopDownloadAsset[]): DesktopDownloadAsset[] {
  return local.length ? local : remote;
}

export async function getDesktopDownloadCatalog(): Promise<DesktopDownloadCatalog> {
  const local = localCatalog();
  const releases = await fetchGithubReleases();
  const githubWindows = newestAssets(releases, "windows");
  const githubMac = newestAssets(releases, "macos");

  const macos = mergePreferred(
    local.macos,
    githubMac.length
      ? githubMac
      : [
          formatMacFallback("CueAI-macOS-arm64.dmg", "macOS Apple Silicon", "DMG for M1/M2/M3/M4 Macs"),
          formatMacFallback("CueAI-macOS-x64.dmg", "macOS Intel", "DMG for Intel Macs"),
        ],
  );

  return {
    windows: mergePreferred(local.windows, githubWindows),
    macos,
    githubReleasesUrl: CUEAI_GITHUB_RELEASES_URL,
    updatedAt: new Date().toISOString(),
  };
}
