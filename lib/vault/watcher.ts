import chokidar, { FSWatcher } from "chokidar";
import path from "node:path";
import { VAULT_DIR, isMarkdown } from "./paths";
import { reindexOne, deleteNoteByPath } from "./reader";

type PendingEvent = "upsert" | "delete";
const pending = new Map<string, PendingEvent>();
let timer: NodeJS.Timeout | null = null;
let watcher: FSWatcher | null = null;

const DEBOUNCE_MS = 500;

function flush() {
  const batch = Array.from(pending.entries());
  pending.clear();
  timer = null;

  Promise.all(
    batch.map(async ([file, event]) => {
      try {
        if (event === "delete") {
          await deleteNoteByPath(file);
          console.log(`[watcher] removed ${path.relative(VAULT_DIR, file)}`);
        } else {
          await reindexOne(file);
          console.log(`[watcher] indexed ${path.relative(VAULT_DIR, file)}`);
        }
      } catch (err) {
        console.error(`[watcher] failed for ${file}:`, err);
      }
    }),
  );
}

function schedule(file: string, event: PendingEvent) {
  if (!isMarkdown(file)) return;
  pending.set(file, event);
  if (timer) clearTimeout(timer);
  timer = setTimeout(flush, DEBOUNCE_MS);
}

export function startWatcher() {
  if (watcher) return watcher;
  watcher = chokidar.watch(VAULT_DIR, {
    ignored: (p) => path.basename(p).startsWith("."),
    ignoreInitial: true,
    awaitWriteFinish: { stabilityThreshold: 300, pollInterval: 50 },
  });

  watcher
    .on("add", (f: string) => schedule(f, "upsert"))
    .on("change", (f: string) => schedule(f, "upsert"))
    .on("unlink", (f: string) => schedule(f, "delete"));

  console.log(`[watcher] watching ${VAULT_DIR}`);
  return watcher;
}

export async function stopWatcher() {
  if (watcher) {
    await watcher.close();
    watcher = null;
  }
}
