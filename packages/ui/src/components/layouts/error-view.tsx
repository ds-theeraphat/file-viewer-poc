"use client";

// React
import { useEffect, useState } from "react";

// Utils
import { getErrorTraceId } from "@workspace/utils/trace-id";
import logger from "@workspace/utils/logger";

// Components
import { Button } from "@workspace/ui/components/button";
import { Card, CardContent } from "@workspace/ui/components/card";
import { RotateCcw, Copy, Check, House } from "lucide-react";

// Sandbox only: serves the real server error for a digest (Next redacts it in builds); see @workspace/utils/server-error-detail.
const ERROR_DETAIL_PATH = "/dev-tools/error-detail";

type ErrorViewProps = {
  error: Error & { digest?: string };
  /** Provided by Next's error boundaries; re-renders the boundary's children. */
  retry?: () => void;
  /** Where the error was caught, for the log line and the report. */
  boundary: "error.tsx" | "global-error.tsx";
  /** App name shown in the heading, e.g. "admin console", "exchange". */
  appName: string;
  appVersion: string;
  appEnvironment: string;
  /** Where "Go back to Home" navigates. */
  homeHref?: string;
};

/** Shared error UI for both `app/error.tsx` and `app/global-error.tsx` across apps. */
export function ErrorView({ error, retry, boundary, appName, appVersion, appEnvironment, homeHref = "/" }: ErrorViewProps) {
  const [copied, setCopied] = useState(false);
  const [serverError, setServerError] = useState<{ message: string; stack?: string; path: string } | null>(null);

  useEffect(() => {
    logger.error(error, `Caught by ${boundary}:`);
  }, [error, boundary]);

  useEffect(() => {
    if (appEnvironment !== "development" || !error?.digest) return;

    fetch(`${ERROR_DETAIL_PATH}/${error.digest}`)
      .then((res) => (res.ok ? res.json() : null))
      .then(setServerError)
      .catch((fetchError) => logger.error(fetchError, "Failed to load server error detail:"));
  }, [appEnvironment, error?.digest]);

  const errorCode = serverError?.message || error?.digest || error?.message || "Unknown error";
  const stackTrace = serverError?.stack || error?.stack || "No stack trace available";
  const traceId = getErrorTraceId(error);

  const errorReport = [
    `Error: ${errorCode}`,
    ...(serverError ? [`Path: ${serverError.path}`] : []),
    ...(error?.digest ? [`Digest: ${error.digest}`] : []),
    ...(traceId ? [`Trace ID: ${traceId}`] : []),
    `Boundary: ${boundary}`,
    `Version: ${appVersion}`,
    `Environment: ${appEnvironment}`,
    "",
    "Stack trace:",
    stackTrace,
  ].join("\n");

  const handleCopyErrorReport = async () => {
    try {
      await navigator.clipboard.writeText(errorReport);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (copyError) {
      logger.error(copyError, "Failed to copy error report:");
    }
  };

  return (
    <div className="bg-background flex min-h-svh flex-col items-center justify-center p-6">
      <div className="w-full max-w-3xl space-y-6">
        <div className="space-y-2">
          <h1 className="text-destructive text-2xl font-semibold">Something went wrong</h1>
          <p className="text-muted-foreground text-sm">
            The {appName} could not load this page. Try again, and share the report below with the platform team if it
            keeps happening.
          </p>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row">
          {retry && (
            <Button onClick={() => retry()}>
              <RotateCcw className="size-4" />
              Try again
            </Button>
          )}
          <Button variant="outline" asChild>
            <a href={homeHref}>
              <House className="size-4" />
              Go back to Home
            </a>
          </Button>
        </div>

        <div className="space-y-2">
          <h2 className="text-muted-foreground text-sm font-medium">Error report</h2>
          <Card>
            <CardContent className="space-y-3">
              <div className="space-y-1">
                <div className="flex items-start justify-between gap-2">
                  <p className="mb-0 text-sm">
                    <span className="font-medium">Error:</span> {errorCode}
                  </p>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={handleCopyErrorReport}
                    className="size-8 shrink-0 p-0"
                    title="Copy error report"
                  >
                    {copied ? <Check className="text-success size-4" /> : <Copy className="size-4" />}
                  </Button>
                </div>
                {serverError && (
                  <p className="text-sm">
                    <span className="font-medium">Path:</span> {serverError.path}
                  </p>
                )}
                {traceId && (
                  <p className="text-sm">
                    <span className="font-medium">Trace ID:</span> <span className="font-mono">{traceId}</span>
                  </p>
                )}
                <p className="text-sm">
                  <span className="font-medium">Version:</span> {appVersion}
                </p>
                <p className="text-sm">
                  <span className="font-medium">Environment:</span> {appEnvironment}
                </p>
              </div>
              <div className="border-t pt-2">
                <p className="mb-2 text-sm font-medium">Stack trace</p>
                <pre className="bg-muted text-foreground max-h-64 overflow-auto whitespace-pre-wrap break-words rounded-md p-3 font-mono text-xs">
                  {stackTrace}
                </pre>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
