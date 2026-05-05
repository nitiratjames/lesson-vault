"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { Messages } from "@/lib/i18n";

type Props = {
  flagId: number;
  t: Messages;
};

export function FlagActions({ flagId, t }: Props) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function send(status: "acknowledged" | "dismissed") {
    setBusy(true);
    try {
      const res = await fetch(`/api/inbox/${flagId}`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (res.ok) router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex gap-2">
      <button
        type="button"
        onClick={() => send("acknowledged")}
        disabled={busy}
        className="rounded-full bg-[color:var(--color-accent)] px-3 py-1 font-mono text-xs text-[color:var(--color-paper)] transition-opacity hover:opacity-90 disabled:opacity-50"
      >
        {t.inbox.ack}
      </button>
      <button
        type="button"
        onClick={() => send("dismissed")}
        disabled={busy}
        className="rounded-full border border-[color:var(--color-rule)] px-3 py-1 font-mono text-xs text-[color:var(--color-ink-muted)] transition-colors hover:border-[color:var(--color-accent)] hover:text-[color:var(--color-accent)] disabled:opacity-50"
      >
        {t.common.dismiss}
      </button>
    </div>
  );
}

type RunProps = {
  variant: "fetch" | "check";
  t: Messages;
};

export function RunButton({ variant, t }: RunProps) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<string | null>(null);

  async function run() {
    setBusy(true);
    setResult(null);
    try {
      const url = variant === "fetch" ? "/api/fetcher/run" : "/api/ai/outdated";
      const init: RequestInit =
        variant === "fetch"
          ? { method: "POST" }
          : {
              method: "POST",
              headers: { "content-type": "application/json" },
              body: JSON.stringify({ all: true }),
            };
      const res = await fetch(url, init);
      const json = (await res.json()) as Record<string, unknown>;
      if (!res.ok) {
        setResult(typeof json.error === "string" ? json.error : t.fetcher.error);
      } else if (variant === "fetch") {
        const totalNew = Number(json.totalNew ?? 0);
        const errs = Number(json.totalErrors ?? 0);
        setResult(t.fetcher.fetchResult(totalNew, errs));
      } else {
        const flags = Number(json.flags ?? 0);
        const ran = Number(json.ran ?? 0);
        setResult(t.fetcher.checkResult(flags, ran));
      }
      router.refresh();
    } catch (e) {
      setResult(e instanceof Error ? e.message : t.fetcher.error);
    } finally {
      setBusy(false);
    }
  }

  const label = variant === "fetch" ? t.fetcher.fetchSources : t.fetcher.aiCheck;

  return (
    <div className="flex items-center gap-3">
      <button
        type="button"
        onClick={run}
        disabled={busy}
        className="rounded-full border border-[color:var(--color-rule)] px-3 py-1 font-mono text-xs text-[color:var(--color-ink-muted)] transition-colors hover:border-[color:var(--color-accent)] hover:text-[color:var(--color-accent)] disabled:opacity-50"
      >
        {busy ? t.fetcher.fetching : label}
      </button>
      {result ? (
        <span className="font-mono text-[10px] text-[color:var(--color-ink-faint)]">
          {result}
        </span>
      ) : null}
    </div>
  );
}
