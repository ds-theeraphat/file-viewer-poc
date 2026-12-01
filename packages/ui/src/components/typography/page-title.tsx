import React from "react";

// Libs
import { cn } from "@workspace/ui/lib/utils";

/** The page's single `h1`: `text-2xl font-semibold tracking-tight`. `PageHeader` renders it; use it directly only where `PageHeader` doesn't fit. */
export function PageTitle({ className, ...props }: React.ComponentProps<"h1">) {
  return <h1 data-slot="page-title" className={cn("text-2xl font-semibold tracking-tight", className)} {...props} />;
}
