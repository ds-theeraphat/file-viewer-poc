// 3rd party
import { Hourglass } from "lucide-react";

// Components
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@workspace/ui/components/empty";

interface ComingSoonProps {
  title?: string;
  description?: string;
}

/** Placeholder body for a screen that isn't released yet. Fills the page the way a list's empty state does. */
export function ComingSoon({ title = "Coming soon", description = "This page isn’t available yet." }: ComingSoonProps) {
  return (
    <Empty>
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <Hourglass />
        </EmptyMedia>
        <EmptyTitle>{title}</EmptyTitle>
        <EmptyDescription>{description}</EmptyDescription>
      </EmptyHeader>
    </Empty>
  );
}
