import path from "node:path";

export const VAULT_DIR = process.env.VAULT_DIR
  ? path.resolve(process.env.VAULT_DIR)
  : path.join(process.cwd(), "vault");

export function pathToSlug(absPath: string): string {
  const rel = path.relative(VAULT_DIR, absPath);
  return rel.replace(/\\/g, "/").replace(/\.md$/i, "");
}

export function slugToPath(slug: string): string {
  return path.join(VAULT_DIR, `${slug}.md`);
}

export function isMarkdown(filePath: string): boolean {
  return /\.md$/i.test(filePath) && !path.basename(filePath).startsWith(".");
}
