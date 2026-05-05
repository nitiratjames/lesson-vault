import { NextResponse } from "next/server";
import { runFetchAll } from "@/lib/fetcher";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST() {
  const result = await runFetchAll();
  return NextResponse.json(result);
}
