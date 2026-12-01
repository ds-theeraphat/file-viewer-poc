import React from "react";

// Libs
import { cn } from "@workspace/ui/lib/utils";

/** IDs, codes, URNs and technical values: `font-mono text-xs`. Colour and weight go in `className`. */
export function Code({ className, ...props }: React.ComponentProps<"code">) {
  return <code data-slot="code" className={cn("font-mono text-xs", className)} {...props} />;
}
