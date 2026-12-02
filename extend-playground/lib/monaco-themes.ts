import type * as Monaco from "monaco-editor";

/**
 * Editor themes. The first four ship with Monaco; the rest are ports of VS Code's built-in
 * color themes (Microsoft, MIT), registered with `monaco.editor.defineTheme()`.
 *
 * VS Code themes target TextMate scopes and Monaco uses Monarch tokens, so syntax colors are
 * mapped onto Monaco's token names: close to VS Code, not identical. The hex values were
 * written from memory, not copied from the VS Code theme files.
 */

type Palette = {
  base: Monaco.editor.BuiltinTheme;
  bg: string;
  fg: string;
  lineHighlight: string;
  selection: string;
  lineNumber: string;
  comment: string;
  keyword: string;
  control?: string;
  string: string;
  number: string;
  type: string;
  func: string;
  variable: string;
  tag: string;
  attr: string;
  key?: string;
  regexp?: string;
  delimiter?: string;
  italicComments?: boolean;
};

const PALETTES: Record<string, { label: string; palette: Palette }> = {
  "vscode-dark-modern": {
    label: "Dark Modern",
    palette: {
      base: "vs-dark", bg: "#1F1F1F", fg: "#CCCCCC", lineHighlight: "#282828", selection: "#264F78",
      lineNumber: "#6E7681", comment: "#6A9955", keyword: "#569CD6", control: "#C586C0", string: "#CE9178",
      number: "#B5CEA8", type: "#4EC9B0", func: "#DCDCAA", variable: "#9CDCFE", tag: "#569CD6",
      attr: "#9CDCFE", regexp: "#D16969", delimiter: "#D4D4D4",
    },
  },
  "vscode-light-modern": {
    label: "Light Modern",
    palette: {
      base: "vs", bg: "#FFFFFF", fg: "#3B3B3B", lineHighlight: "#F3F3F3", selection: "#ADD6FF",
      lineNumber: "#6E7681", comment: "#008000", keyword: "#0000FF", control: "#AF00DB", string: "#A31515",
      number: "#098658", type: "#267F99", func: "#795E26", variable: "#001080", tag: "#800000",
      attr: "#E50000", key: "#0451A5", regexp: "#811F3F",
    },
  },
  "vscode-monokai": {
    label: "Monokai",
    palette: {
      base: "vs-dark", bg: "#272822", fg: "#F8F8F2", lineHighlight: "#3E3D32", selection: "#49483E",
      lineNumber: "#90908A", comment: "#88846F", keyword: "#F92672", string: "#E6DB74", number: "#AE81FF",
      type: "#66D9EF", func: "#A6E22E", variable: "#F8F8F2", tag: "#F92672", attr: "#A6E22E", key: "#66D9EF",
    },
  },
  "vscode-solarized-dark": {
    label: "Solarized Dark",
    palette: {
      base: "vs-dark", bg: "#002B36", fg: "#93A1A1", lineHighlight: "#073642", selection: "#274642",
      lineNumber: "#586E75", comment: "#586E75", keyword: "#859900", string: "#2AA198", number: "#D33682",
      type: "#B58900", func: "#268BD2", variable: "#268BD2", tag: "#268BD2", attr: "#93A1A1",
      regexp: "#DC322F", italicComments: true,
    },
  },
  "vscode-solarized-light": {
    label: "Solarized Light",
    palette: {
      base: "vs", bg: "#FDF6E3", fg: "#657B83", lineHighlight: "#EEE8D5", selection: "#EEE8D5",
      lineNumber: "#93A1A1", comment: "#93A1A1", keyword: "#859900", string: "#2AA198", number: "#D33682",
      type: "#B58900", func: "#268BD2", variable: "#268BD2", tag: "#268BD2", attr: "#93A1A1",
      regexp: "#DC322F", italicComments: true,
    },
  },
  "vscode-abyss": {
    label: "Abyss",
    palette: {
      base: "vs-dark", bg: "#000C18", fg: "#6688CC", lineHighlight: "#082050", selection: "#770811",
      lineNumber: "#406385", comment: "#384887", keyword: "#225588", string: "#22AA44", number: "#F280D0",
      type: "#9966B8", func: "#DDBB88", variable: "#2277FF", tag: "#225588", attr: "#DDBB88",
    },
  },
  "vscode-quiet-light": {
    label: "Quiet Light",
    palette: {
      base: "vs", bg: "#F5F5F5", fg: "#333333", lineHighlight: "#E4F6D4", selection: "#C9D0D9",
      lineNumber: "#AAAAAA", comment: "#AAAAAA", keyword: "#4B83CD", string: "#448C27", number: "#AB6526",
      type: "#7A3E9D", func: "#AA3731", variable: "#7A3E9D", tag: "#4B83CD", attr: "#8190A0",
      italicComments: true,
    },
  },
  "vscode-kimbie-dark": {
    label: "Kimbie Dark",
    palette: {
      base: "vs-dark", bg: "#221A0F", fg: "#D3AF86", lineHighlight: "#5E452B", selection: "#84613D",
      lineNumber: "#7C6448", comment: "#A57A4C", keyword: "#98676A", string: "#889B4A", number: "#F79A32",
      type: "#F06431", func: "#8AB1B0", variable: "#DC3958", tag: "#DC3958", attr: "#F79A32",
    },
  },
  "vscode-tomorrow-night-blue": {
    label: "Tomorrow Night Blue",
    palette: {
      base: "vs-dark", bg: "#002451", fg: "#FFFFFF", lineHighlight: "#00346E", selection: "#003F8E",
      lineNumber: "#7285B7", comment: "#7285B7", keyword: "#EBBBFF", string: "#D1F1A9", number: "#FFC58F",
      type: "#FFEEAD", func: "#BBDAFF", variable: "#FF9DA4", tag: "#FF9DA4", attr: "#FFC58F",
    },
  },
};

/** Monaco theme data from a palette, mapped onto Monarch token names (incl. the EDIFACT tokenizer's). */
function toThemeData(p: Palette): Monaco.editor.IStandaloneThemeData {
  const rule = (token: string, color: string, fontStyle?: string): Monaco.editor.ITokenThemeRule => ({
    token,
    foreground: color.replace("#", ""),
    ...(fontStyle ? { fontStyle } : {}),
  });
  const delimiter = p.delimiter ?? p.fg;
  return {
    base: p.base,
    inherit: true,
    rules: [
      rule("", p.fg),
      rule("comment", p.comment, p.italicComments ? "italic" : undefined),
      rule("keyword", p.keyword),
      rule("keyword.control", p.control ?? p.keyword),
      rule("string", p.string),
      rule("string.escape", p.regexp ?? p.number),
      rule("number", p.number),
      rule("type", p.type),
      rule("type.identifier", p.type),
      rule("predefined", p.func),
      rule("variable", p.variable),
      rule("variable.predefined", p.variable),
      rule("tag", p.tag),
      rule("metatag", p.tag),
      rule("attribute.name", p.attr),
      rule("attribute.value", p.string),
      rule("string.key.json", p.key ?? p.variable),
      rule("string.value.json", p.string),
      rule("regexp", p.regexp ?? p.string),
      rule("delimiter", delimiter),
      rule("delimiter.bracket", delimiter),
      rule("operator", delimiter),
      rule("operators", delimiter),
    ],
    colors: {
      "editor.background": p.bg,
      "editor.foreground": p.fg,
      "editor.lineHighlightBackground": p.lineHighlight,
      "editor.selectionBackground": p.selection,
      "editorLineNumber.foreground": p.lineNumber,
      "editorLineNumber.activeForeground": p.fg,
      "editorCursor.foreground": p.fg,
    },
  };
}

/** Register the VS Code ports with Monaco. Safe to call more than once. */
export function registerThemes(monaco: typeof Monaco) {
  for (const [id, { palette }] of Object.entries(PALETTES)) {
    monaco.editor.defineTheme(id, toThemeData(palette));
  }
}

export type EditorTheme = { id: string; label: string; dark: boolean; group: "Monaco" | "VS Code" };

/** Every selectable editor theme. "auto" (follow the app's light/dark) is handled by the viewer. */
export const EDITOR_THEMES: EditorTheme[] = [
  { id: "vs", label: "Visual Studio Light", dark: false, group: "Monaco" },
  { id: "vs-dark", label: "Visual Studio Dark", dark: true, group: "Monaco" },
  { id: "hc-light", label: "High Contrast Light", dark: false, group: "Monaco" },
  { id: "hc-black", label: "High Contrast Dark", dark: true, group: "Monaco" },
  ...Object.entries(PALETTES).map(([id, { label, palette }]) => ({
    id,
    label,
    dark: palette.base !== "vs" && palette.base !== "hc-light",
    group: "VS Code" as const,
  })),
];

/** Name used by the D:\ playground's FileViewer. */
export const THEMES = EDITOR_THEMES;
