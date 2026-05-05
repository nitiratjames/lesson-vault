import fs from "node:fs/promises";
import path from "node:path";
import matter from "gray-matter";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { notes } from "@/lib/db/schema";
import { VAULT_DIR } from "./paths";

export type FrontmatterMutation = (current: Record<string, unknown>) => Record<string, unknown>;

export async function updateNoteFrontmatter(slug: string, mutate: FrontmatterMutation): Promise<void> {
  const row = await db.select().from(notes).where(eq(notes.slug, slug)).get();
  if (!row) throw new Error(`Note not found: ${slug}`);

  const absPath = path.join(VAULT_DIR, row.path);
  const raw = await fs.readFile(absPath, "utf8");
  const parsed = matter(raw);

  const before = parsed.data ?? {};
  const after = mutate({ ...before });

  const out = matter.stringify(parsed.content, after);
  await fs.writeFile(absPath, out, "utf8");
}
