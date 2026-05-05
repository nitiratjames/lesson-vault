"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { SearchMode, SearchResponse, SearchResult } from "@/lib/search/types";
import type { Messages } from "@/lib/i18n";

const MIN_QUERY = 1;
const DEBOUNCE_MS = 180;
const MODE_STORAGE_KEY = "lv_search_mode";

type Status = "idle" | "loading" | "ready" | "error";

function loadInitialMode(): SearchMode {
  if (typeof window === "undefined") return "hybrid";
  const v = window.localStorage.getItem(MODE_STORAGE_KEY);
  if (v === "keyword" || v === "semantic" || v === "hybrid") return v;
  return "hybrid";
}

function isMacLike(): boolean {
  if (typeof navigator === "undefined") return false;
  return /mac|iphone|ipad|ipod/i.test(navigator.userAgent);
}

type Props = {
  t: Messages;
};

export function SearchPalette({ t }: Props) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [status, setStatus] = useState<Status>("idle");
  const [activeIdx, setActiveIdx] = useState(0);
  const [ms, setMs] = useState(0);
  const [mode, setMode] = useState<SearchMode>("hybrid");
  const [caps, setCaps] = useState<{ keyword: boolean; semantic: boolean }>({
    keyword: true,
    semantic: false,
  });
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const reqId = useRef(0);

  const shortcutLabel = useMemo(() => (isMacLike() ? "⌘ K" : "Ctrl K"), []);

  function closePalette() {
    setOpen(false);
    setQuery("");
    setResults([]);
    setStatus("idle");
    setActiveIdx(0);
  }

  function togglePalette() {
    if (open) closePalette();
    else setOpen(true);
  }

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const isOpenCombo = (e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k";
      const isSlash =
        e.key === "/" &&
        !(e.target instanceof HTMLElement &&
          (e.target.tagName === "INPUT" ||
            e.target.tagName === "TEXTAREA" ||
            e.target.isContentEditable));
      if (isOpenCombo || isSlash) {
        e.preventDefault();
        togglePalette();
      }
      if (e.key === "Escape" && open) {
        e.preventDefault();
        closePalette();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const t = setTimeout(() => inputRef.current?.focus(), 20);
    return () => clearTimeout(t);
  }, [open]);

  // Hydration-safe: server renders default "hybrid", client syncs from
  // localStorage after mount. setState in effect is intentional here.
  useEffect(() => {
    const stored = loadInitialMode();
    if (stored !== "hybrid") {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setMode(stored);
    }
  }, []);

  useEffect(() => {
    if (typeof window !== "undefined") {
      window.localStorage.setItem(MODE_STORAGE_KEY, mode);
    }
  }, [mode]);

  useEffect(() => {
    if (!open) return;
    if (query.trim().length < MIN_QUERY) return;
    const id = ++reqId.current;
    const handle = setTimeout(async () => {
      try {
        const res = await fetch(
          `/api/search?q=${encodeURIComponent(query)}&mode=${mode}`,
        );
        if (id !== reqId.current) return;
        if (!res.ok) {
          setStatus("error");
          return;
        }
        const data = (await res.json()) as SearchResponse;
        if (id !== reqId.current) return;
        setResults(data.results);
        setMs(data.ms);
        setCaps(data.capabilities);
        setActiveIdx(0);
        setStatus("ready");
      } catch {
        if (id !== reqId.current) return;
        setStatus("error");
      }
    }, DEBOUNCE_MS);
    return () => clearTimeout(handle);
  }, [query, open, mode]);

  function onQueryChange(value: string) {
    setQuery(value);
    if (value.trim().length < MIN_QUERY) {
      setResults([]);
      setStatus("idle");
      setActiveIdx(0);
    } else {
      setStatus("loading");
    }
  }

  function navigate(slug: string) {
    closePalette();
    router.push(`/${slug}`);
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIdx((i) => Math.min(results.length - 1, i + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIdx((i) => Math.max(0, i - 1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      const target = results[activeIdx];
      if (target) navigate(target.slug);
    }
  }

  useEffect(() => {
    const li = listRef.current?.querySelector<HTMLElement>(`[data-idx="${activeIdx}"]`);
    li?.scrollIntoView({ block: "nearest" });
  }, [activeIdx]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="hidden items-center gap-2 rounded-full border border-[color:var(--color-rule)] px-3 py-1 font-mono text-xs text-[color:var(--color-ink-muted)] transition-colors hover:border-[color:var(--color-accent)] hover:text-[color:var(--color-accent)] sm:inline-flex"
        aria-label={t.search.button}
      >
        <span className="text-[color:var(--color-ink-faint)]">{t.search.button}</span>
        <kbd className="rounded border border-[color:var(--color-rule)] bg-[color:var(--color-surface)] px-1.5 py-0.5 text-[10px]">
          {shortcutLabel}
        </kbd>
      </button>

      {open ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={t.search.find}
          className="fixed inset-0 z-50 flex items-start justify-center bg-black/40 p-4 pt-[16vh] backdrop-blur-sm sm:p-6 sm:pt-[12vh]"
          onClick={(e) => {
            if (e.target === e.currentTarget) closePalette();
          }}
        >
          <div className="w-full max-w-2xl overflow-hidden rounded-lg border border-[color:var(--color-rule)] bg-[color:var(--color-surface-raised)] shadow-2xl">
            <div className="flex items-center gap-3 border-b border-[color:var(--color-rule)] px-4 py-3">
              <span className="font-mono text-xs uppercase tracking-[0.2em] text-[color:var(--color-ink-faint)]">
                {t.search.find}
              </span>
              <input
                ref={inputRef}
                value={query}
                onChange={(e) => onQueryChange(e.target.value)}
                onKeyDown={onKeyDown}
                placeholder={
                  mode === "semantic"
                    ? t.search.placeholderSemantic
                    : t.search.placeholderKeyword
                }
                className="flex-1 bg-transparent font-serif text-lg text-[color:var(--color-ink)] outline-none placeholder:text-[color:var(--color-ink-faint)]"
                autoComplete="off"
                spellCheck={false}
              />
              {status === "loading" ? (
                <span className="font-mono text-[10px] text-[color:var(--color-ink-faint)]">
                  …
                </span>
              ) : status === "ready" && results.length > 0 ? (
                <span className="font-mono text-[10px] tabular-nums text-[color:var(--color-ink-faint)]">
                  {results.length} · {ms}ms
                </span>
              ) : null}
            </div>

            <div className="flex items-center gap-2 border-b border-[color:var(--color-rule)] px-4 py-2">
              <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-[color:var(--color-ink-faint)]">
                {t.search.mode}
              </span>
              <div className="flex items-center gap-1 rounded-full border border-[color:var(--color-rule)] p-0.5">
                {(["hybrid", "keyword", "semantic"] as const).map((m) => {
                  const disabled = m === "semantic" && !caps.semantic;
                  const active = mode === m;
                  const label =
                    m === "hybrid"
                      ? t.search.modeHybrid
                      : m === "keyword"
                        ? t.search.modeKeyword
                        : t.search.modeSemantic;
                  return (
                    <button
                      key={m}
                      type="button"
                      onClick={() => !disabled && setMode(m)}
                      disabled={disabled}
                      title={disabled ? t.search.semanticDisabledHint : label}
                      className={
                        "rounded-full px-2.5 py-0.5 font-mono text-[10px] transition-colors " +
                        (active
                          ? "bg-[color:var(--color-accent)] text-[color:var(--color-paper)]"
                          : disabled
                            ? "text-[color:var(--color-ink-faint)] opacity-50"
                            : "text-[color:var(--color-ink-muted)] hover:text-[color:var(--color-accent)]")
                      }
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
              {!caps.semantic ? (
                <span className="font-mono text-[10px] text-[color:var(--color-ink-faint)]">
                  {t.search.semanticDisabledHint}
                </span>
              ) : null}
            </div>

            <div className="max-h-[50vh] overflow-y-auto">
              {status === "idle" && query.trim().length === 0 ? (
                <p className="px-4 py-6 font-serif text-sm text-[color:var(--color-ink-muted)]">
                  {t.search.instructions}{" "}
                  <kbd className="rounded border border-[color:var(--color-rule)] bg-[color:var(--color-surface)] px-1 py-0.5 font-mono text-[10px]">
                    ↑ ↓
                  </kbd>{" "}
                  {t.search.keysNav},{" "}
                  <kbd className="rounded border border-[color:var(--color-rule)] bg-[color:var(--color-surface)] px-1 py-0.5 font-mono text-[10px]">
                    Enter
                  </kbd>{" "}
                  {t.search.keysOpen},{" "}
                  <kbd className="rounded border border-[color:var(--color-rule)] bg-[color:var(--color-surface)] px-1 py-0.5 font-mono text-[10px]">
                    Esc
                  </kbd>{" "}
                  {t.search.keysClose}.
                </p>
              ) : status === "ready" && results.length === 0 ? (
                <p className="px-4 py-6 font-serif text-sm text-[color:var(--color-ink-muted)]">
                  {t.search.noMatch}{" "}
                  <span className="font-mono text-[color:var(--color-ink)]">
                    {query}
                  </span>
                  .
                </p>
              ) : status === "error" ? (
                <p className="px-4 py-6 font-serif text-sm text-[color:var(--color-ink-muted)]">
                  {t.search.error}
                </p>
              ) : (
                <ul ref={listRef} className="py-1">
                  {results.map((r, i) => {
                    const active = i === activeIdx;
                    return (
                      <li
                        key={r.slug}
                        data-idx={i}
                        onMouseMove={() => setActiveIdx(i)}
                      >
                        <button
                          type="button"
                          onClick={() => navigate(r.slug)}
                          className={
                            "flex w-full flex-col gap-1 px-4 py-3 text-left transition-colors " +
                            (active
                              ? "bg-[color:var(--color-accent-soft)]"
                              : "hover:bg-[color:var(--color-surface)]")
                          }
                        >
                          <div className="flex items-baseline justify-between gap-3">
                            <h3
                              className={
                                "flex items-baseline gap-2 font-serif text-base font-medium " +
                                (active
                                  ? "text-[color:var(--color-accent)]"
                                  : "text-[color:var(--color-ink)]")
                              }
                            >
                              <span>{r.title}</span>
                              {r.source ? (
                                <span
                                  className="rounded border border-[color:var(--color-rule)] px-1 py-0 font-mono text-[9px] uppercase tracking-wide text-[color:var(--color-ink-faint)]"
                                >
                                  {r.source === "both"
                                    ? t.search.sourceBoth
                                    : r.source === "keyword"
                                      ? t.search.sourceKeyword
                                      : t.search.sourceSemantic}
                                </span>
                              ) : null}
                            </h3>
                            <span className="font-mono text-[10px] text-[color:var(--color-ink-faint)]">
                              {r.slug}
                            </span>
                          </div>
                          {r.snippet ? (
                            <p
                              className="font-serif text-sm text-[color:var(--color-ink-muted)]"
                              dangerouslySetInnerHTML={{ __html: r.snippet }}
                            />
                          ) : null}
                          {r.tags.length > 0 ? (
                            <p className="flex flex-wrap gap-x-2 font-mono text-[10px] text-[color:var(--color-ink-faint)]">
                              {r.tags.slice(0, 6).map((t) => (
                                <span key={t}>#{t}</span>
                              ))}
                            </p>
                          ) : null}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
