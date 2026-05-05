import path from "node:path";
import fs from "node:fs";

type Db = { loadExtension(file: string, entrypoint?: string): void };

const SUPPORTED = [
  ["darwin", "x64"],
  ["linux", "x64"],
  ["darwin", "arm64"],
  ["win32", "x64"],
  ["linux", "arm64"],
] as const;

function extSuffix(platform: NodeJS.Platform): string {
  if (platform === "win32") return "dll";
  if (platform === "darwin") return "dylib";
  return "so";
}

function platformPackageName(platform: NodeJS.Platform, arch: NodeJS.Architecture): string {
  const os = platform === "win32" ? "windows" : platform;
  return `sqlite-vec-${os}-${arch}`;
}

function candidatePaths(packageName: string): string[] {
  const cwd = process.cwd();
  return [
    path.join(cwd, "node_modules", packageName),
    path.join(cwd, "node_modules", ".pnpm", "node_modules", packageName),
  ];
}

function findBinary(packageName: string, suffix: string): string | null {
  for (const root of candidatePaths(packageName)) {
    const direct = path.join(root, `vec0.${suffix}`);
    if (fs.existsSync(direct)) return direct;
  }
  // Fallback: walk pnpm store for any matching package version
  const pnpmRoot = path.join(process.cwd(), "node_modules", ".pnpm");
  if (!fs.existsSync(pnpmRoot)) return null;
  let entries: string[];
  try {
    entries = fs.readdirSync(pnpmRoot);
  } catch {
    return null;
  }
  const prefix = `${packageName}@`;
  for (const entry of entries) {
    if (!entry.startsWith(prefix)) continue;
    const candidate = path.join(pnpmRoot, entry, "node_modules", packageName, `vec0.${suffix}`);
    if (fs.existsSync(candidate)) return candidate;
  }
  return null;
}

export function loadVecExtension(db: Db): void {
  const platform = process.platform;
  const arch = process.arch;
  const supported = SUPPORTED.some(([p, a]) => p === platform && a === arch);
  if (!supported) {
    throw new Error(`sqlite-vec: unsupported platform ${platform}-${arch}`);
  }
  const pkg = platformPackageName(platform, arch);
  const suffix = extSuffix(platform);
  const file = findBinary(pkg, suffix);
  if (!file) {
    throw new Error(`sqlite-vec: binary not found for ${pkg}/vec0.${suffix}`);
  }
  db.loadExtension(file);
}
