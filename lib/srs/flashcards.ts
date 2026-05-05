import { eq, and, lte, sql, asc } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { flashcards, type Flashcard } from "@/lib/db/schema";
import { newCardState, gradeCard, type RatingName, type CardState } from "./scheduler";

export type CardSource = "ai" | "manual";

export type CreateCardInput = {
  noteSlug: string;
  question: string;
  answer: string;
  source: CardSource;
};

export type CardSummary = {
  id: number;
  noteSlug: string;
  question: string;
  answer: string;
  source: CardSource;
  due: Date;
  reps: number;
  lapses: number;
  state: number;
  suspended: boolean;
};

function toSummary(row: Flashcard): CardSummary {
  const s = row.state as unknown as CardState;
  return {
    id: row.id,
    noteSlug: row.noteSlug,
    question: row.question,
    answer: row.answer,
    source: row.source,
    due: row.dueAt,
    reps: s?.reps ?? 0,
    lapses: s?.lapses ?? 0,
    state: s?.state ?? 0,
    suspended: row.suspended,
  };
}

export async function createCards(items: CreateCardInput[]): Promise<number> {
  if (items.length === 0) return 0;
  const now = new Date();
  const initial = newCardState(now);
  const values = items.map((c) => ({
    noteSlug: c.noteSlug,
    question: c.question,
    answer: c.answer,
    source: c.source,
    state: initial as unknown as Record<string, unknown>,
    dueAt: new Date(initial.due),
    createdAt: now,
    suspended: false,
  }));
  await db.insert(flashcards).values(values).run();
  return values.length;
}

export async function listCardsForNote(noteSlug: string): Promise<CardSummary[]> {
  const rows = await db
    .select()
    .from(flashcards)
    .where(eq(flashcards.noteSlug, noteSlug))
    .orderBy(asc(flashcards.createdAt))
    .all();
  return rows.map(toSummary);
}

export async function dueToday(now = new Date()): Promise<CardSummary[]> {
  const endOfDay = new Date(now);
  endOfDay.setHours(23, 59, 59, 999);
  const rows = await db
    .select()
    .from(flashcards)
    .where(and(eq(flashcards.suspended, false), lte(flashcards.dueAt, endOfDay)))
    .orderBy(asc(flashcards.dueAt))
    .all();
  return rows.map(toSummary);
}

export async function deleteCard(id: number): Promise<void> {
  await db.delete(flashcards).where(eq(flashcards.id, id)).run();
}

export async function suspendCard(id: number, suspended: boolean): Promise<void> {
  await db.update(flashcards).set({ suspended }).where(eq(flashcards.id, id)).run();
}

export async function rateCard(id: number, rating: RatingName, now = new Date()): Promise<void> {
  const row = await db.select().from(flashcards).where(eq(flashcards.id, id)).get();
  if (!row) throw new Error(`Flashcard ${id} not found`);
  const current = row.state as unknown as CardState;
  const { next, due } = gradeCard(current, rating, now);
  await db
    .update(flashcards)
    .set({
      state: next as unknown as Record<string, unknown>,
      dueAt: due,
    })
    .where(eq(flashcards.id, id))
    .run();
}

export async function stats(): Promise<{
  total: number;
  due: number;
  reviewedToday: number;
  byState: { new: number; learning: number; review: number; relearning: number };
}> {
  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);
  const endOfDay = new Date();
  endOfDay.setHours(23, 59, 59, 999);

  const [{ total }] = await db
    .select({ total: sql<number>`count(*)` })
    .from(flashcards)
    .all();

  const [{ due }] = await db
    .select({ due: sql<number>`count(*)` })
    .from(flashcards)
    .where(and(eq(flashcards.suspended, false), lte(flashcards.dueAt, endOfDay)))
    .all();

  const all = await db.select({ state: flashcards.state }).from(flashcards).all();
  const byState = { new: 0, learning: 0, review: 0, relearning: 0 };
  let reviewedToday = 0;
  for (const r of all) {
    const s = r.state as unknown as CardState;
    if (s.state === 0) byState.new += 1;
    else if (s.state === 1) byState.learning += 1;
    else if (s.state === 2) byState.review += 1;
    else if (s.state === 3) byState.relearning += 1;
    if (s.last_review) {
      const lr = new Date(s.last_review);
      if (lr >= startOfDay && lr <= endOfDay) reviewedToday += 1;
    }
  }

  return {
    total: Number(total ?? 0),
    due: Number(due ?? 0),
    reviewedToday,
    byState,
  };
}

export async function dueCountSafe(): Promise<number> {
  try {
    const s = await stats();
    return s.due;
  } catch {
    return 0;
  }
}

