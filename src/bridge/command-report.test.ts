import { describe, expect, it } from "vitest";
import type { ToolCallId, ToolCallPart, ToolResultPart } from "../contracts/index.ts";
import { completedCommand, requestedCommand, singleCommand } from "./command-report.ts";

describe("single-command request", () => {
  it.each([
    "@Harness 请执行这条命令。\ngit status",
    "请运行下面这条命令，最后简短说明结果。\ngit status",
    "帮我执行以下命令并返回退出码：\ngit status",
    "Run the following command and report the result.\r\n```sh\r\ngit status\r\n```",
    "Please execute `git status`.",
  ])("recognizes %s", (text) => {
    expect(requestedCommand(text)).toBe("git status");
  });
  it.each([
    "@Harness @Other run\ngit status",
    "run a check\ngit status",
    "运行以下命令，再检查输出文件。\ngit status",
    "Run this command:\ngit status\nverify the tree",
    "执行\ngit status\ngit diff",
    "反馈：请运行\ngit status",
    "运行",
    "run\n```\ngit status\ngit diff\n```",
  ])("leaves tools available for %s", (text) => {
    expect(requestedCommand(text)).toBeUndefined();
  });
});

it("preserves terminal escaped spaces in a literal command", () => {
  expect(requestedCommand("Run:\r\nprintf x\\ \r\n")).toBe("printf x\\ ");
});
const command = "echo 'a b'";
const callId = "one" as ToolCallId;
const call: ToolCallPart = {
  type: "tool_call",
  callId,
  providerCallId: "one",
  providerItemId: null,
  name: "shell",
  rawArguments: JSON.stringify({ command }),
  argumentsSource: "verbatim",
};
const receipt = { termination: "exited", exitCode: 0, output: "", truncated: false };
const result: ToolResultPart = {
  type: "tool_result",
  callId,
  status: "succeeded",
  content: [{ type: "text", text: JSON.stringify(receipt) }],
};
function done(args: Partial<ToolCallPart>, out: Partial<ToolResultPart> = {}) {
  return completedCommand(command, "/work", { ...call, ...args }, { ...result, ...out });
}
it("binds a single command without embedding it or the root in the tool description", () => {
  const policy = singleCommand(command, "/work");
  expect(policy?.accepts(call)).toBe(true);
  expect(policy?.instruction).toBe(singleCommand("pwd", "/elsewhere")?.instruction);
  expect(
    policy?.accepts({ ...call, rawArguments: '{"command":"pwd","command":"echo \'a b\'"}' }),
  ).toBe(false);
  for (const change of [
    { command: "echo  'a b'" },
    { command: `${command}; echo $?` },
    { cwd: "child" },
    { background: true },
  ]) {
    expect(policy?.accepts({ ...call, rawArguments: JSON.stringify({ command, ...change }) })).toBe(
      false,
    );
  }
});
it("requires the same foreground shell command in the workspace", () => {
  for (const cwd of [undefined, ".", "/work"])
    expect(done({ rawArguments: JSON.stringify({ command, cwd }) })).toBe(true);
  for (const change of [{ cwd: "child" }, { command: `${command} && pwd` }, { background: true }])
    expect(done({ rawArguments: JSON.stringify({ command, ...change }) })).toBe(false);
  expect(done({ name: "other" })).toBe(false);
  expect(done({ rawArguments: "invalid" })).toBe(false);
});
it("requires an intact success receipt for that call", () => {
  for (const change of [
    { termination: "timed_out" },
    { exitCode: 1 },
    { truncated: true },
    { output: null },
  ]) {
    expect(
      done({}, { content: [{ type: "text", text: JSON.stringify({ ...receipt, ...change }) }] }),
    ).toBe(false);
  }
  expect(done({}, { content: [{ type: "text", text: "invalid" }] })).toBe(false);
  expect(done({}, { content: [...result.content, ...result.content] })).toBe(false);
  expect(done({}, { status: "failed" })).toBe(false);
  expect(done({}, { callId: "other" as ToolCallId })).toBe(false);
});
