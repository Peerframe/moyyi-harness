import { expect, it, vi } from "vitest";
import type { ModelRequest } from "../../contracts/index.ts";
import { createDeepSeekClient, deepSeekProfile } from "../../plugins/provider-deepseek/index.ts";
import { createKimiClient, kimiProfile } from "../../plugins/provider-kimi/index.ts";
import { guardModelClient, guardSend, type ModelDispatch } from "./model-dispatch.ts";

it.each([
  [deepSeekProfile, createDeepSeekClient],
  [kimiProfile, createKimiClient],
] as const)(
  "observes the transport only after successful encoding ($0.origin.provider)",
  async (profile, create) => {
    const dispatch = vi.fn<ModelDispatch>(() => true);
    const send = vi.fn(async () => {
      throw Error("Synthetic failure");
    });
    const client = guardModelClient(
      create(guardSend(send, "transport", dispatch, 3)),
      dispatch,
      "transport",
      3,
    );
    const attempt = async (messages: ModelRequest["messages"]) => {
      const stream = client.stream(
        {
          origin: profile.origin,
          system: [],
          messages,
          maxOutputTokens: 256,
          tools: [{ name: "read", description: "read", inputSchema: { type: "object" } }],
        },
        new AbortController().signal,
      );
      return (await stream[Symbol.asyncIterator]().next()).value;
    };
    const text = [{ type: "text" as const, text: "test" }];
    expect(
      await attempt([{ role: "assistant", content: text, stopReason: "interrupted" }]),
    ).toMatchObject({ type: "error", error: { kind: "invalid_request" } });
    expect(send).not.toHaveBeenCalled();
    expect(dispatch).toHaveBeenCalledExactlyOnceWith("transport", 3, "check");
    expect(await attempt([{ role: "user", content: text }])).toMatchObject({
      type: "error",
      error: { kind: "network" },
    });
    expect(dispatch).toHaveBeenLastCalledWith("transport", 3, "send");
    expect(send).toHaveBeenCalledTimes(1);
  },
);
