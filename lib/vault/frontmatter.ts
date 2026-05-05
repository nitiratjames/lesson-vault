import { z } from "zod";

const sourceSchema = z.union([
  z.object({ github: z.string() }),
  z.object({ npm: z.string() }),
  z.object({ pypi: z.string() }),
  z.object({ rss: z.string().url() }),
  z.object({ url: z.string().url() }),
]);

export const frontmatterSchema = z
  .object({
    title: z.string().optional(),
    tags: z.array(z.string()).default([]),
    public: z.boolean().default(false),
    review: z.boolean().default(false),
    sources: z.array(sourceSchema).default([]),
    created: z.union([z.string(), z.date()]).optional(),
    updated: z.union([z.string(), z.date()]).optional(),
  })
  .passthrough();

export type Frontmatter = z.infer<typeof frontmatterSchema>;

export function parseFrontmatter(raw: unknown): Frontmatter {
  return frontmatterSchema.parse(raw ?? {});
}
