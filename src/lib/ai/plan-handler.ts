import { NextResponse } from "next/server";
import { assertProviderConfig } from "@/lib/ai/config";
import { ConfigurationError, PlanningError, PlanningTimeoutError } from "@/lib/ai/errors";
import { orchestratePlan, type PlanningAdapters } from "@/lib/ai/orchestrator";
import {
  PlanRequestSchema,
  type ApiErrorBody,
  type ApiErrorCode,
  type ApiErrorIssue,
} from "@/lib/planning/schemas";
import {
  extractClientIp,
  planRateLimiter,
  type SlidingWindowRateLimiter,
} from "@/lib/security/rate-limit";

const MAX_REQUEST_BODY_BYTES = 32 * 1024;

function errorResponse(
  status: number,
  code: ApiErrorCode,
  message: string,
  requestId: string,
  issues?: ApiErrorIssue[],
  extraHeaders?: Record<string, string>,
): NextResponse<ApiErrorBody> {
  return NextResponse.json(
    {
      error: {
        code,
        message,
        requestId,
        ...(issues && issues.length > 0 ? { issues } : {}),
      },
    },
    {
      status,
      headers: {
        "Cache-Control": "no-store",
        ...extraHeaders,
      },
    },
  );
}

export interface PlanRouteDeps {
  adapters?: PlanningAdapters;
  rateLimiter?: SlidingWindowRateLimiter;
  timeoutMs?: number;
  checkConfig?: () => void;
}

export function createPlanPostHandler(deps: PlanRouteDeps = {}) {
  const rateLimiter = deps.rateLimiter ?? planRateLimiter;
  const checkConfig = deps.checkConfig ?? assertProviderConfig;

  return async function handlePost(request: Request): Promise<NextResponse> {
    const requestId = crypto.randomUUID();

    // 1. Rate limiting
    const clientIp = extractClientIp(request.headers);
    const rate = rateLimiter.check(clientIp);
    if (!rate.allowed) {
      return errorResponse(
        429,
        "RATE_LIMITED",
        "Too many planning requests. Please wait a moment and try again.",
        requestId,
        undefined,
        { "Retry-After": String(rate.retryAfterSeconds) },
      );
    }

    // 2. Content-Type check
    const contentType = request.headers.get("content-type")?.toLowerCase() ?? "";
    if (!contentType.includes("application/json")) {
      return errorResponse(
        400,
        "INVALID_REQUEST",
        "Content-Type must be application/json.",
        requestId,
      );
    }

    // 3. Body size guard
    const contentLengthHeader = request.headers.get("content-length");
    if (contentLengthHeader) {
      const declaredBytes = Number(contentLengthHeader);
      if (Number.isFinite(declaredBytes) && declaredBytes > MAX_REQUEST_BODY_BYTES) {
        return errorResponse(
          400,
          "INVALID_REQUEST",
          "Request body exceeds the 32 KB limit.",
          requestId,
        );
      }
    }

    let rawBody: string;
    try {
      rawBody = await request.text();
    } catch {
      return errorResponse(400, "INVALID_REQUEST", "Unable to read request body.", requestId);
    }

    if (Buffer.byteLength(rawBody, "utf8") > MAX_REQUEST_BODY_BYTES) {
      return errorResponse(
        400,
        "INVALID_REQUEST",
        "Request body exceeds the 32 KB limit.",
        requestId,
      );
    }

    // 4. JSON parse
    let parsedJson: unknown;
    try {
      parsedJson = JSON.parse(rawBody);
    } catch {
      return errorResponse(400, "INVALID_REQUEST", "Malformed JSON request body.", requestId);
    }

    // 5. Request schema validation before any provider check/call
    const validation = PlanRequestSchema.safeParse(parsedJson);
    if (!validation.success) {
      const issues: ApiErrorIssue[] = validation.error.issues.map((issue) => ({
        path: issue.path.length > 0 ? issue.path.join(".") : "request",
        message: issue.message,
      }));
      return errorResponse(
        400,
        "INVALID_REQUEST",
        "Please correct the highlighted fields.",
        requestId,
        issues,
      );
    }

    // 6. Configuration check before starting orchestration
    try {
      if (!deps.adapters) {
        checkConfig();
      } else if (deps.checkConfig) {
        deps.checkConfig();
      }
    } catch (err) {
      const message =
        err instanceof ConfigurationError
          ? err.message
          : "Server AI provider configuration is incomplete.";
      return errorResponse(503, "CONFIGURATION_ERROR", message, requestId);
    }

    // 7. Sequential multi-agent orchestration
    try {
      const result = await orchestratePlan({
        request: validation.data,
        adapters: deps.adapters,
        timeoutMs: deps.timeoutMs,
        requestId,
      });

      return NextResponse.json(result, {
        status: 200,
        headers: {
          "Cache-Control": "no-store",
        },
      });
    } catch (err) {
      if (err instanceof ConfigurationError) {
        return errorResponse(503, "CONFIGURATION_ERROR", err.message, requestId);
      }
      if (err instanceof PlanningTimeoutError) {
        return errorResponse(
          504,
          "PLANNING_TIMEOUT",
          "Planning timed out before completing all stages. Please try again.",
          requestId,
        );
      }
      if (err instanceof PlanningError) {
        return errorResponse(
          502,
          "PLANNING_FAILED",
          "Could not generate a validated event plan. Please try again.",
          requestId,
        );
      }

      console.error(JSON.stringify({ event: "unexpected_error", requestId }));
      return errorResponse(
        500,
        "INTERNAL_ERROR",
        "An unexpected server error occurred.",
        requestId,
      );
    }
  };
}
