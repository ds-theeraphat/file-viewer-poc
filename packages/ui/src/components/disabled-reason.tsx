"use client"

import * as React from "react"
import { cn } from "@workspace/ui/lib/utils"
import { Tooltip, TooltipContent, TooltipTrigger } from "@workspace/ui/components/tooltip"

/**
 * Wraps a control the caller's permissions forbid: disables it and says why on hover or focus.
 * A disabled button gets no pointer events, so the tooltip hangs off a focusable span around it.
 * Without a `reason` the child is returned unchanged.
 */
function DisabledReason({
  reason,
  className,
  children,
}: {
  reason?: string | undefined
  /** Layout of the wrapper span, e.g. `w-full` for a child that fills its cell. */
  className?: string | undefined
  children: React.ReactElement<{ disabled?: boolean }>
}) {
  if (!reason) return children

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span data-slot="disabled-reason" tabIndex={0} className={cn("inline-flex", className)}>
          {React.cloneElement(children, { disabled: true })}
        </span>
      </TooltipTrigger>
      <TooltipContent>{reason}</TooltipContent>
    </Tooltip>
  )
}

export { DisabledReason }
