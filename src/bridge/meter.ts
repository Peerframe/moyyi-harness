import type { Usage } from "../contracts/index.ts";
import type { DispatchSource, ModelDispatch } from "../runtime/providers/model-dispatch.ts";

type Counters = Omit<Usage, "status">;
export interface BridgeUsage extends Counters {
  /** The observed boundary. Neither fetch nor a custom client proves a provider charge. */
  readonly source: DispatchSource | null;
  readonly requests: number;
  /** One per recorded attempt, including local rejections before dispatch. */
  readonly attempts: number;
  /** Dispatched requests with no reported usage (including pending requests). */
  readonly unknownRequests: number;
  readonly partialRequests: number;
}

const keys = [
  "inputTokens",
  "outputTokens",
  "cacheReadTokens",
  "cacheWriteTokens",
  "reasoningTokens",
] as const;

/** One sequential window turn. Only terminal entries settle usage, never streaming deltas. */
export class RequestMeter {
  readonly #onDispatch: ((count: number) => void) | undefined;
  #exhausted = false;
  #attempts = 0;
  #requests = 0;
  #reported = 0;
  #partial = 0;
  #source: DispatchSource | null = null;
  readonly #known: { -readonly [K in keyof Counters]: Counters[K] } = {
    inputTokens: null,
    outputTokens: null,
    cacheReadTokens: null,
    cacheWriteTokens: null,
    reasoningTokens: null,
  };

  constructor(onDispatch?: (count: number) => void) {
    this.#onDispatch = onDispatch;
  }

  get exhausted() {
    return this.#exhausted;
  }

  readonly dispatch: ModelDispatch = (source, limit, phase) => {
    this.#source = source;
    if (this.#requests >= limit) {
      this.#exhausted = true;
      return false;
    }
    if (phase === "send") {
      // Reserve before yielding to another caller. A rejected send remains counted.
      this.#requests++;
      this.#onDispatch?.(this.#requests);
    }
    return true;
  };

  record(usage: Usage): BridgeUsage {
    this.#attempts++;
    if (usage.status !== "unknown") {
      this.#reported++;
      if (usage.status === "partial") this.#partial++;
      for (const key of keys) {
        const value = usage[key];
        if (value !== null) this.#known[key] = (this.#known[key] ?? 0) + value;
      }
    }
    return this.snapshot();
  }

  snapshot(): BridgeUsage {
    return {
      ...this.#known,
      source: this.#source,
      requests: this.#requests,
      attempts: this.#attempts,
      unknownRequests: this.#requests - this.#reported,
      partialRequests: this.#partial,
    };
  }
}
