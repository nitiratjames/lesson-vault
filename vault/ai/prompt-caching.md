---
title: Prompt Caching (Anthropic)
tags: [ai, claude, cost]
public: true
review: true
sources:
  - github: anthropics/anthropic-sdk-typescript
  - npm: "@anthropic-ai/sdk"
---

# Prompt Caching (Anthropic)

Anthropic prompt caching lets you mark portions of a prompt as
**cacheable** so repeated calls with the same prefix avoid recomputing
those tokens. Cached input tokens cost a fraction of fresh tokens.

## TL;DR

- Mark cache breakpoints with `cache_control: { type: "ephemeral" }`.
- Cache TTL is **5 minutes**, refreshed on every hit.
- Up to 4 cache breakpoints per prompt.
- The cached prefix must be **at least** ~1024 tokens to qualify.

## Shape

```ts
const message = await client.messages.create({
  model: "claude-sonnet-4-6",
  system: [
    {
      type: "text",
      text: longSystemPrompt,
      cache_control: { type: "ephemeral" },
    },
  ],
  messages: [{ role: "user", content: question }],
})
```

> [!tip] Cache the static parts
> Put your tool list, system prompt, and large reference docs **before**
> the breakpoint. Put the user's turn after it. Hit rate jumps when the
> prefix is stable.

## Why it matters here

Companion app caches each note's body when running summarization,
translation, or outdated-check. Re-running the same note costs ~10% of
the first call.

See [[dev/react/server-components]] for an unrelated note this links
to deliberately, just to demo backlinks.
