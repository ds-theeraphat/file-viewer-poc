import formatXml from "xml-formatter";

/** Whether `prettyPrint` does anything for this language. */
export function canPrettyPrint(language: string, edi: boolean): boolean {
  return edi || language === "json" || language === "xml";
}

/**
 * Pretty-print for display. Returns the input unchanged when it cannot be parsed,
 * so a broken file still shows exactly as it arrived.
 */
export function prettyPrint(value: string, language: string, edi: boolean): string {
  if (edi) return prettyEdi(value);
  try {
    if (language === "json") return JSON.stringify(JSON.parse(value), null, 2);
    if (language === "xml") return formatXml(value, { indentation: "  ", collapseContent: true });
  } catch {
    // Fall through: show the original text.
  }
  return value;
}

/**
 * One EDI segment per line. EDIFACT ends segments with `'` (or the UNA-declared terminator),
 * X12 with `~`; `?` escapes the next character in EDIFACT.
 */
export function prettyEdi(value: string): string {
  const una = /^UNA(.{6})/.exec(value);
  const terminator = una ? una[1]![5]! : value.includes("~") && !value.includes("'") ? "~" : "'";
  const release = una ? una[1]![3]! : "?";

  const segments: string[] = [];
  let current = "";
  for (let i = 0; i < value.length; i++) {
    const ch = value[i]!;
    if (ch === "\r" || ch === "\n") continue;
    if (ch === release && terminator === "'" && i + 1 < value.length) {
      current += ch + value[++i]!;
      continue;
    }
    current += ch;
    if (ch === terminator) {
      segments.push(current.trim());
      current = "";
    }
  }
  if (current.trim()) segments.push(current.trim());
  return segments.join("\n");
}
