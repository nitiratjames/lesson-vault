import crypto from "node:crypto";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { aiCache } from "@/lib/db/schema";

export function hashInput(parts: (string | number | boolean | null | undefined)[]): string {
  const s = parts
    .map((p) => (p === undefined || p === null ? "" : String(p)))
    .join("\x1f");
  return crypto.createHash("sha256").update(s).digest("hex");
}

export async function getCached(inputHash: string): Promise<string | null> {
  const row = await db.select().from(aiCache).where(eq(aiCache.inputHash, inputHash)).get();
  if (!row) return null;
  await db
    .update(aiCache)
    .set({ lastHitAt: new Date(), hitCount: row.hitCount + 1 })
    .where(eq(aiCache.inputHash, inputHash))
    .run();
  return row.output;
}

export async function setCached(inputHash: string, type: string, output: string): Promise<void> {
  const now = new Date();
  await db
    .insert(aiCache)
    .values({
      inputHash,
      type,
      output,
      createdAt: now,
      lastHitAt: now,
      hitCount: 0,
    })
    .onConflictDoUpdate({
      target: aiCache.inputHash,
      set: { output, lastHitAt: now },
    })
    .run();
}
