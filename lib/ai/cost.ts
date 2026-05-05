export type ModelId =
  | "claude-haiku-4-5"
  | "claude-haiku-4-5-20251001"
  | "claude-sonnet-4-6"
  | "claude-opus-4-7"
  | "gpt-4o-mini"
  | "gpt-4o";

type Pricing = {
  input: number;
  cachedInput: number;
  output: number;
};

const MILLION = 1_000_000;

const PRICING_USD_PER_MTOK: Record<ModelId, Pricing> = {
  "claude-haiku-4-5": { input: 1, cachedInput: 0.1, output: 5 },
  "claude-haiku-4-5-20251001": { input: 1, cachedInput: 0.1, output: 5 },
  "claude-sonnet-4-6": { input: 3, cachedInput: 0.3, output: 15 },
  "claude-opus-4-7": { input: 15, cachedInput: 1.5, output: 75 },
  "gpt-4o-mini": { input: 0.15, cachedInput: 0.075, output: 0.6 },
  "gpt-4o": { input: 2.5, cachedInput: 1.25, output: 10 },
};

export type Usage = {
  inputTokens: number;
  cachedInputTokens?: number;
  outputTokens: number;
};

export function costMicroUsd(model: ModelId, usage: Usage): number {
  const p = PRICING_USD_PER_MTOK[model];
  if (!p) return 0;
  const fresh = Math.max(0, usage.inputTokens - (usage.cachedInputTokens ?? 0));
  const cached = usage.cachedInputTokens ?? 0;
  const out = usage.outputTokens;
  const usd = (fresh * p.input + cached * p.cachedInput + out * p.output) / MILLION;
  return Math.round(usd * 1_000_000);
}

export function formatUsd(microUsd: number): string {
  const usd = microUsd / 1_000_000;
  if (usd < 0.01) return `$${usd.toFixed(5)}`;
  if (usd < 1) return `$${usd.toFixed(4)}`;
  return `$${usd.toFixed(3)}`;
}
