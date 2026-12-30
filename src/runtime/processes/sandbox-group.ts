import { type ChildProcessByStdio, spawn } from "node:child_process";
import { readFileSync } from "node:fs";
import type { Readable } from "node:stream";
import type { NativeSandboxPlan } from "./sandbox.ts";

const MAX_INFO_BYTES = 4_096;

/** Every process one sandboxed command can still have running. */
export interface SandboxGroup {
  readonly child: ChildProcessByStdio<null, Readable, Readable>;
  signal(name: NodeJS.Signals): void;
  /** True once none of them can run any more. Latches, so a recycled ID is never signalled. */
  gone(): boolean;
}

/**
 * Starts a sandboxed command in its own process group.
 *
 * Bubblewrap's `--new-session` moves the command out of that group. Stopping only the launcher
 * relies on `--die-with-parent`, which the sandbox arms at the end of its own setup: a launcher
 * stopped before that leaves the command running with its workspace access. The launcher reports
 * the PID of the namespace init before it lets setup continue, so stop that process as well. The
 * kernel ends the rest of the namespace with it (ADR 0070).
 */
export function spawnSandboxGroup(plan: NativeSandboxPlan, cwd: string): SandboxGroup {
  const bubblewrap = plan.backend === "bubblewrap";
  const child = spawn(plan.command, [...(bubblewrap ? ["--info-fd", "3"] : []), ...plan.args], {
    cwd,
    env: { ...plan.env },
    detached: true,
    stdio: ["ignore", "pipe", "pipe", ...(bubblewrap ? ["pipe" as const] : [])],
  }) as ChildProcessByStdio<null, Readable, Readable>;
  let init: { readonly pid: number; readonly start: string } | undefined;
  let signalled = false;
  let latched = false;
  let informed = !bubblewrap;

  const initRunning = () => {
    if (!init) return false;
    const now = namespaceInit(init.pid);
    return now?.running === true && now.start === init.start;
  };
  const killInit = () => {
    // Checked just before the signal; this narrows a PID-reuse race, it is not a pidfd.
    if (!init || !initRunning()) return;
    try {
      process.kill(init.pid, "SIGKILL");
    } catch {
      // Only gone() establishes the result.
    }
  };

  const info = child.stdio[3] as Readable | null | undefined;
  if (info) {
    let text = "";
    info.setEncoding("utf8");
    info.on("data", (chunk: string) => {
      if (text.length <= MAX_INFO_BYTES) text += chunk;
    });
    // Incomplete information means the launcher ended before releasing setup. The init is then
    // still a member of the original group.
    info.once("end", () => {
      informed = true;
      const pid = childPid(text);
      const found = pid === undefined || pid === child.pid ? undefined : namespaceInit(pid);
      if (pid === undefined || !found) return;
      init = { pid, start: found.start };
      if (signalled) killInit();
    });
    info.once("error", () => {
      informed = true;
    });
  }

  return {
    child,
    signal: (name) => {
      if (latched || !child.pid || child.pid < 2 || child.pid === process.pid) return;
      signalled = true;
      try {
        process.kill(-child.pid, name);
      } catch {
        // A group can disappear or become unsignalable while the child exits. An error is not
        // evidence either of success or of a live group.
      }
      killInit();
    },
    gone: () => {
      if (latched || !child.pid) return true;
      try {
        process.kill(-child.pid, 0);
        return false;
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code !== "ESRCH") return false;
      }
      if (!informed || initRunning()) return false;
      latched = true;
      return true;
    },
  };
}

function childPid(text: string): number | undefined {
  if (text.length > MAX_INFO_BYTES) return undefined;
  try {
    const pid = (JSON.parse(text) as Record<string, unknown> | null)?.["child-pid"];
    return Number.isSafeInteger(pid) && (pid as number) > 1 ? (pid as number) : undefined;
  } catch {
    return undefined;
  }
}

/** Identity of a namespace init, or undefined when this PID is not one. */
function namespaceInit(pid: number): { start: string; running: boolean } | undefined {
  try {
    const stat = readFileSync(`/proc/${pid}/stat`, "utf8");
    const fields = stat.slice(stat.lastIndexOf(")") + 2).split(" ");
    const status = readFileSync(`/proc/${pid}/status`, "utf8");
    const ids = /^NSpid:\s+(.+)$/mu.exec(status)?.[1]?.trim().split(/\s+/u) ?? [];
    const start = fields[19];
    if (ids.length < 2 || ids.at(-1) !== "1" || !start) return undefined;
    // An init becomes a zombie only after the kernel has ended the rest of its namespace.
    return { start, running: fields[0] !== "Z" && fields[0] !== "X" };
  } catch {
    return undefined;
  }
}
