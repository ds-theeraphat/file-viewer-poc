import type * as Monaco from "monaco-editor";

/** A small EDIFACT / X12 tokenizer so EDI messages get highlighting. Language id: `edifact`. */
export function registerEdifact(monaco: typeof Monaco) {
  if (monaco.languages.getLanguages().some((l) => l.id === "edifact")) return;
  monaco.languages.register({ id: "edifact", extensions: [".edi", ".edifact", ".x12"] });
  monaco.languages.setMonarchTokensProvider("edifact", {
    tokenizer: {
      // "root" = expecting a segment tag; "segment" = inside a segment until its terminator.
      root: [
        [/\s+/, ""],
        [/UNA.{6}/, "keyword.control"],
        [/(UN[A-Z]|ISA|GS|GE|ST|SE|IEA)(?=[+*])/, { token: "keyword.control", next: "@segment" }],
        [/[A-Z][A-Z0-9]{1,2}(?=[+*])/, { token: "keyword", next: "@segment" }],
        [/./, { token: "string", next: "@segment" }],
      ],
      segment: [
        [/\?./, "string.escape"],
        [/['~]/, { token: "delimiter.bracket", next: "@pop" }],
        [/[+*]/, "delimiter"],
        [/[:>]/, "operators"],
        [/\d+(\.\d+)?(?=[+:'*~>]|$)/, "number"],
        [/[^+:'?*~>]+/, "string"],
      ],
    },
  });
}
