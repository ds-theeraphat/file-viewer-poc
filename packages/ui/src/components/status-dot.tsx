"use client"

import type { BadgeVariant } from "@workspace/ui/components/badge"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@workspace/ui/components/tooltip"
import { STATUS_COLOR_CLASS } from "@workspace/ui/lib/status-color"
import { cn } from "@workspace/ui/lib/utils"

/** A compact status: a coloured dot with the label in a tooltip and as its accessible name. */
function StatusDot({
  variant,
  label,
  className,
}: {
  variant?: BadgeVariant
  label: string
  className?: string
}) {
  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <span role="img" aria-label={label} className="inline-flex items-center justify-center p-1.5">
            <span
              className={cn(
                "size-2.5 rounded-full bg-current",
                (variant && STATUS_COLOR_CLASS[variant]) ?? "text-muted-foreground",
                className
              )}
            />
          </span>
        </TooltipTrigger>
        <TooltipContent>{label}</TooltipContent>
      </Tooltip>
    </TooltipProvider>
  )
}

export { StatusDot }
