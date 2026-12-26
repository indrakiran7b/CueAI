#!/usr/bin/env node
/**
 * Build CueAI Windows installers (NSIS setup + portable) into apps/desktop/release.
 * Safe to run on Windows CI or a Linux host with Wine for NSIS.
 */
const { spawnSync } = require("node:child_process");
const fs = require("node:fs");
const path = require("node:path");

const repoRoot = path.resolve(__dirname, "..");
const desktopDir = path.join(repoRoot, "apps", "desktop");
const releaseDir = path.join(desktopDir, "release");
const publicDownloads = path.join(repoRoot, "apps", "web", "public", "downloads");

function run(command, args, cwd) {
  const result = spawnSync(command, args, {
    cwd,
    stdio: "inherit",
    shell: process.platform === "win32",
    env: process.env,
  });
  if (result.status !== 0) {
    throw new Error(`${command} ${args.join(" ")} failed with code ${result.status}`);
  }
}

function copyInstallers() {
  fs.mkdirSync(publicDownloads, { recursive: true });
  if (!fs.existsSync(releaseDir)) return [];
  const copied = [];
  for (const filename of fs.readdirSync(releaseDir)) {
    if (!filename.toLowerCase().endsWith(".exe")) continue;
    const src = path.join(releaseDir, filename);
    if (fs.statSync(src).size < 1_000_000) continue;
    fs.copyFileSync(src, path.join(publicDownloads, filename));
    copied.push(filename);
  }
  return copied;
}

run("npm", ["run", "build"], desktopDir);

const builderBin = path.join(
  repoRoot,
  "node_modules",
  ".bin",
  process.platform === "win32" ? "electron-builder.cmd" : "electron-builder",
);

run(
  builderBin,
  [
    "--win",
    "portable",
    "--x64",
    "--config",
    "electron-builder.portable.yml",
    "-c.directories.output=release",
  ],
  desktopDir,
);

try {
  run(
    builderBin,
    [
      "--win",
      "nsis",
      "--x64",
      "--config",
      "electron-builder.setup.yml",
      "-c.directories.output=release",
    ],
    desktopDir,
  );
} catch (error) {
  console.warn(String(error));
  console.warn("NSIS setup build failed; portable installer is still available.");
}

const copied = copyInstallers();
console.log(`Windows installers ready in ${releaseDir}`);
if (copied.length) {
  console.log(`Copied to web downloads: ${copied.join(", ")}`);
}
