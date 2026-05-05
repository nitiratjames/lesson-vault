import { embedMany } from "ai";
import { openai } from "@ai-sdk/openai";

type EmbeddingModel = ReturnType<typeof openai.embedding>;

export type EmbedProvider = "openai";

export type EmbeddingChoice = {
  provider: EmbedProvider;
  modelId: string;
  dim: number;
  costPerMTok: number;
};

export const DEFAULT_EMBEDDING: EmbeddingChoice = {
  provider: "openai",
  modelId: "text-embedding-3-small",
  dim: 1536,
  costPerMTok: 0.02,
};

export class EmbedNotConfiguredError extends Error {
  constructor() {
    super("OpenAI API key required for embeddings. Set OPENAI_API_KEY in .env.local.");
    this.name = "EmbedNotConfiguredError";
  }
}

export function embeddingsAvailable(): boolean {
  return Boolean(process.env.OPENAI_API_KEY);
}

function pickModel(choice: EmbeddingChoice): EmbeddingModel {
  if (choice.provider !== "openai") {
    throw new Error(`Unsupported embedding provider: ${choice.provider}`);
  }
  return openai.embedding(choice.modelId);
}

export type EmbedManyResult = {
  vectors: number[][];
  inputTokens: number;
  costMicroUsd: number;
  model: string;
  dim: number;
};

export async function embedTexts(texts: string[]): Promise<EmbedManyResult> {
  if (texts.length === 0) {
    return { vectors: [], inputTokens: 0, costMicroUsd: 0, model: DEFAULT_EMBEDDING.modelId, dim: DEFAULT_EMBEDDING.dim };
  }
  if (!embeddingsAvailable()) {
    throw new EmbedNotConfiguredError();
  }

  const choice = DEFAULT_EMBEDDING;
  const model = pickModel(choice);
  const result = await embedMany({ model, values: texts });
  const inputTokens = Number(result.usage?.tokens ?? 0);
  const costMicroUsd = Math.round((inputTokens * choice.costPerMTok / 1_000_000) * 1_000_000);

  return {
    vectors: result.embeddings,
    inputTokens,
    costMicroUsd,
    model: choice.modelId,
    dim: choice.dim,
  };
}
