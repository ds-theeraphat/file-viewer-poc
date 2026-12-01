// Options shared by the Node logger (logger.ts) and the browser logger (logger.browser.ts).

import type pino from "pino";
import { serializers } from "./serializers.ts";

// Define the environment
const isDevelopment = process.env.NODE_ENV === "development";

// Log level: dev defaults to debug, prod to info. Override with LOG_LEVEL env var.
const DEFAULT_LOG_LEVEL = isDevelopment ? "debug" : "info";
const LOG_LEVEL = (process.env.LOG_LEVEL || DEFAULT_LOG_LEVEL) as pino.LevelWithSilent;

export const baseLoggerOptions: pino.LoggerOptions = {
  // Use custom serializers for specific log properties
  serializers,

  // Set the minimum log level
  level: LOG_LEVEL,

  // For development, use pino-pretty to make logs human-readable
  // In production, `transport` should be disabled or configured for a log service
  transport: isDevelopment
    ? {
        target: "pino-pretty",
        options: {
          colorize: true,
          // You can further customize the message format for a better dev experience
          // messageFormat: `{msg}`,
        },
      }
    : undefined, // In production, don't use a transport, let pino output raw JSON
};
