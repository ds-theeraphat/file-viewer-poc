// Utils
import { cn } from "@workspace/ui/lib/utils";

/** A switcher with nothing to switch to: plain text in the navbar, not a disabled button. The transparent border matches a ghost Button's box, so the two states do not shift. */
export function SwitcherLabel({ className, ...props }: React.ComponentProps<"span">) {
  return (
    <span
      className={cn(
        "flex h-7 items-center gap-1 whitespace-nowrap border border-transparent px-2 text-xs/relaxed font-medium [&_svg:not([class*='size-'])]:size-3.5 [&_svg]:shrink-0",
        className,
      )}
      {...props}
    />
  );
}
