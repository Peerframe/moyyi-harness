import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, it, onTestFinished } from "vitest";
import { UNKNOWN_USAGE } from "../contracts/index.ts";
import { Bridge, bridgeStatus } from "./index.ts";
import { BRIDGE_PROTOCOL, type BridgeMessage, type WindowMessage } from "./protocol.ts";

type Done = Extract<BridgeMessage, { type: "done" }>;
function windowHost(source: string) {
  const home = mkdtempSync(join(tmpdir(), "moyyi-window-test-"));
  const workspace = join(home, "workspace");
  mkdirSync(workspace);
  writeFileSync(join(home, "host.mjs"), source);
  const events: BridgeMessage[] = [];
  let finished = Promise.withResolvers<Done>();
  const bridge = new Bridge(home, (event) => {
    events.push(event);
    if (event.type === "done") finished.resolve(event);
  });
  onTestFinished(async () => {
    await bridge.close();
    rmSync(home, { recursive: true, force: true });
  });
  async function run(message: WindowMessage) {
    finished = Promise.withResolvers<Done>();
    await bridge.receive(message);
    return finished.promise;
  }
  return {
    home,
    events,
    start: (remaining = 8, text = "hello") =>
      run({ type: "start", permission: "view", workspace, text, remaining }),
    say: (text: string) => run({ type: "say", text }),
    replies: () => events.flatMap((event) => (event.type === "text" ? [event.text] : [])),
  };
}

// Echo what the real runtime offered, including the last-answer constraint.
const scripted = `
const origin = {provider:"test",model:"test"};
const profile = {
  origin, contextWindowTokens:100000, maxOutputTokens:512, parallelToolCalls:true,
  reasoning:"none",promptCache:"none",editFormat:"search_replace"
};
async function* stream(request) {
  const text = !request.tools.length ? "PRIVATE_SUMMARY" :
    JSON.stringify(request.messages).includes("PRIVATE_SUMMARY") ? "after compaction" :
    request.toolChoice ?? request.tools.map(t=>t.name).join(",");
  yield {type:"part_completed",index:0,part:{type:"text",text}};
  yield {type:"completed",stopReason:"end_turn",providerStopReason:null,
    usage:{...${JSON.stringify(UNKNOWN_USAGE)},status:"final",inputTokens:10,outputTokens:2}};
}
export default {
  model:origin,
  plugins:[{plugin:{name:"test-provider",apiVersion:1,setup(host) {
    host.registerModelProvider({id:origin.provider,models:[profile],createClient:()=>({stream})});
  }}}]
};
`;

it("offers only view tools and keeps the last authorized send answer-only across runs", async () => {
  const b = windowHost(scripted);
  expect(await b.start(2)).toMatchObject({ outcome: "completed" });
  expect(b.replies()).toEqual(["list,read,read_document,read_tool_output,search,todo_write"]);
  expect(await b.say("second")).toMatchObject({ outcome: "completed", heard: 1 });
  expect(await b.say("third")).toMatchObject({
    outcome: "failed",
    code: "limit",
    detail: "model_requests",
    heard: 2,
  });
  expect(b.events.filter((m) => m.type === "dispatch")).toHaveLength(2);
  expect(b.replies().at(-1)).toBe("none");
});

it.each([
  { limit: 6, requests: 4, answer: "after compaction" },
  { limit: 3, requests: 3, answer: "none" },
])(
  "meters private compaction only when it leaves room to answer (limit $limit)",
  async ({ limit, requests, answer }) => {
    const b = windowHost(scripted);
    // Cross 70% of the test profile with two inputs that fit the per-message byte ceiling.
    expect((await b.start(limit, "a".repeat(36000))).outcome).toBe("completed");
    expect((await b.say("b".repeat(36000))).outcome).toBe("completed");
    expect((await b.say("continue")).outcome).toBe("completed");
    expect(b.replies()).toHaveLength(3);
    expect(b.replies().at(-1)).toBe(answer);
    expect(b.events.filter((m) => m.type === "block")).toHaveLength(3);
    expect(b.events.filter((m) => m.type === "usage").at(-1)).toMatchObject({
      attempts: requests,
      requests,
      inputTokens: requests * 10,
      outputTokens: requests * 2,
    });
  },
);

const deepseek = 'model:{provider:"deepseek",model:"deepseek-flash"}';
it.each([
  "subagents:true",
  "workspaceWrites:{roots:[]}",
  "workspaceProcesses:{roots:[]}",
  "policy:{}",
  "mcp:{servers:[{}]}",
])("rejects conflicting %s during both status and start", async (option) => {
  const b = windowHost(`export default {${deepseek},${option}};`);
  expect(await bridgeStatus(b.home)).toEqual({
    protocol: BRIDGE_PROTOCOL,
    ready: false,
    reason: "invalid",
  });
  expect(await b.start()).toMatchObject({ outcome: "failed", code: "setup" });
  expect(b.events).toHaveLength(1);
  expect(await b.say("queued after rejection")).toMatchObject({
    outcome: "failed",
    code: "setup",
    heard: 1,
  });
  expect(b.events.filter((m) => m.type === "dispatch")).toHaveLength(0);
});

it.each([0, 1])(
  "distinguishes DeepSeek local rejection from HTTP failure with missing usage (%i sends)",
  async (requests) => {
    const b = windowHost(`export default {${deepseek}, deepseek:{
    getApiKey:()=>"${requests ? "fixture" : ""}", fetch:async()=>new Response(null,{status:401})
  }};`);
    expect(await b.start()).toMatchObject({ outcome: "failed", code: "auth" });
    expect(b.events.filter((m) => m.type === "dispatch")).toHaveLength(requests);
    expect(b.events.find((m) => m.type === "usage")).toMatchObject({
      source: "http",
      attempts: 1,
      requests,
      unknownRequests: requests,
      inputTokens: null,
      outputTokens: null,
    });
  },
);

it("does not repeat a window dispatch after the transport loses its response", async () => {
  const b = windowHost(
    `export default {${deepseek},deepseek:{getApiKey:()=>"fixture",fetch:async()=>{throw new Error("lost")}}}`,
  );
  expect(await b.start()).toMatchObject({ outcome: "failed" });
  expect(b.events.filter((m) => m.type === "dispatch")).toHaveLength(1);
  expect(b.events.find((m) => m.type === "usage")).toMatchObject({
    requests: 1,
    unknownRequests: 1,
  });
  await b.say("a queued instruction");
  expect(b.events.filter((m) => m.type === "dispatch")).toHaveLength(1);
});
