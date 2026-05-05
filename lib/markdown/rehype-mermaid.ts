import type { Plugin } from "unified";
import type { Root, Element, Text } from "hast";
import { visit } from "unist-util-visit";

export const rehypeMermaid: Plugin<[], Root> = () => (tree) => {
  visit(tree, "element", (node: Element, index, parent) => {
    if (!parent || index === undefined) return;
    if (node.tagName !== "pre") return;
    const inner = node.children.find((c): c is Element => c.type === "element");
    if (!inner || inner.tagName !== "code") return;
    const className = inner.properties?.className;
    const classList = Array.isArray(className) ? className : [];
    if (!classList.includes("language-mermaid")) return;

    const text = inner.children
      .filter((c): c is Text => c.type === "text")
      .map((c) => c.value)
      .join("");

    const replacement: Element = {
      type: "element",
      tagName: "pre",
      properties: {
        className: ["mermaid"],
        "data-mermaid": "true",
      },
      children: [{ type: "text", value: text }],
    };
    parent.children.splice(index, 1, replacement);
  });
};
