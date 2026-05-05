import { db } from "@/lib/db/client";
import { notes } from "@/lib/db/schema";
import { indexNoteVectors, vectorIndexStats } from "@/lib/search/vector";
import { embeddingsAvailable } from "@/lib/ai/embed";

async function main() {
  if (!embeddingsAvailable()) {
    console.error("OPENAI_API_KEY missing. Set it in .env.local first.");
    process.exit(1);
  }

  const before = vectorIndexStats();
  console.log(`[embed] before: ${before.notes} notes / ${before.chunks} chunks`);

  const all = await db.select().from(notes).all();
  let totalCost = 0;
  let totalTokens = 0;

  for (const n of all) {
    const r = await indexNoteVectors({ slug: n.slug, title: n.title, body: n.body });
    totalCost += r.costMicroUsd;
    totalTokens += r.inputTokens;
    console.log(`  ${n.slug}: ${r.chunks} chunks, ${r.inputTokens} tok`);
  }

  const after = vectorIndexStats();
  console.log(
    `[embed] after: ${after.notes} notes / ${after.chunks} chunks · ${totalTokens} tokens · $${(totalCost / 1_000_000).toFixed(5)}`,
  );
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
