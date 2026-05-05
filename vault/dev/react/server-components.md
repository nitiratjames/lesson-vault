---
title: React Server Components
tags: [react, frontend, performance]
public: true
review: true
sources:
  - github: facebook/react
  - npm: react
---

# React Server Components

Server Components run on the server and stream their rendered output to
the client. They never ship JavaScript to the browser — only the HTML
they produced and a small description of where Client Components should
hydrate.

## TL;DR

- Default in the App Router. No directive required.
- Cannot use `useState`, `useEffect`, or browser APIs.
- Can read from databases or filesystems directly.
- Use `"use client"` to opt **into** a Client Component.

## When to reach for them

> [!tip] Mental model
> Server Components are React's answer to "I just want to render some
> data without a `useEffect` waterfall." Treat them like a typed
> template that runs once per request.

```tsx
// app/posts/page.tsx — a Server Component
import { db } from "@/lib/db"

export default async function PostsPage() {
  const posts = await db.query.posts.findMany()
  return (
    <ul>
      {posts.map((p) => (
        <li key={p.id}>{p.title}</li>
      ))}
    </ul>
  )
}
```

## See also

- [[dev/nextjs/app-router]]
- [[dev/react/suspense]]

> [!warning] Don't pass functions across the boundary
> A Server Component can pass plain data to a Client Component, but it
> can't pass closures. Serialize anything you cross.
