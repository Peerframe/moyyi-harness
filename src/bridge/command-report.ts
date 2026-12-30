import { parseStrictJson, type ToolCallPart, type ToolResultPart } from "../contracts/index.ts";

// A positive grammar for a single execution request. Any additional instructions,
// quotation, file context or handoff outside these forms leave the normal loop intact.
const run =
  /^(?:(?:请|麻烦)?(?:帮我)?(?:执行|运行)(?:一下)?(?:(?:以下|下面|这|下列)(?:的|这)?(?:一?条|个)?)?(?:命令|指令)?|(?:please )?(?:run|execute)(?: (?:this|the following)(?: command)?)?)$/iu;
const report =
  /^(?:(?:并|然后|最后|再)?(?:简单|简短|简要)?(?:说明|描述|报告|汇报|告诉我|返回)(?:一下)?(?:执行|运行)?(?:结果|输出|退出码)|(?:and |then )?(?:briefly )?(?:report|return|summarize)(?: the)? (?:result|output|exit code))$/iu;

export function requestedCommand(input: string): string | undefined {
  // The window preserves an explicit leading address in the model-visible message.
  const lines = input
    .trimStart()
    .replace(/^@Harness[ \t]+/iu, "")
    .split(/\r?\n/u);
  while (lines.at(-1) === "") lines.pop();
  const first = lines.shift()?.trim();
  if (!first) return;
  const inline = lines.length === 0 ? /^([^'"\x60]+)\x60([^\x60]+)\x60[。.]?$/u.exec(first) : null;
  const header = (inline?.[1] ?? first)
    .trim()
    .replace(/[.:：。]$/u, "")
    .trim();
  if (header.length > 256) return;
  const clauses = header.split(/\s*[,，。]\s*|\s+(?=and |then )|(?=并)/iu);
  if (!run.test(clauses[0] ?? "") || clauses.length > 2) return;
  if (clauses.length === 2 && !report.test(clauses[1] ?? "")) return;
  const literal =
    inline?.[2] ??
    (lines.length === 1
      ? lines[0]
      : lines.length === 3 &&
          /^\x60{3}(?:sh|shell|bash|zsh)?$/u.test(lines[0] ?? "") &&
          lines[2] === "\x60\x60\x60"
        ? lines[1]
        : undefined);
  if (!literal?.trim()) return;
  return literal;
}

// Keep the catalog identical across literal commands. The user's text stays in
// the user message, never interpolated into instructions or schema metadata.
export function singleCommand(command: string | undefined, workspace: string) {
  if (!command) return;
  return {
    name: "shell",
    instruction:
      "One foreground call at the workspace root. Copy the user's command exactly into command. The receipt supplies exit code and output. Do not add flags, wrappers, output markers or checks.",
    correction:
      "No calls ran. Submit one foreground shell call with the exact command from the user message, without additions. Omit cwd for the workspace root.",
    accepts: (call: ToolCallPart) => matchesCommand(command, workspace, call),
    completed: (call: ToolCallPart, result: ToolResultPart) =>
      completedCommand(command, workspace, call, result),
  };
}

function matchesCommand(command: string, workspace: string, call: ToolCallPart): boolean {
  if (call.name !== "shell") return false;
  try {
    const args = parseStrictJson(call.rawArguments, 64 * 1024) as Record<string, unknown>;
    return (
      args.command === command &&
      (args.cwd === undefined || args.cwd === "." || args.cwd === workspace) &&
      (args.background === undefined || args.background === false)
    );
  } catch {
    return false;
  }
}

export function completedCommand(
  command: string | undefined,
  workspace: string,
  call: ToolCallPart,
  result: ToolResultPart,
): boolean {
  const part = result.content[0];
  if (
    !command ||
    !matchesCommand(command, workspace, call) ||
    result.callId !== call.callId ||
    result.status !== "succeeded" ||
    result.content.length !== 1 ||
    part?.type !== "text"
  )
    return false;
  try {
    const receipt = JSON.parse(part.text);
    return (
      receipt.termination === "exited" &&
      receipt.exitCode === 0 &&
      typeof receipt.output === "string" &&
      receipt.truncated === false
    );
  } catch {
    return false;
  }
}
