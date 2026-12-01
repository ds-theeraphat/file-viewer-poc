"use client";

import * as React from "react";

import { Check, Copy } from "lucide-react";

import { Button } from "@workspace/ui/components/button";

export interface CopyButtonProps {
  /** What lands on the clipboard. */
  value: string;
  /** The accessible name, e.g. "Copy code". */
  label: string;
}

/** An icon button that copies `value` and shows a check for a moment. */
export function CopyButton({ value, label }: CopyButtonProps) {
  const [copied, setCopied] = React.useState(false);

  React.useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), 1500);
    return () => window.clearTimeout(timer);
  }, [copied]);

  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      data-copied={copied || undefined}
      // A refused write (no permission, insecure context) leaves the icon as it was: nothing was copied.
      onClick={() =>
        void navigator.clipboard
          .writeText(value)
          .then(() => setCopied(true))
          .catch(() => undefined)
      }
    >
      {copied ? <Check aria-hidden /> : <Copy aria-hidden />}
      <span className="sr-only">{label}</span>
    </Button>
  );
}
