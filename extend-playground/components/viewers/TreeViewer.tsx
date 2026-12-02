"use client";

import { useMemo, useState } from "react";
import { ChevronDown, ChevronRight } from "lucide-react";
import type { FileEntry } from "@/lib/file-types";

type TreeNode = {
  label: string;
  /** Leaf value, or a short summary such as "[40]" for containers. */
  value?: string;
  type: "object" | "array" | "string" | "number" | "boolean" | "null" | "element" | "attr" | "text";
  children?: TreeNode[];
};

function fromJson(label: string, v: unknown): TreeNode {
  if (Array.isArray(v)) return { label, type: "array", value: `[${v.length}]`, children: v.map((x, i) => fromJson(String(i), x)) };
  if (v === null) return { label, type: "null", value: "null" };
  if (typeof v === "object") {
    const entries = Object.entries(v as Record<string, unknown>);
    return { label, type: "object", value: `{${entries.length}}`, children: entries.map(([k, x]) => fromJson(k, x)) };
  }
  if (typeof v === "string") return { label, type: "string", value: JSON.stringify(v) };
  return { label, type: typeof v === "number" ? "number" : "boolean", value: String(v) };
}

function fromXml(el: Element): TreeNode {
  const attrs: TreeNode[] = Array.from(el.attributes, (a) => ({ label: `@${a.name}`, type: "attr", value: JSON.stringify(a.value) }));
  const kids: TreeNode[] = [];
  for (const node of Array.from(el.childNodes)) {
    if (node.nodeType === Node.ELEMENT_NODE) kids.push(fromXml(node as Element));
    else if (node.nodeType === Node.TEXT_NODE || node.nodeType === Node.CDATA_SECTION_NODE) {
      const t = node.textContent?.trim();
      if (t) kids.push({ label: "#text", type: "text", value: t });
    }
  }
  // <Name>Supplier Ltd</Name> reads better as a single leaf.
  if (!attrs.length && kids.length === 1 && kids[0]!.type === "text") return { label: el.tagName, type: "element", value: kids[0]!.value };
  const children = [...attrs, ...kids];
  return { label: el.tagName, type: "element", value: children.length ? undefined : "(empty)", children: children.length ? children : undefined };
}

function parse(entry: FileEntry): TreeNode {
  const text = entry.text ?? "";
  if (entry.kind === "json") return fromJson("root", JSON.parse(text));
  const doc = new DOMParser().parseFromString(text, "application/xml");
  const err = doc.querySelector("parsererror");
  if (err) throw new Error(err.textContent?.split("\n")[0] ?? "Invalid XML");
  return fromXml(doc.documentElement);
}

function TreeItem({ node, depth, openDepth }: { node: TreeNode; depth: number; openDepth: number }) {
  const [open, setOpen] = useState(depth < openDepth);
  const hasKids = !!node.children?.length;
  return (
    <li>
      <div className="tree-row" onClick={() => hasKids && setOpen((o) => !o)}>
        <span className="twisty">{hasKids ? open ? <ChevronDown size={13} /> : <ChevronRight size={13} /> : null}</span>
        <span className={`tree-key t-${node.type}`}>{node.label}</span>
        {node.value !== undefined && (
          <span className={`tree-val v-${node.type}`}>
            {hasKids ? " " : ": "}
            {node.value}
          </span>
        )}
      </div>
      {hasKids && open && (
        <ul>
          {node.children!.map((c, i) => (
            <TreeItem key={i} node={c} depth={depth + 1} openDepth={openDepth} />
          ))}
        </ul>
      )}
    </li>
  );
}

/** Collapsible tree for JSON and XML. */
export default function TreeViewer({ entry }: { entry: FileEntry }) {
  // Changing `generation` remounts the tree so every node re-reads `openDepth`.
  const [view, setView] = useState({ openDepth: 2, generation: 0 });
  const result = useMemo(() => {
    try {
      return { root: parse(entry) };
    } catch (err) {
      return { error: (err as Error).message };
    }
  }, [entry]);

  return (
    <div className="viewer">
      <div className="subbar">
        <button onClick={() => setView((v) => ({ openDepth: Infinity, generation: v.generation + 1 }))}>Expand all</button>
        <button onClick={() => setView((v) => ({ openDepth: 1, generation: v.generation + 1 }))}>Collapse all</button>
        <span className="muted">Click a row to open or close it</span>
      </div>
      <div className="viewer-scroll">
        {"error" in result ? (
          <div className="note error">Cannot build tree: {result.error}</div>
        ) : (
          <ul className="tree" key={view.generation}>
            <TreeItem node={result.root!} depth={0} openDepth={view.openDepth} />
          </ul>
        )}
      </div>
    </div>
  );
}
