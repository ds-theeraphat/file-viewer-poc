import logger from "./logger";

// Headers and bodies carry tokens and PII; outside development only url/method/status are logged.
const LOG_PAYLOADS = process.env.NEXT_PUBLIC_HSB_ENVIRONMENT === "development";

// Default: info (visible in both dev and prod).
// Override with NEXT_PUBLIC_API_LOG_LEVEL (e.g. debug for more detail).
const API_LOG_LEVEL = (process.env.NEXT_PUBLIC_API_LOG_LEVEL || "info") as "debug" | "info" | "warn" | "error";

/** The slice of a hey-api request that gets logged. */
export interface LoggedRequestOptions {
  url?: string;
  method?: string;
  headers?: Iterable<[string, string]>;
}

/**
 * Structural shape of a hey-api client — declared here so this module stays free of
 * any generated SDK. Every generated client (auth, exchange, platform) satisfies it.
 */
export interface LoggableClient {
  interceptors: {
    request: { use(fn: (options: LoggedRequestOptions) => void): unknown };
    response: { use(fn: (response: Response, options: LoggedRequestOptions) => Promise<Response>): unknown };
    error: {
      use(
        fn: (error: unknown, response: Response | undefined, options: LoggedRequestOptions) => Promise<unknown>,
      ): unknown;
    };
  };
}

/** Attaches request/response/error logging to a hey-api client. Returns the same client. */
export function attachRequestLogging<T extends LoggableClient>(client: T): T {
  /**
   * Log a non-JSON body through the `body` FIELD, never by string concatenation. Pino
   * serializers apply to object fields only, so `"..." + bodyText` slips past
   * bodySerializer and its LOG_BODY_TRUNCATE_LIMIT — which is how a 20KB Keycloak login
   * page once landed in a single `msg` at info level, 76 times over.
   */
  const logTextBody = async (response: Response, options: LoggedRequestOptions, contentType: string | null) => {
    try {
      const bodyText = await response.clone().text();

      // HTML where JSON was expected means the call was redirected to a login page, i.e.
      // it carried no valid bearer token (see packages/auth/src/token.ts). Report the
      // cause instead of dumping the page.
      if (contentType?.includes("text/html")) {
        logger.warn(
          { url: options.url, status: response.status, bodyLength: bodyText.length },
          "[Hey-API] Got HTML instead of JSON — the request was redirected to a login page, so it carried no valid bearer token",
        );
        return;
      }

      if (LOG_PAYLOADS) logger[API_LOG_LEVEL]({ url: options.url, body: bodyText }, "[Hey-API] Response body (text)");
    } catch (textError) {
      logger.error(textError, "[Hey-API] Failed to read body as text: ");
    }
  };

  client.interceptors.request.use((options) => {
    logger[API_LOG_LEVEL](
      {
        url: options.url,
        method: options.method,
        ...(LOG_PAYLOADS && { headers: Object.fromEntries(options.headers || []) }),
      },
      "[Hey-API] Request",
    );
  });

  client.interceptors.response.use(async (response, options) => {
    const contentType = response.headers.get("content-type");
    const contentLength = response.headers.get("content-length");

    const shouldAttemptJsonParse =
      LOG_PAYLOADS &&
      contentType?.includes("application/json") &&
      (contentLength === null || parseInt(contentLength) > 0);

    if (shouldAttemptJsonParse) {
      const jsonClone = response.clone();
      try {
        const bodyJson = await jsonClone.json();
        logger[API_LOG_LEVEL](
          {
            url: options.url,
            body: bodyJson,
            message: "[Hey-API] Response body (JSON)",
          },
          "[Hey-API] Response",
        );
      } catch (jsonError) {
        logger.warn(jsonError, "[Hey-API] Failed to parse JSON body: ");
        await logTextBody(response, options, contentType);
      }
    } else {
      // For non-JSON responses, or empty JSON ones
      const isTextType = contentType?.startsWith("text/") || contentType?.includes("xml");
      if (isTextType && (contentLength === null || parseInt(contentLength) > 0)) {
        await logTextBody(response, options, contentType);
      } else if (response.status >= 400 && parseInt(contentLength || "0") === 0) {
        logger[API_LOG_LEVEL](`[Hey-API] Status ${response.status} response with empty body for: ${options.url}`);
      }
    }

    logger[API_LOG_LEVEL](`[Hey-API] Response Status: ${response.status} ${response.statusText} for ${options.url}`);

    return response;
  });

  client.interceptors.error.use(async (error: unknown, response, options) => {
    // The thrown value alone is often useless: the generated client parses the error body and,
    // when that body is empty, throws "" — which its own `finalError || {}` coercion turns
    // into a bare `{}`, losing the status. The status and URL only survive on `response`, so
    // log them alongside rather than relying on the error object carrying anything.
    logger.error(
      {
        status: response?.status,
        statusText: response?.statusText,
        url: response?.url ?? options?.url,
        ...(LOG_PAYLOADS && { error }),
      },
      "[Hey-API] Error in request: ",
    );
    return error;
  });

  return client;
}
