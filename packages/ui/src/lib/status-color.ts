import type { BadgeVariant } from "@workspace/ui/components/badge"

// Full class names so Tailwind can see them; keys are the status variants of Badge.
export const STATUS_COLOR_CLASS: Partial<Record<BadgeVariant, string>> = {
  success: "text-success",
  warning: "text-warning",
  processing: "text-processing",
  pending: "text-pending",
  cancelled: "text-cancelled",
  error: "text-error",
  destructive: "text-error",
}
