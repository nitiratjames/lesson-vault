"use client";

import { useEffect, useRef } from "react";
import cytoscape, { type Core, type ElementDefinition } from "cytoscape";
import type { GraphData } from "@/lib/notes/graph";

type Props = {
  data: GraphData;
};

function readToken(token: string, fallback: string): string {
  if (typeof window === "undefined") return fallback;
  const v = getComputedStyle(document.documentElement).getPropertyValue(token).trim();
  return v || fallback;
}

export function GraphCanvas({ data }: Props) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!ref.current) return;
    if (data.nodes.length === 0) return;

    const accent = readToken("--color-accent", "#b04030");
    const ink = readToken("--color-ink", "#222");
    const inkFaint = readToken("--color-ink-faint", "#aaa");
    const rule = readToken("--color-rule", "#ddd");
    const surface = readToken("--color-surface-raised", "#fff");

    const elements: ElementDefinition[] = [
      ...data.nodes.map((n) => ({
        data: {
          id: n.id,
          label: n.label,
          weight: Math.max(1, n.weight),
        },
      })),
      ...data.edges.map((e, i) => ({
        data: {
          id: `e${i}`,
          source: e.source,
          target: e.target,
        },
      })),
    ];

    const cy: Core = cytoscape({
      container: ref.current,
      elements,
      wheelSensitivity: 0.25,
      style: [
        {
          selector: "node",
          style: {
            "background-color": surface,
            "border-color": rule,
            "border-width": 1,
            label: "data(label)",
            color: ink,
            "font-family":
              "var(--font-serif), ui-serif, Georgia, serif",
            "font-size": "11px",
            "text-valign": "bottom",
            "text-margin-y": 6,
            "text-wrap": "ellipsis",
            "text-max-width": "120px",
            width: "mapData(weight, 0, 10, 14, 36)",
            height: "mapData(weight, 0, 10, 14, 36)",
            "transition-property": "background-color, border-color, border-width",
            "transition-duration": 180,
          } as cytoscape.Css.Node,
        },
        {
          selector: "node:selected",
          style: {
            "background-color": accent,
            "border-color": accent,
            "border-width": 2,
            color: accent,
          } as cytoscape.Css.Node,
        },
        {
          selector: "node.hover",
          style: {
            "border-color": accent,
            "border-width": 2,
          } as cytoscape.Css.Node,
        },
        {
          selector: "node.dim",
          style: {
            opacity: 0.18,
          } as cytoscape.Css.Node,
        },
        {
          selector: "edge",
          style: {
            "curve-style": "bezier",
            width: 1,
            "line-color": rule,
            "target-arrow-color": inkFaint,
            "target-arrow-shape": "triangle",
            "arrow-scale": 0.8,
            opacity: 0.55,
            "transition-property": "line-color, opacity, width",
            "transition-duration": 180,
          } as cytoscape.Css.Edge,
        },
        {
          selector: "edge.hl",
          style: {
            "line-color": accent,
            "target-arrow-color": accent,
            width: 1.6,
            opacity: 1,
          } as cytoscape.Css.Edge,
        },
        {
          selector: "edge.dim",
          style: {
            opacity: 0.06,
          } as cytoscape.Css.Edge,
        },
      ],
      layout: {
        name: "cose",
        animate: false,
        nodeRepulsion: () => 8000,
        idealEdgeLength: () => 90,
        nodeOverlap: 12,
        gravity: 0.15,
        numIter: 1500,
        fit: true,
        padding: 40,
      } as cytoscape.LayoutOptions,
    });

    cy.on("mouseover", "node", (e) => {
      const node = e.target;
      cy.elements().addClass("dim");
      const neigh = node.closedNeighborhood();
      neigh.removeClass("dim");
      node.addClass("hover");
      neigh.connectedEdges().addClass("hl");
      ref.current!.style.cursor = "pointer";
    });

    cy.on("mouseout", "node", () => {
      cy.elements().removeClass("dim hover hl");
      ref.current!.style.cursor = "";
    });

    cy.on("tap", "node", (e) => {
      const slug = e.target.id();
      window.location.href = `/${slug}`;
    });

    return () => {
      cy.destroy();
    };
  }, [data]);

  if (data.nodes.length === 0) {
    return (
      <div className="grid place-items-center rounded-md border border-dashed border-[color:var(--color-rule)] py-32 text-center">
        <p className="font-serif text-2xl text-[color:var(--color-ink-muted)]">
          The graph is empty.
        </p>
        <p className="mt-2 text-sm text-[color:var(--color-ink-faint)]">
          Add notes that link to each other with{" "}
          <code className="rounded bg-[color:var(--color-surface)] px-1.5 py-0.5 font-mono text-xs">
            [[wikilinks]]
          </code>
          .
        </p>
      </div>
    );
  }

  return (
    <div
      ref={ref}
      className="h-[70vh] w-full rounded-md border border-[color:var(--color-rule)] bg-[color:var(--color-surface)]"
    />
  );
}
