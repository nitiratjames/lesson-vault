import { NextResponse } from "next/server";
import { z } from "zod";
import { rateCard, deleteCard, suspendCard } from "@/lib/srs/flashcards";
import { isRatingName } from "@/lib/srs/scheduler";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const reviewSchema = z.object({
  action: z.literal("review"),
  rating: z.string(),
});

const suspendSchema = z.object({
  action: z.literal("suspend"),
  suspended: z.boolean(),
});

type RouteContext = { params: Promise<{ id: string }> };

export async function POST(request: Request, { params }: RouteContext) {
  const { id: idStr } = await params;
  const id = Number.parseInt(idStr, 10);
  if (!Number.isFinite(id)) {
    return NextResponse.json({ error: "Invalid id" }, { status: 400 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const review = reviewSchema.safeParse(body);
  if (review.success) {
    if (!isRatingName(review.data.rating)) {
      return NextResponse.json({ error: "Invalid rating" }, { status: 400 });
    }
    try {
      await rateCard(id, review.data.rating);
      return NextResponse.json({ ok: true });
    } catch (err) {
      return NextResponse.json(
        { error: err instanceof Error ? err.message : "Update failed" },
        { status: 404 },
      );
    }
  }

  const suspend = suspendSchema.safeParse(body);
  if (suspend.success) {
    await suspendCard(id, suspend.data.suspended);
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: "Invalid action" }, { status: 400 });
}

export async function DELETE(_request: Request, { params }: RouteContext) {
  const { id: idStr } = await params;
  const id = Number.parseInt(idStr, 10);
  if (!Number.isFinite(id)) {
    return NextResponse.json({ error: "Invalid id" }, { status: 400 });
  }
  await deleteCard(id);
  return NextResponse.json({ ok: true });
}
