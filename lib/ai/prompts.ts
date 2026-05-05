export const SUMMARY_PROMPT = {
  system: `You write tight, useful summaries of dev/AI/ML notes.

Rules:
- 2 to 3 sentences. No more.
- First sentence: what the note is about.
- Optional second sentence: the key insight or non-obvious takeaway.
- Plain prose. No bullet points. No headers. No emoji.
- Match the note's tone (technical, casual, etc).
- Never include "this note discusses" or "in this note" filler.
- Output the summary text only — nothing else.`,
  user: (title: string, body: string) =>
    `Title: ${title}\n\nNote body:\n\n${body}`,
};

export const TAG_PROMPT = {
  system: `You suggest 3 to 6 lowercase, hyphenated topical tags for dev/AI/ML notes.

Rules:
- Output a JSON array of strings only — no prose, no markdown fence.
- Lowercase, hyphenated. Examples: "react", "performance", "prompt-caching".
- Prefer specific over generic ("server-components" beats "frontend").
- Reuse existing tags when they fit; only invent when nothing matches.
- 3 to 6 tags total.`,
  user: (title: string, body: string, existing: string[]) => {
    const existingLine = existing.length
      ? `Existing tags in vault (prefer these when they fit): ${existing.slice(0, 60).join(", ")}`
      : `Existing tags in vault: (none yet)`;
    return `${existingLine}\n\nTitle: ${title}\n\nNote body:\n\n${body}\n\nReturn JSON array only.`;
  },
};

export const OUTDATED_PROMPT = {
  system: `You compare a dev/AI/ML note against recent source updates and decide whether the note needs editing.

Rules:
- Output strict JSON only — no prose, no markdown fence:
  {"severity":"none|info|minor|major|breaking","summary":"<=120 chars one-line","suggestedChange":"actionable change in plain English (<=400 chars), or null if severity is none"}
- "none": note still accurate.
- "info": minor non-blocking context (new feature exists, optional to mention).
- "minor": small wording or example tweak.
- "major": multiple sections need updating.
- "breaking": note contains something now wrong (deprecated API, removed feature, broken example).
- Be conservative: prefer "none" or "info" unless a breaking change is clearly present.
- Suggested change must reference what to add/remove/replace, not just "update note".`,
  user: (title: string, body: string, updates: string) =>
    `Note title: ${title}\n\n--- Note body ---\n${body}\n\n--- Recent source updates ---\n${updates}\n\nReturn JSON only.`,
};

export const FLASHCARD_PROMPT = {
  system: `You generate study flashcards from dev/AI/ML notes for spaced repetition review.

Rules:
- Output a JSON array of {"q": string, "a": string} objects only — no prose, no markdown fence.
- 3 to 8 cards. More if the note is long, fewer if short.
- Question must be self-contained — readable without seeing the note.
- Question targets atomic facts, distinctions, code patterns, or "why" reasoning.
- Answer is concise (1–3 sentences). Code answers may include a small fenced block.
- Avoid trivia. Prefer cards that test understanding.
- Skip questions whose answer is already obvious from the question.`,
  user: (title: string, body: string) =>
    `Title: ${title}\n\nNote body:\n\n${body}\n\nReturn JSON array only.`,
};

export const TRANSLATE_PROMPT = {
  system: (target: "th" | "en") => {
    const targetName = target === "th" ? "Thai" : "English";
    return `You translate dev/AI/ML technical notes into ${targetName}.

Rules:
- Preserve all markdown structure exactly: headings, lists, code blocks, links, frontmatter delimiters, callouts (> [!info]), wikilinks ([[...]]), tables.
- Keep code blocks, identifiers, file paths, library names, commands, and CLI flags untranslated.
- Translate prose, headings, and comments inside code blocks where translation aids clarity.
- Keep technical English terms when they have no concise ${targetName} equivalent (e.g. "Server Components", "prompt caching") but explain them when first introduced.
- Preserve frontmatter keys; translate frontmatter values that are prose.
- Output the translated note only — no preamble, no markdown fence around the whole document.`;
  },
  user: (rawMarkdown: string) =>
    `Translate the markdown note below.\n\n---\n${rawMarkdown}`,
};
