---
title: Next.js App Router
tags: [nextjs, frontend, routing]
public: true
sources:
  - github: vercel/next.js
  - npm: next
---

# Next.js App Router

The App Router uses **file-system routing** rooted at `app/`. Files
named `page.tsx`, `layout.tsx`, `loading.tsx`, and `error.tsx` carry
special meaning per segment.

## Conventions

| File | Role |
| --- | --- |
| `page.tsx` | UI for a route segment |
| `layout.tsx` | Shared shell that preserves state across navigations |
| `loading.tsx` | Fallback shown while a segment streams |
| `error.tsx` | Boundary that catches errors below it |
| `not-found.tsx` | Rendered by `notFound()` calls |

## Linking

```tsx
import Link from "next/link"

export function Nav() {
  return (
    <nav>
      <Link href="/">Home</Link>
      <Link href="/about">About</Link>
    </nav>
  )
}
```

## Notes

- See [[dev/react/server-components]] for the rendering model.
- `params` and `searchParams` are now **Promises** — `await` them.

> [!info] Streaming by default
> Wrap slow children in `<Suspense>` to ship the shell first and stream
> the rest as data arrives.
