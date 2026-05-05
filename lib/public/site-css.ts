// Self-contained editorial CSS for the public static site.
// No Tailwind runtime, no design-tokens-from-Next.

export const SITE_CSS = `
:root {
  --color-paper: oklch(98% 0.005 80);
  --color-ink: oklch(20% 0.01 80);
  --color-ink-muted: oklch(45% 0.01 80);
  --color-ink-faint: oklch(70% 0.01 80);
  --color-rule: oklch(88% 0.01 80);
  --color-accent: oklch(48% 0.15 30);
  --color-accent-soft: oklch(94% 0.04 30);
  --color-surface: oklch(96% 0.005 80);
  --color-surface-raised: oklch(99% 0.003 80);
  --font-serif: ui-serif, "Iowan Old Style", "Charter", Georgia, serif;
  --font-sans: ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  --font-mono: ui-monospace, "SF Mono", Menlo, Consolas, monospace;
  --duration-fast: 120ms;
  --duration-normal: 240ms;
  --ease-out: cubic-bezier(0.16, 1, 0.3, 1);
}

@media (prefers-color-scheme: dark) {
  :root {
    --color-paper: oklch(14% 0.005 80);
    --color-ink: oklch(94% 0.005 80);
    --color-ink-muted: oklch(68% 0.01 80);
    --color-ink-faint: oklch(45% 0.01 80);
    --color-rule: oklch(28% 0.01 80);
    --color-accent: oklch(72% 0.13 30);
    --color-accent-soft: oklch(28% 0.06 30);
    --color-surface: oklch(17% 0.005 80);
    --color-surface-raised: oklch(20% 0.005 80);
  }
}

* { box-sizing: border-box; }
html, body {
  margin: 0;
  padding: 0;
  background: var(--color-paper);
  color: var(--color-ink);
  font-family: var(--font-sans);
  -webkit-font-smoothing: antialiased;
}

::selection { background: var(--color-accent-soft); color: var(--color-accent); }
mark { background: var(--color-accent-soft); color: var(--color-accent); padding: 0 0.1em; border-radius: 2px; }

.shell { max-width: 68rem; margin: 0 auto; padding: 0 1.5rem; }

header.site {
  border-bottom: 1px solid var(--color-rule);
}
header.site .row {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  padding: 1.25rem 0;
}
header.site .brand {
  display: flex;
  align-items: baseline;
  gap: 0.75rem;
  text-decoration: none;
  color: inherit;
}
header.site .name {
  font-family: var(--font-serif);
  font-size: 1.25rem;
  font-weight: 500;
  letter-spacing: -0.015em;
}
header.site .tag {
  font-family: var(--font-mono);
  font-size: 0.7rem;
  text-transform: uppercase;
  letter-spacing: 0.18em;
  color: var(--color-ink-faint);
}
header.site nav a {
  color: var(--color-ink-muted);
  text-decoration: none;
  font-size: 0.85rem;
  margin-left: 1.25rem;
  transition: color var(--duration-fast) var(--ease-out);
}
header.site nav a:hover { color: var(--color-accent); }

main { padding: 2.5rem 0; }

footer.site {
  border-top: 1px solid var(--color-rule);
  margin-top: 6rem;
  padding: 1.5rem 0;
  font-family: var(--font-mono);
  font-size: 0.7rem;
  color: var(--color-ink-faint);
}

/* Index list */
.eyebrow {
  font-family: var(--font-mono);
  font-size: 0.7rem;
  text-transform: uppercase;
  letter-spacing: 0.2em;
  color: var(--color-ink-faint);
}
.title-1 {
  font-family: var(--font-serif);
  font-size: clamp(1.875rem, 1.4rem + 1.6vw, 2.75rem);
  font-weight: 600;
  line-height: 1.2;
  letter-spacing: -0.015em;
  margin: 0.75rem 0 0;
}
.note-list {
  list-style: none;
  margin: 3rem 0 0;
  padding: 0;
}
.note-list li {
  border-top: 1px solid var(--color-rule);
}
.note-list li:last-child { border-bottom: 1px solid var(--color-rule); }
.note-list a {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  justify-content: space-between;
  gap: 0.75rem;
  padding: 1.25rem 0;
  text-decoration: none;
  color: inherit;
  transition: color var(--duration-fast) var(--ease-out);
}
.note-list a:hover .note-title { color: var(--color-accent); }
.note-title {
  font-family: var(--font-serif);
  font-size: 1.1rem;
  font-weight: 500;
}
.note-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 0 0.75rem;
  margin-top: 0.25rem;
  font-family: var(--font-mono);
  font-size: 0.7rem;
  color: var(--color-ink-faint);
}
.note-date {
  font-family: var(--font-mono);
  font-size: 0.7rem;
  color: var(--color-ink-faint);
  font-variant-numeric: tabular-nums;
}

/* Note article */
.note-header { padding-bottom: 1.5rem; border-bottom: 1px solid var(--color-rule); margin-bottom: 2.5rem; }
.note-summary {
  margin: 1.25rem 0 0;
  border-left: 2px solid var(--color-accent);
  padding-left: 1rem;
  font-family: var(--font-serif);
  font-style: italic;
  color: var(--color-ink-muted);
  font-size: 1rem;
}

.prose {
  font-family: var(--font-serif);
  font-size: 1.0625rem;
  line-height: 1.75;
  max-width: 68ch;
}
.prose h1, .prose h2, .prose h3 {
  font-family: var(--font-sans);
  letter-spacing: -0.015em;
  margin-top: 2.5em;
  margin-bottom: 0.6em;
  line-height: 1.25;
}
.prose h1 { font-size: clamp(1.875rem, 1.4rem + 1.6vw, 2.75rem); font-weight: 600; margin-top: 0; }
.prose h2 { font-size: clamp(1.5rem, 1.1rem + 1vw, 2rem); font-weight: 600; border-bottom: 1px solid var(--color-rule); padding-bottom: 0.3em; }
.prose h3 { font-size: clamp(1.25rem, 0.9rem + 0.6vw, 1.5rem); font-weight: 600; }
.prose p, .prose li { margin-bottom: 1em; }
.prose ul, .prose ol { padding-left: 1.5em; margin-bottom: 1em; }
.prose ul { list-style: square; }
.prose a {
  color: var(--color-accent);
  text-decoration: none;
  background-image: linear-gradient(currentColor, currentColor);
  background-size: 0 1px;
  background-repeat: no-repeat;
  background-position: 0 100%;
  transition: background-size var(--duration-normal) var(--ease-out);
}
.prose a:hover, .prose a:focus-visible { background-size: 100% 1px; }
.prose blockquote {
  border-left: 3px solid var(--color-accent);
  padding-left: 1.25em;
  font-style: italic;
  color: var(--color-ink-muted);
  margin: 1.5em 0;
}
.prose code {
  font-family: var(--font-mono);
  font-size: 0.875em;
  padding: 0.15em 0.4em;
  background: var(--color-surface);
  border: 1px solid var(--color-rule);
  border-radius: 4px;
}
.prose pre {
  border: 1px solid var(--color-rule);
  border-radius: 8px;
  padding: 1.25em;
  overflow-x: auto;
  background: var(--color-surface) !important;
  font-size: 0.875rem;
  line-height: 1.6;
  margin: 1.5em 0;
}
.prose pre code { background: none; border: none; padding: 0; font-size: inherit; }
.prose table { width: 100%; border-collapse: collapse; margin: 1.5em 0; font-family: var(--font-sans); font-size: 0.95em; }
.prose th, .prose td { text-align: left; padding: 0.6em 0.9em; border-bottom: 1px solid var(--color-rule); }
.prose th { font-weight: 600; background: var(--color-surface); }
.prose hr { border: none; border-top: 1px solid var(--color-rule); margin: 2.5em 0; }

.wikilink { color: var(--color-accent); text-decoration: none; border-bottom: 1px dashed var(--color-accent); }
.wikilink:hover { background: var(--color-accent-soft); }
.wikilink--missing { color: var(--color-ink-faint); border-bottom-style: dotted; cursor: help; }

.callout {
  border-left: 4px solid var(--color-accent);
  background: var(--color-surface);
  border-radius: 0 8px 8px 0;
  padding: 1em 1.2em;
  margin: 1.5em 0;
}
.callout > .callout-title {
  font-family: var(--font-sans);
  font-weight: 600;
  font-size: 0.85rem;
  letter-spacing: 0.18em;
  text-transform: uppercase;
  color: var(--color-accent);
  margin: 0 0 0.4em 0;
}
.callout--warning, .callout--caution, .callout--danger { border-left-color: oklch(60% 0.18 50); }
.callout--warning > .callout-title, .callout--caution > .callout-title, .callout--danger > .callout-title { color: oklch(55% 0.18 50); }
.callout--tip, .callout--success { border-left-color: oklch(55% 0.13 160); }
.callout--tip > .callout-title, .callout--success > .callout-title { color: oklch(50% 0.13 160); }
.callout--info, .callout--note { border-left-color: oklch(55% 0.13 230); }
.callout--info > .callout-title, .callout--note > .callout-title { color: oklch(50% 0.13 230); }

pre.mermaid {
  border: 1px dashed var(--color-rule);
  background: var(--color-surface);
  text-align: center;
  font-family: var(--font-mono);
  font-size: 0.8rem;
  color: var(--color-ink-muted);
  padding: 1.5em;
  white-space: pre-wrap;
}

/* Shiki dual theme */
.prose pre code .line { display: block; }
@media (prefers-color-scheme: dark) {
  .prose pre, .prose pre code, .prose pre code span {
    color: var(--shiki-dark) !important;
    background-color: var(--shiki-dark-bg) !important;
    font-style: var(--shiki-dark-font-style) !important;
    font-weight: var(--shiki-dark-font-weight) !important;
    text-decoration: var(--shiki-dark-text-decoration) !important;
  }
}
`;
