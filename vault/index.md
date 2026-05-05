---
title: Vault — Welcome
tags: [meta, getting-started]
public: true
---

# Vault — Welcome

This is your living index of dev knowledge. Drop a `.md` file anywhere
under `vault/` and it shows up here automatically.

> [!tip] How notes connect
> Use `[[wikilinks]]` to reference other notes — for example, see
> [[dev/react/server-components]] or [[ai/prompt-caching]].

## What lives here

- Personal lessons learned
- Cheatsheets you actually use
- Long tutorials with code
- Snippets worth keeping
- Tracking changelogs of tools you depend on

## Markdown features

```ts
// Code blocks are highlighted with shiki, dual-themed.
export function greet(name: string): string {
  return `Hello, ${name}!`
}
```

> [!warning] Frontmatter is the contract
> The web companion reads `title`, `tags`, `public`, `review`, and
> `sources`. Body markdown is yours alone — never rewritten by the app.

```mermaid
graph LR
  Obsidian[Obsidian editor] --> Vault[(vault/*.md)]
  Vault --> Companion[Next.js companion]
  Companion --> AI[AI router]
  Companion --> Search[Hybrid search]
  Companion --> Public[Public site]
```
