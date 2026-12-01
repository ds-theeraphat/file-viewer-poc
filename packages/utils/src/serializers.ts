// src/utils/serializers.ts

import type { LoggerOptions } from "pino";

// Define a type for the serialized body to make the output clear
interface SerializedBody {
  summary: string;
  length: number;
  // We can add other properties for a small sample of the body if needed
  start?: string;
  end?: string;
}

/**
 * A custom Pino serializer for large JSON bodies.
 * It truncates the body and provides a summary for cleaner logs.
 * @param body The object or string to be serialized.
 * @returns A SerializedBody object or the original body if it's small.
 */
export function bodySerializer(body: unknown): unknown | SerializedBody {
  if (body === null || body === undefined) {
    return "empty";
  }

  const TRUNCATE_LIMIT = parseInt(process.env.LOG_BODY_TRUNCATE_LIMIT || "2000", 10);

  // Convert the body to a string to check its length
  const bodyString = typeof body === "string" ? body : JSON.stringify(body);

  if (bodyString.length > TRUNCATE_LIMIT) {
    // Truncate the string and return a summary object
    const start = bodyString.substring(0, TRUNCATE_LIMIT / 2);
    const end = bodyString.substring(bodyString.length - TRUNCATE_LIMIT / 2);

    return {
      summary: `JSON body too large to display. Truncated from ${bodyString.length} chars.`,
      length: bodyString.length,
      start: start,
      end: end,
    };
  }

  // Return the body object so pino-pretty formats it nicely with indentation
  if (typeof body === "string") {
    try {
      return JSON.parse(body);
    } catch {
      return body;
    }
  }
  return body;
}

// You can create a Serializers object to pass to your logger configuration
export const serializers: LoggerOptions["serializers"] = {
  body: bodySerializer,
};
