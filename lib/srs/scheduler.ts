import { fsrs, createEmptyCard, Rating, type Card, type Grade } from "ts-fsrs";

export type CardState = {
  due: string;
  stability: number;
  difficulty: number;
  elapsed_days: number;
  scheduled_days: number;
  learning_steps: number;
  reps: number;
  lapses: number;
  state: number;
  last_review?: string | null;
};

export type RatingName = "again" | "hard" | "good" | "easy";

const RATING_MAP: Record<RatingName, Grade> = {
  again: Rating.Again,
  hard: Rating.Hard,
  good: Rating.Good,
  easy: Rating.Easy,
};

const f = fsrs();

function toCard(state: CardState): Card {
  return {
    due: new Date(state.due),
    stability: state.stability,
    difficulty: state.difficulty,
    elapsed_days: state.elapsed_days,
    scheduled_days: state.scheduled_days,
    learning_steps: state.learning_steps,
    reps: state.reps,
    lapses: state.lapses,
    state: state.state,
    last_review: state.last_review ? new Date(state.last_review) : undefined,
  };
}

function fromCard(card: Card): CardState {
  return {
    due: card.due.toISOString(),
    stability: card.stability,
    difficulty: card.difficulty,
    elapsed_days: card.elapsed_days,
    scheduled_days: card.scheduled_days,
    learning_steps: card.learning_steps,
    reps: card.reps,
    lapses: card.lapses,
    state: card.state,
    last_review: card.last_review ? card.last_review.toISOString() : null,
  };
}

export function newCardState(now = new Date()): CardState {
  return fromCard(createEmptyCard(now));
}

export function gradeCard(state: CardState, rating: RatingName, now = new Date()): {
  next: CardState;
  due: Date;
} {
  const card = toCard(state);
  const result = f.repeat(card, now);
  const grade = RATING_MAP[rating];
  const item = result[grade];
  return {
    next: fromCard(item.card),
    due: item.card.due,
  };
}

export function isRatingName(v: unknown): v is RatingName {
  return v === "again" || v === "hard" || v === "good" || v === "easy";
}
