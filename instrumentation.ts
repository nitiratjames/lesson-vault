export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { reindexAll } = await import("@/lib/vault/reader");
  const { startWatcher } = await import("@/lib/vault/watcher");
  const { rebuildFts } = await import("@/lib/search/fts");

  const result = await reindexAll();
  console.log(`[boot] reindexed ${result.count} notes in ${result.ms}ms`);

  const ftsCount = rebuildFts();
  console.log(`[boot] rebuilt fts index (${ftsCount} rows)`);

  if (process.env.NODE_ENV !== "production") {
    startWatcher();
  }
}
