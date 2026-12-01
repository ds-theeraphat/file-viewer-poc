// src/utils/logger.ts
//
// Node.js logger (server components, route handlers, SSR). Browser bundles resolve
// `@workspace/utils/logger` to logger.browser.ts instead, through the `browser`
// condition in package.json: keep both files exporting the same default logger.

import { isSpanContextValid, trace, TraceFlags } from "@opentelemetry/api";
import pino from "pino";
import { baseLoggerOptions } from "./logger-options.ts";

const logger = pino({
  ...baseLoggerOptions,

  // Each line logged inside a traced request carries its trace and span ids.
  // Grafana's Loki data source links a log line to its Tempo trace through `TraceID`.
  // No-op when no tracer is running (the active span context is then invalid), and for a span
  // that is not sampled (probes, static assets): no trace reaches Tempo for those, so an id
  // would only be a dead link.
  mixin() {
    const spanContext = trace.getActiveSpan()?.spanContext();
    return spanContext && isSpanContextValid(spanContext) && (spanContext.traceFlags & TraceFlags.SAMPLED) !== 0
      ? { TraceID: spanContext.traceId, SpanID: spanContext.spanId }
      : {};
  },
});

export default logger;
