import type { Plugin } from "unified";
import type { Root, Text, Link, Paragraph, Image } from "mdast";
import { visit, SKIP } from "unist-util-visit";

const WIKILINK_RE = /(!?)\[\[([^\]|#]+?)(?:#([^\]|]+?))?(?:\|([^\]]+?))?\]\]/g;

export type WikilinkOptions = {
  resolve: (target: string) => string | null;
};

type ParsedSegment =
  | { kind: "text"; value: string }
  | { kind: "link"; target: string; resolved: string | null; alias?: string; hash?: string }
  | { kind: "embed"; target: string; resolved: string | null; alias?: string };

function parseSegments(value: string): ParsedSegment[] {
  const out: ParsedSegment[] = [];
  let lastIndex = 0;
  for (const match of value.matchAll(WIKILINK_RE)) {
    const [full, bang, rawTarget, hash, alias] = match;
    const start = match.index ?? 0;
    if (start > lastIndex) {
      out.push({ kind: "text", value: value.slice(lastIndex, start) });
    }
    const target = rawTarget.trim();
    if (bang === "!") {
      out.push({ kind: "embed", target, resolved: null, alias });
    } else {
      out.push({ kind: "link", target, resolved: null, alias, hash });
    }
    lastIndex = start + full.length;
  }
  if (lastIndex < value.length) {
    out.push({ kind: "text", value: value.slice(lastIndex) });
  }
  return out;
}

export const remarkWikilink: Plugin<[WikilinkOptions], Root> = (options) => {
  const { resolve } = options;
  return (tree) => {
    visit(tree, "text", (node: Text, index, parent) => {
      if (!parent || index === undefined || typeof node.value !== "string") return;
      if (!node.value.includes("[[")) return;

      const segments = parseSegments(node.value);
      if (segments.length === 1 && segments[0].kind === "text") return;

      const newChildren: (Text | Link | Image)[] = segments.map((seg) => {
        if (seg.kind === "text") return { type: "text", value: seg.value } as Text;
        const resolved = resolve(seg.target);
        if (seg.kind === "embed") {
          if (!resolved) return { type: "text", value: `![[${seg.target}]]` } as Text;
          return {
            type: "image",
            url: `/${resolved}`,
            alt: seg.alias ?? seg.target,
            title: null,
          } as Image;
        }
        const display = seg.alias ?? seg.target;
        const url = resolved ? `/${resolved}${seg.hash ? `#${seg.hash}` : ""}` : "#";
        return {
          type: "link",
          url,
          title: resolved ? null : "Note not found",
          children: [{ type: "text", value: display }],
          data: {
            hProperties: {
              className: resolved ? ["wikilink"] : ["wikilink", "wikilink--missing"],
            },
          },
        } as Link;
      });

      parent.children.splice(index, 1, ...(newChildren as Paragraph["children"]));
      return [SKIP, index + newChildren.length];
    });
  };
};
