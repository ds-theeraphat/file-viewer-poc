// Browser logger, picked by the `browser` condition of `@workspace/utils/logger` in package.json.
//
// Same options as the Node logger (logger.ts) minus the OpenTelemetry trace-id mixin:
// pino's browser build ignores `mixin`, so importing `@opentelemetry/api` here would only
// add weight. It also breaks Storybook, whose Next.js Vite plugin aliases `@opentelemetry/api`
// to Next's ncc-compiled Node copy, which reads `__dirname` on load.

import pino from "pino";
import { baseLoggerOptions } from "./logger-options";

const logger = pino(baseLoggerOptions);

export default logger;
