// Components
import { Button } from "@workspace/ui/components/button";
import { ChevronLeftCircle } from "lucide-react";

type NotFoundViewProps = {
  /** Where "Go home" navigates. */
  homeHref?: string;
};

/** Shared 404 UI for `app/not-found.tsx` across apps. */
export function NotFoundView({ homeHref = "/" }: NotFoundViewProps) {
  return (
    <div className="bg-background text-foreground flex min-h-svh flex-col items-center justify-center p-6">
      <h1 className="mb-4 text-4xl font-bold">
        <span className="text-primary">404</span> Not Found
      </h1>
      <p className="text-muted-foreground mb-8 text-xl">
        Sorry, we can&apos;t find the page or the resource you&apos;re looking for.
      </p>
      <Button asChild>
        <a href={homeHref}>
          <ChevronLeftCircle className="size-4" />
          Go home
        </a>
      </Button>
    </div>
  );
}
