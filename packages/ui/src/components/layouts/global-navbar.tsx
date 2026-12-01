import React from "react";

// Libs
import { cn } from "@workspace/ui/lib/utils";

// Components
import { Badge } from "@workspace/ui/components/badge";
import { Tooltip, TooltipContent, TooltipTrigger } from "@workspace/ui/components/tooltip";

export const NAVBAR_SIZE = "45px";

// Production is muted on purpose: colour means "somewhere other than production".
const ENVIRONMENT_CONFIG = {
  development: { label: "DEV", title: "Development", className: "border-success text-success" },
  test: { label: "TEST", title: "Testing", className: "border-ring text-ring" },
  staging: { label: "STAGING", title: "Staging", className: "border-warning text-warning" },
  production: { label: "PROD", title: "Production", className: "border-border text-muted-foreground" },
} as const;

// An unrecognized value is shown verbatim — a mis-baked env var must not read as "PROD".
function resolveEnvironment(environment: string) {
  return (
    ENVIRONMENT_CONFIG[environment as keyof typeof ENVIRONMENT_CONFIG] ?? {
      label: environment.toUpperCase().slice(0, 10),
      title: environment,
      className: "border-warning text-warning",
    }
  );
}

/** Short label (`DEV`, `TEST`, …) for tab titles; `undefined` for production or an unset value. */
export function getEnvironmentLabel(environment?: string): string | undefined {
  if (!environment || environment === "production") return undefined;
  return resolveEnvironment(environment).label;
}

/** Needs a `TooltipProvider` ancestor. */
export function EnvironmentBadge({ environment, appVersion }: { environment?: string; appVersion?: string }) {
  if (!environment) return null;

  const { label, className } = resolveEnvironment(environment);

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        {/* tabIndex: a Badge is a plain span, so the tooltip is otherwise unreachable by keyboard. */}
        <Badge
          tabIndex={0}
          variant="outline"
          className={cn("rounded-sm px-1.5 py-0 text-[10px] font-semibold tracking-wider", className)}
        >
          {label}
        </Badge>
      </TooltipTrigger>

      <TooltipContent side="bottom" sideOffset={6} className="flex-col gap-0 text-center">
        <p className="font-medium">v{appVersion || "undefined"}</p>
      </TooltipContent>
    </Tooltip>
  );
}

interface GlobalNavbarProps {
  leftChildren?: React.ReactNode;
  middleChildren?: React.ReactNode;
  rightChildren?: React.ReactNode;
  /** The signed-in user's profile menu (avatar + dropdown). Always rendered rightmost, after
   * `rightChildren` — a dedicated slot so every app gets it for free instead of re-wiring it
   * into `rightChildren` (and risking forgetting it, as apps/admin once did). */
  userProfileMenu?: React.ReactNode;
}

export function GlobalNavbar({ leftChildren, middleChildren, rightChildren, userProfileMenu }: GlobalNavbarProps) {
  return (
    <nav
      className={cn(
        "bg-sidebar border-b",
        "fixed inset-0 left-0 top-0 z-20 w-full",
        "flex items-center justify-between gap-2 pr-4",
      )}
      style={{
        height: NAVBAR_SIZE,
      }}
    >
      {/* Left child — sized to its content. A `flex-1` basis-zero slot capped it at a fraction
          of the navbar, which crushed the children together once there were more than two. */}
      <div className="flex min-w-0 items-center justify-start gap-2">{leftChildren}</div>
      {/* Center child */}
      <div className="flex min-w-0 flex-1 items-center justify-center">{middleChildren}</div>
      {/* Right child + user profile menu */}
      <div className="flex shrink-0 items-center justify-end gap-2">
        {rightChildren}
        {userProfileMenu}
      </div>
    </nav>
  );
}
