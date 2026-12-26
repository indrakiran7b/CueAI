"use client";

import Link from "next/link";
import { Inter } from "next/font/google";
import { useMemo, useSyncExternalStore } from "react";
import { ArrowRight, Download, Monitor, Apple } from "lucide-react";
import { Logo } from "@/components/ui/logo";
import { cn } from "@/lib/utils";
import {
  formatDownloadSize,
  type DesktopDownloadAsset,
  type DesktopDownloadCatalog,
} from "@/lib/desktop-download-types";
import "../landing.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-landing-sans",
  display: "swap",
});

const display = Inter({
  subsets: ["latin"],
  variable: "--font-landing-display",
  display: "swap",
  weight: ["500", "600", "700"],
});

type DetectedOs = "windows" | "macos" | "other";

function detectOs(): DetectedOs {
  if (typeof navigator === "undefined") return "other";
  const ua = `${navigator.userAgent} ${navigator.platform}`.toLowerCase();
  if (ua.includes("win")) return "windows";
  if (ua.includes("mac")) return "macos";
  return "other";
}

function subscribeOs() {
  return () => {};
}

function getServerOs(): DetectedOs {
  return "other";
}

function DownloadCard({
  title,
  icon: Icon,
  assets,
  empty,
  recommended,
}: {
  title: string;
  icon: typeof Monitor;
  assets: DesktopDownloadAsset[];
  empty: string;
  recommended: boolean;
}) {
  return (
    <section
      className={cn(
        "lp-card flex flex-col p-6 sm:p-7",
        recommended && "ring-1 ring-white/25",
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl border border-[var(--lp-hairline)] bg-[var(--lp-surface-2)]">
            <Icon className="h-5 w-5 text-white" />
          </span>
          <div>
            <h2 className="text-xl font-semibold text-white">{title}</h2>
            <p className="text-sm text-[var(--lp-ink-muted)]">CueAI Desktop companion</p>
          </div>
        </div>
        {recommended ? (
          <span className="rounded-full bg-white px-2.5 py-1 text-[10px] font-semibold text-black">
            This device
          </span>
        ) : null}
      </div>

      {assets.length ? (
        <ul className="mt-6 space-y-3">
          {assets.map((asset, index) => {
            const size = formatDownloadSize(asset.sizeBytes);
            return (
              <li key={asset.id}>
                <a
                  href={asset.href}
                  className={cn(
                    "flex items-center justify-between gap-3 rounded-2xl border px-4 py-3 transition",
                    index === 0
                      ? "border-transparent bg-white text-black hover:bg-[#f0f0f0]"
                      : "border-[var(--lp-hairline)] text-white hover:border-[#3a3a3a] hover:bg-white/5",
                  )}
                >
                  <span>
                    <span className="block text-sm font-medium">{asset.label}</span>
                    <span
                      className={cn(
                        "mt-0.5 block text-xs",
                        index === 0 ? "text-black/60" : "text-[var(--lp-ink-muted)]",
                      )}
                    >
                      {asset.detail}
                      {asset.version ? ` · v${asset.version}` : ""}
                      {size ? ` · ${size}` : ""}
                    </span>
                  </span>
                  <Download className="h-4 w-4 shrink-0" />
                </a>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="mt-6 text-sm leading-relaxed text-[var(--lp-ink-muted)]">{empty}</p>
      )}
    </section>
  );
}

export function DownloadView({ catalog }: { catalog: DesktopDownloadCatalog }) {
  const os = useSyncExternalStore(subscribeOs, detectOs, getServerOs);

  const windowsFirst = os !== "macos";
  const cards = useMemo(() => {
    const windows = (
      <DownloadCard
        key="windows"
        title="Windows"
        icon={Monitor}
        assets={catalog.windows}
        recommended={os === "windows"}
        empty="The Windows installer is being published. Check GitHub Releases, or use CueAI in the browser while the desktop build finishes."
      />
    );
    const macos = (
      <DownloadCard
        key="macos"
        title="macOS"
        icon={Apple}
        assets={catalog.macos}
        recommended={os === "macos"}
        empty="macOS installers are listed on GitHub Releases."
      />
    );
    return windowsFirst ? [windows, macos] : [macos, windows];
  }, [catalog.macos, catalog.windows, os, windowsFirst]);

  return (
    <div
      data-landing
      className={cn(inter.variable, display.variable, "min-h-screen overflow-x-hidden")}
    >
      <header className="lp-nav">
        <div className="mx-auto flex h-[60px] max-w-[1200px] items-center justify-between px-5">
          <Logo />
          <nav className="flex items-center gap-2">
            <Link
              href="/login"
              className="hidden px-3 py-2 text-[13px] text-[var(--lp-ink-muted)] transition hover:text-white sm:inline"
            >
              Log in
            </Link>
            <Link href="/signup" className="lp-btn-primary !px-3.5 !py-2 text-[13px]">
              Sign up
            </Link>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-[920px] px-5 pb-20 pt-16 sm:pt-24">
        <p className="lp-chip w-fit">
          <span className="h-1.5 w-1.5 rounded-full bg-[var(--lp-accent)]" />
          Desktop app
        </p>
        <h1 className="lp-display mt-6 text-[clamp(2.4rem,7vw,4.6rem)] text-white">
          Download CueAI for your computer
        </h1>
        <p className="mt-5 max-w-2xl text-base leading-relaxed text-[var(--lp-ink-muted)] sm:text-lg">
          Install the CueAI desktop companion for live meeting overlay, privacy mode, and
          screen context. Windows and macOS builds are available below.
        </p>

        <div className="mt-10 grid gap-4 md:grid-cols-2">{cards}</div>

        <div className="lp-card mt-6 p-6">
          <h2 className="text-lg font-medium text-white">After you install</h2>
          <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm leading-relaxed text-[var(--lp-ink-muted)]">
            <li>Open CueAI Desktop and sign in with the same account you use on the web.</li>
            <li>Allow microphone access so live sessions can transcribe the room.</li>
            <li>Use Ctrl+Shift+Space to toggle the floating companion.</li>
          </ol>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/login?next=/dashboard" className="lp-btn-primary">
              Open CueAI on the web
              <ArrowRight className="h-4 w-4" />
            </Link>
            <a href={catalog.githubReleasesUrl} className="lp-btn-ghost">
              All GitHub releases
            </a>
          </div>
        </div>
      </main>
    </div>
  );
}
