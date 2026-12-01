import React from "react";

// Libs
import { cn } from "@workspace/ui/lib/utils";

/** The line under the page title: `text-sm text-muted-foreground`. `PageHeader` renders it. */
export function PageDescription({ className, ...props }: React.ComponentProps<"p">) {
  return <p data-slot="page-description" className={cn("text-muted-foreground text-sm", className)} {...props} />;
}
