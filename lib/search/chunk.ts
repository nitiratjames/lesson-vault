const TARGET_CHARS = 1600;
const MIN_CHUNK_CHARS = 80;
const MAX_CHUNK_CHARS = 2400;

function approxTokens(s: string): number {
  return Math.ceil(s.length / 4);
}

function stripFrontmatterFences(body: string): string {
  return body.replace(/^---\n[\s\S]*?\n---\n/, "");
}

export type Chunk = {
  index: number;
  text: string;
  approxTokens: number;
};

export function chunkBody(title: string, body: string): Chunk[] {
  const stripped = stripFrontmatterFences(body).trim();
  if (!stripped) return [];

  const paragraphs = stripped
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);

  const titleLine = `# ${title}`;
  const head = titleLine + "\n\n";

  const chunks: string[] = [];
  let buffer = head;

  for (const p of paragraphs) {
    const candidate = buffer.length === head.length ? buffer + p : `${buffer}\n\n${p}`;
    if (candidate.length > MAX_CHUNK_CHARS && buffer.length > head.length) {
      chunks.push(buffer);
      buffer = head + p;
      continue;
    }
    buffer = candidate;
    if (buffer.length >= TARGET_CHARS) {
      chunks.push(buffer);
      buffer = head;
    }
  }

  if (buffer.length > head.length + MIN_CHUNK_CHARS) {
    chunks.push(buffer);
  } else if (chunks.length === 0 && buffer.length > head.length) {
    chunks.push(buffer);
  }

  return chunks.map((text, index) => ({
    index,
    text,
    approxTokens: approxTokens(text),
  }));
}
