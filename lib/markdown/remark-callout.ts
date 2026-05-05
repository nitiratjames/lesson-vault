import type { Plugin } from "unified";
import type { Root, Blockquote, Paragraph, Text } from "mdast";
import { visit } from "unist-util-visit";

const CALLOUT_RE = /^\[!(\w+)\](-|\+)?\s*(.*)$/;

const ALLOWED = new Set([
  "note",
  "info",
  "tip",
  "important",
  "warning",
  "caution",
  "danger",
  "success",
  "question",
  "example",
  "abstract",
  "summary",
  "todo",
  "quote",
]);

export const remarkCallout: Plugin<[], Root> = () => (tree) => {
  visit(tree, "blockquote", (node: Blockquote) => {
    const first = node.children[0];
    if (!first || first.type !== "paragraph") return;
    const firstChild = (first as Paragraph).children[0];
    if (!firstChild || firstChild.type !== "text") return;

    const lines = (firstChild as Text).value.split("\n");
    const match = lines[0].match(CALLOUT_RE);
    if (!match) return;

    const rawType = match[1].toLowerCase();
    const type = ALLOWED.has(rawType) ? rawType : "note";
    const fold = match[2] ?? null;
    const titleText = match[3]?.trim() ?? "";

    const remainingFirstLine = lines.slice(1).join("\n");
    if (remainingFirstLine) {
      (firstChild as Text).value = remainingFirstLine;
    } else {
      (first as Paragraph).children.shift();
      if ((first as Paragraph).children.length === 0) {
        node.children.shift();
      }
    }

    const titleNode: Paragraph = {
      type: "paragraph",
      data: { hProperties: { className: ["callout-title"] } },
      children: [{ type: "text", value: titleText || capitalize(type) }],
    };

    node.data = {
      hName: "div",
      hProperties: {
        className: ["callout", `callout--${type}`],
        "data-callout": type,
        "data-fold": fold ?? undefined,
      },
    };
    node.children.unshift(titleNode);
  });
};

function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}
