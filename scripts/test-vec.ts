import { rawDb, vectorEnabled } from "@/lib/db/client";

console.log("vectorEnabled:", vectorEnabled);
if (vectorEnabled) {
  const r = rawDb.prepare("SELECT vec_version() AS v").get();
  console.log("vec version:", r);
} else {
  console.error("sqlite-vec did not load");
  process.exit(1);
}
