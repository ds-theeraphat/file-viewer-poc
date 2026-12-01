"use client";

import { useMemo, useState } from "react";
import { Braces, WrapText } from "lucide-react";

import { CopyButton } from "@workspace/ui/components/copy-button";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select";
import { Toggle } from "@workspace/ui/components/toggle";

import { canPrettyPrint, prettyPrint } from "../lib/pretty";
import { CodeEditor } from "../monaco/code-editor";
import { EDITOR_THEMES } from "../monaco/themes";
import { ToolbarSpacer, ViewerToolbar } from "./viewer-toolbar";

export type TextViewerProps = {
  /** Stable id for the file; used as the Monaco model URI. */
  fileId: string;
  text: string;
  language: string;
  edi: boolean;
  /** The app's resolved color scheme; the "auto" editor theme follows it. */
  appearance: "light" | "dark";
};

const AUTO = "auto";

/** Text, JSON, XML and EDI in Monaco. Read-only: this is a viewer. */
export function TextViewer({ fileId, text, language, edi, appearance }: TextViewerProps) {
  const prettyAvailable = canPrettyPrint(language, edi);
  const [pretty, setPretty] = useState(prettyAvailable);
  const [wrap, setWrap] = useState(false);
  const [themeChoice, setThemeChoice] = useState(AUTO);

  const shown = useMemo(
    () => (pretty && prettyAvailable ? prettyPrint(text, language, edi) : text),
    [pretty, prettyAvailable, text, language, edi],
  );
  const theme = themeChoice === AUTO ? (appearance === "dark" ? "vs-dark" : "vs") : themeChoice;

  return (
    <div className="flex h-full min-h-0 flex-col">
      <ViewerToolbar>
        {prettyAvailable && (
          <Toggle size="sm" pressed={pretty} onPressedChange={setPretty} aria-label="Pretty print">
            <Braces aria-hidden /> Pretty
          </Toggle>
        )}
        <Toggle size="sm" pressed={wrap} onPressedChange={setWrap} aria-label="Wrap lines">
          <WrapText aria-hidden /> Wrap
        </Toggle>
        <ToolbarSpacer />
        <Select value={themeChoice} onValueChange={setThemeChoice}>
          <SelectTrigger size="sm" aria-label="Editor theme">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={AUTO}>Auto (follow app)</SelectItem>
            {(["Monaco", "VS Code"] as const).map((group) => (
              <SelectGroup key={group}>
                <SelectLabel>{group}</SelectLabel>
                {EDITOR_THEMES.filter((t) => t.group === group).map((t) => (
                  <SelectItem key={t.id} value={t.id}>
                    {t.label}
                  </SelectItem>
                ))}
              </SelectGroup>
            ))}
          </SelectContent>
        </Select>
        <CopyButton value={shown} label="Copy content" />
      </ViewerToolbar>
      <div className="min-h-0 flex-1">
        <CodeEditor
          path={`file:///${encodeURIComponent(fileId)}`}
          value={shown}
          language={language}
          theme={theme}
          wordWrap={wrap}
        />
      </div>
    </div>
  );
}
