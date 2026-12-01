import type { ReactNode } from "react";

import { cn } from "@workspace/ui/lib/utils";

/** The strip of controls above every viewer, so all formats line up the same way. */
export function ViewerToolbar({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div
      role="toolbar"
      className={cn("bg-background flex h-9 shrink-0 items-center gap-1 border-b px-2", className)}
    >
      {children}
    </div>
  );
}

export function ToolbarSpacer() {
  return <div className="flex-1" />;
}
