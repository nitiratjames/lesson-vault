import { reindexAll } from "@/lib/vault/reader";

async function main() {
  const r = await reindexAll();
  console.log(`reindexed ${r.count} notes in ${r.ms}ms`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
