import React from "react";

// Libs
import { cn } from "@workspace/ui/lib/utils";

interface SectionHeadingProps extends React.ComponentProps<"h2"> {
  /** Heading level comes from the page outline, never from the size you want (DESIGN.md §5). */
  as?: "h2" | "h3" | "h4";
}

/** The heading of a page section: `text-base font-semibold`. One `h1` per page comes from `PageHeader`. */
export function SectionHeading({ as: Comp = "h2", className, ...props }: SectionHeadingProps) {
  return <Comp data-slot="section-heading" className={cn("text-base font-semibold", className)} {...props} />;
}
