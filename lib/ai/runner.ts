import { generateText, type LanguageModel } from "ai";
import { db } from "@/lib/db/client";
import { aiRuns } from "@/lib/db/schema";
import { pickModel, type AiTask } from "./router";
import { getCached, setCached, hashInput } from "./cache";
import { costMicroUsd, type ModelId, type Usage } from "./cost";

export type RunRequest = {
  task: AiTask;
  noteSlug?: string;
  system: string;
  user: string;
  cachedSystem?: string;
  temperature?: number;
  maxTokens?: number;
};

export type RunResult = {
  output: string;
  cacheHit: boolean;
  model: ModelId;
  provider: "anthropic" | "openai";
  usage: Usage;
  costMicroUsd: number;
  ms: number;
};

type GenerateTextResult = Awaited<ReturnType<typeof generateText>>;
type GenerateUsage = GenerateTextResult["usage"];

function readUsage(usage: GenerateUsage | undefined): Usage {
  return {
    inputTokens: Number(usage?.inputTokens ?? 0),
    cachedInputTokens: Number(usage?.cachedInputTokens ?? 0),
    outputTokens: Number(usage?.outputTokens ?? 0),
  };
}

type BuiltMessages = {
  system: string;
  user: string;
  providerOptions?: Parameters<typeof generateText>[0]["providerOptions"];
};

function buildMessages(req: RunRequest): BuiltMessages {
  if (!req.cachedSystem) {
    return { system: req.system, user: req.user };
  }
  return {
    system: `${req.system}\n\n---\n\n${req.cachedSystem}`,
    user: req.user,
    providerOptions: {
      anthropic: {
        cacheControl: { type: "ephemeral" },
      },
    },
  };
}

export async function runAi(req: RunRequest): Promise<RunResult> {
  const t0 = Date.now();
  const { provider, model, sdk } = pickModel(req.task);
  const inputHash = hashInput([req.task, model, req.system, req.cachedSystem, req.user]);

  const cached = await getCached(inputHash);
  if (cached !== null) {
    const usage: Usage = { inputTokens: 0, outputTokens: 0 };
    await db
      .insert(aiRuns)
      .values({
        noteSlug: req.noteSlug ?? null,
        type: req.task,
        provider,
        model,
        inputHash,
        output: cached,
        inputTokens: 0,
        cachedInputTokens: 0,
        outputTokens: 0,
        costMicroUsd: 0,
        cacheHit: true,
        createdAt: new Date(),
      })
      .run();
    return {
      output: cached,
      cacheHit: true,
      model,
      provider,
      usage,
      costMicroUsd: 0,
      ms: Date.now() - t0,
    };
  }

  const built = buildMessages(req);
  const result = await generateText({
    model: sdk as LanguageModel,
    system: built.system,
    prompt: built.user,
    temperature: req.temperature ?? 0.2,
    ...(req.maxTokens ? { maxOutputTokens: req.maxTokens } : {}),
    ...(built.providerOptions ? { providerOptions: built.providerOptions } : {}),
  });

  const usage = readUsage(result.usage);
  const cost = costMicroUsd(model, usage);
  await setCached(inputHash, req.task, result.text);
  await db
    .insert(aiRuns)
    .values({
      noteSlug: req.noteSlug ?? null,
      type: req.task,
      provider,
      model,
      inputHash,
      output: result.text,
      inputTokens: usage.inputTokens,
      cachedInputTokens: usage.cachedInputTokens ?? 0,
      outputTokens: usage.outputTokens,
      costMicroUsd: cost,
      cacheHit: false,
      createdAt: new Date(),
    })
    .run();

  return {
    output: result.text,
    cacheHit: false,
    model,
    provider,
    usage,
    costMicroUsd: cost,
    ms: Date.now() - t0,
  };
}
