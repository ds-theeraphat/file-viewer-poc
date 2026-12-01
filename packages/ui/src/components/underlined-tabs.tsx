import * as React from "react";
import { Tabs as TabsPrimitive } from "radix-ui";
import { cn } from "@workspace/ui/lib/utils";

const UnderlinedTabs = TabsPrimitive.Root;

const UnderlinedTabsList = React.forwardRef<
  React.ComponentRef<typeof TabsPrimitive.List>,
  React.ComponentPropsWithoutRef<typeof TabsPrimitive.List>
>(({ className, ...props }, ref) => (
  <TabsPrimitive.List
    ref={ref}
    className={cn("mb-3 inline-flex h-8 items-center justify-start gap-4", className)}
    {...props}
  />
));
UnderlinedTabsList.displayName = TabsPrimitive.List.displayName;

const UnderlinedTabsTrigger = React.forwardRef<
  React.ComponentRef<typeof TabsPrimitive.Trigger>,
  React.ComponentPropsWithoutRef<typeof TabsPrimitive.Trigger>
>(({ className, ...props }, ref) => (
  <TabsPrimitive.Trigger
    ref={ref}
    className={cn(
      "ring-offset-background focus-visible:ring-ring relative inline-flex cursor-pointer items-center justify-center whitespace-nowrap px-1 py-1 text-sm font-medium transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50",
      "text-foreground/50 data-[state=active]:text-foreground group data-[state=active]:opacity-100",
      "after:bg-primary after:absolute after:bottom-[-14px] after:h-[2px] after:w-full after:scale-x-0 after:transition-transform after:duration-300 data-[state=active]:after:scale-x-100",
      className,
    )}
    {...props}
  >
    {props.children}
  </TabsPrimitive.Trigger>
));
UnderlinedTabsTrigger.displayName = TabsPrimitive.Trigger.displayName;

const UnderlinedTabsContent = React.forwardRef<
  React.ComponentRef<typeof TabsPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof TabsPrimitive.Content>
>(({ className, ...props }, ref) => (
  <TabsPrimitive.Content
    ref={ref}
    className={cn(
      "ring-offset-background focus-visible:ring-ring mt-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2",
      className,
    )}
    {...props}
  />
));
UnderlinedTabsContent.displayName = TabsPrimitive.Content.displayName;

export { UnderlinedTabs, UnderlinedTabsList, UnderlinedTabsTrigger, UnderlinedTabsContent };
