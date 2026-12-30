import type { ModelClient, ModelStreamEvent } from "../../contracts/index.ts";
import { UNKNOWN_USAGE } from "../../contracts/index.ts";

/** Only observe the chosen provider boundary. No request content, URLs, or headers. */
export type DispatchSource = "http" | "transport" | "client";
export type ModelDispatch = (
  source: DispatchSource,
  limit: number,
  phase: "check" | "send",
) => boolean;

async function* refused(): AsyncIterable<ModelStreamEvent> {
  yield {
    type: "error",
    error: {
      kind: "invalid_request",
      message: "Model request budget exhausted",
      partialOutput: false,
      usage: UNKNOWN_USAGE,
    },
  };
}

/** A second run in this runtime can inherit a partially consumed window allowance. */
export function guardModelClient(
  client: ModelClient,
  dispatch: ModelDispatch,
  source: DispatchSource,
  limit: number,
): ModelClient {
  return {
    stream(request, signal) {
      // Reject an exhausted allowance before credential lookup, without a network retry.
      // A custom model plugin exposes only its stream call, not its network activity.
      if (!dispatch(source, limit, source === "client" ? "send" : "check")) return refused();
      return client.stream(request, signal);
    },
  };
}

/** Recheck after any asynchronous credential lookup, immediately before the send. */
export function guardSend<A extends unknown[], T>(
  send: (...args: A) => T,
  source: "http" | "transport",
  dispatch: ModelDispatch | undefined,
  limit: number,
): (...args: A) => T {
  if (!dispatch) return send;
  return (...args) => {
    if (!dispatch(source, limit, "send")) throw Error("Model request budget exhausted");
    return send(...args);
  };
}
