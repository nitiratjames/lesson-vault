import { anthropic } from "@ai-sdk/anthropic";
import { openai } from "@ai-sdk/openai";
import type { LanguageModel } from "ai";
import type { ModelId } from "./cost";

export type AiTask =
  | "summary"
  | "auto-tag"
  | "translate"
  | "outdated-check"
  | "flashcard";

export type Provider = "anthropic" | "openai";

type Choice = {
  provider: Provider;
  model: ModelId;
};

const ROUTES: Record<AiTask, Choice> = {
  summary: { provider: "anthropic", model: "claude-haiku-4-5" },
  "auto-tag": { provider: "anthropic", model: "claude-haiku-4-5" },
  translate: { provider: "anthropic", model: "claude-sonnet-4-6" },
  "outdated-check": { provider: "anthropic", model: "claude-sonnet-4-6" },
  flashcard: { provider: "anthropic", model: "claude-sonnet-4-6" },
};

export class AiNotConfiguredError extends Error {
  constructor(public provider: Provider) {
    super(`${provider} API key is not configured`);
    this.name = "AiNotConfiguredError";
  }
}

function isProviderReady(provider: Provider): boolean {
  if (provider === "anthropic") return Boolean(process.env.ANTHROPIC_API_KEY);
  if (provider === "openai") return Boolean(process.env.OPENAI_API_KEY);
  return false;
}

export function pickModel(task: AiTask): { provider: Provider; model: ModelId; sdk: LanguageModel } {
  const choice = ROUTES[task];
  if (!isProviderReady(choice.provider)) {
    throw new AiNotConfiguredError(choice.provider);
  }
  const sdk =
    choice.provider === "anthropic"
      ? anthropic(choice.model)
      : openai(choice.model);
  return { ...choice, sdk };
}

export function aiAvailable(): { anthropic: boolean; openai: boolean } {
  return {
    anthropic: isProviderReady("anthropic"),
    openai: isProviderReady("openai"),
  };
}
