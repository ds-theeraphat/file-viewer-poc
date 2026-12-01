import React from "react";

// Libs
import { cn } from "@workspace/ui/lib/utils";

interface SectionLabelProps extends React.ComponentProps<"h3"> {
  /** `dt` for a label and value pair; a heading tag only when the label names a group in the outline. */
  as?: "h3" | "h4" | "dt" | "p" | "div";
}

/** A small uppercase label above a group or a value: `text-xs font-medium uppercase tracking-wider`, muted. */
export function SectionLabel({ as: Comp = "h3", className, ...props }: SectionLabelProps) {
  return (
    <Comp
      data-slot="section-label"
      className={cn("text-muted-foreground text-xs font-medium tracking-wider uppercase", className)}
      {...props}
    />
  );
}
