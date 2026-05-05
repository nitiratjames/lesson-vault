import { sqliteTable, text, integer, primaryKey, index } from "drizzle-orm/sqlite-core";

export const notes = sqliteTable(
  "notes",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    path: text("path").notNull().unique(),
    slug: text("slug").notNull().unique(),
    title: text("title").notNull(),
    frontmatter: text("frontmatter", { mode: "json" }).$type<Record<string, unknown>>().notNull(),
    body: text("body").notNull(),
    hash: text("hash").notNull(),
    createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
    updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull(),
  },
  (t) => [index("notes_slug_idx").on(t.slug)],
);

export const noteTags = sqliteTable(
  "note_tags",
  {
    noteId: integer("note_id")
      .notNull()
      .references(() => notes.id, { onDelete: "cascade" }),
    tag: text("tag").notNull(),
  },
  (t) => [primaryKey({ columns: [t.noteId, t.tag] }), index("note_tags_tag_idx").on(t.tag)],
);

export const noteLinks = sqliteTable(
  "note_links",
  {
    sourceId: integer("source_id")
      .notNull()
      .references(() => notes.id, { onDelete: "cascade" }),
    targetSlug: text("target_slug").notNull(),
    type: text("type", { enum: ["wikilink", "embed"] }).notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.sourceId, t.targetSlug, t.type] }),
    index("note_links_target_idx").on(t.targetSlug),
  ],
);

export const aiRuns = sqliteTable(
  "ai_runs",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    noteSlug: text("note_slug"),
    type: text("type").notNull(),
    provider: text("provider").notNull(),
    model: text("model").notNull(),
    inputHash: text("input_hash").notNull(),
    output: text("output").notNull(),
    inputTokens: integer("input_tokens").notNull().default(0),
    cachedInputTokens: integer("cached_input_tokens").notNull().default(0),
    outputTokens: integer("output_tokens").notNull().default(0),
    costMicroUsd: integer("cost_micro_usd").notNull().default(0),
    cacheHit: integer("cache_hit", { mode: "boolean" }).notNull().default(false),
    createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
  },
  (t) => [
    index("ai_runs_slug_idx").on(t.noteSlug),
    index("ai_runs_created_idx").on(t.createdAt),
  ],
);

export const flashcards = sqliteTable(
  "flashcards",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    noteSlug: text("note_slug").notNull(),
    question: text("question").notNull(),
    answer: text("answer").notNull(),
    source: text("source", { enum: ["ai", "manual"] }).notNull().default("manual"),
    state: text("state", { mode: "json" }).$type<Record<string, unknown>>().notNull(),
    dueAt: integer("due_at", { mode: "timestamp_ms" }).notNull(),
    createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
    suspended: integer("suspended", { mode: "boolean" }).notNull().default(false),
  },
  (t) => [
    index("flashcards_due_idx").on(t.dueAt),
    index("flashcards_slug_idx").on(t.noteSlug),
  ],
);

export type Flashcard = typeof flashcards.$inferSelect;

export const aiCache = sqliteTable("ai_cache", {
  inputHash: text("input_hash").primaryKey(),
  type: text("type").notNull(),
  output: text("output").notNull(),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
  lastHitAt: integer("last_hit_at", { mode: "timestamp_ms" }).notNull(),
  hitCount: integer("hit_count").notNull().default(0),
});

export const sources = sqliteTable(
  "sources",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    type: text("type", { enum: ["github", "npm", "pypi", "rss", "url"] }).notNull(),
    identifier: text("identifier").notNull(),
    etag: text("etag"),
    lastModifiedHeader: text("last_modified_header"),
    lastCheckedAt: integer("last_checked_at", { mode: "timestamp_ms" }),
    lastPublishedAt: integer("last_published_at", { mode: "timestamp_ms" }),
    failureCount: integer("failure_count").notNull().default(0),
    lastError: text("last_error"),
  },
  (t) => [index("sources_unique_idx").on(t.type, t.identifier)],
);

export const sourceUpdates = sqliteTable(
  "source_updates",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    sourceId: integer("source_id")
      .notNull()
      .references(() => sources.id, { onDelete: "cascade" }),
    externalId: text("external_id").notNull(),
    version: text("version"),
    title: text("title").notNull(),
    body: text("body"),
    url: text("url"),
    publishedAt: integer("published_at", { mode: "timestamp_ms" }),
    fetchedAt: integer("fetched_at", { mode: "timestamp_ms" }).notNull(),
  },
  (t) => [
    index("source_updates_source_idx").on(t.sourceId, t.publishedAt),
    index("source_updates_external_idx").on(t.sourceId, t.externalId),
  ],
);

export const outdatedFlags = sqliteTable(
  "outdated_flags",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    noteSlug: text("note_slug").notNull(),
    sourceId: integer("source_id")
      .notNull()
      .references(() => sources.id, { onDelete: "cascade" }),
    sourceUpdateId: integer("source_update_id").references(() => sourceUpdates.id, {
      onDelete: "set null",
    }),
    severity: text("severity", { enum: ["info", "minor", "major", "breaking"] })
      .notNull()
      .default("info"),
    summary: text("summary").notNull(),
    suggestedChange: text("suggested_change"),
    status: text("status", { enum: ["open", "acknowledged", "dismissed"] })
      .notNull()
      .default("open"),
    createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
    resolvedAt: integer("resolved_at", { mode: "timestamp_ms" }),
  },
  (t) => [
    index("outdated_flags_status_idx").on(t.status, t.createdAt),
    index("outdated_flags_note_idx").on(t.noteSlug),
  ],
);

export type Note = typeof notes.$inferSelect;
export type NewNote = typeof notes.$inferInsert;
export type NoteTag = typeof noteTags.$inferSelect;
export type NoteLink = typeof noteLinks.$inferSelect;
export type AiRun = typeof aiRuns.$inferSelect;
export type AiCache = typeof aiCache.$inferSelect;
export type Source = typeof sources.$inferSelect;
export type SourceUpdate = typeof sourceUpdates.$inferSelect;
export type OutdatedFlag = typeof outdatedFlags.$inferSelect;
