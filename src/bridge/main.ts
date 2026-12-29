#!/usr/bin/env node
import { readFileSync } from "node:fs";
import { createInterface } from "node:readline";
import { Bridge, bridgeHome, bridgeStatus } from "./index.ts";
import { type BridgeMessage, parseWindowMessage } from "./protocol.ts";

const usage = `moyyi-harness: the moyyi core, driven by the moyyi window.

  moyyi-harness serve      one turn over stdin/stdout, one JSON object per line
  moyyi-harness status     whether a model is configured; reads no credential
  moyyi-harness --version

Options: --home DIR  owner configuration and sessions (default ~/.moyyi-harness)
`;

async function main(argv: readonly string[]): Promise<number> {
  const at = argv.indexOf("--home");
  const home = at < 0 ? bridgeHome() : argv[at + 1];
  const [command, ...rest] = at < 0 ? argv : [...argv.slice(0, at), ...argv.slice(at + 2)];
  if (!home || rest.length) {
    process.stderr.write(usage);
    return 2;
  }
  if (command === "--version") {
    const file = new URL("../../package.json", import.meta.url);
    process.stdout.write(`${String(JSON.parse(readFileSync(file, "utf8")).version)}\n`);
    return 0;
  }
  if (command === "status") {
    process.stdout.write(`${JSON.stringify(await bridgeStatus(home))}\n`);
    return 0;
  }
  if (command !== "serve") {
    process.stderr.write(usage);
    return command === "--help" ? 0 : 2;
  }
  const emit = (message: BridgeMessage) => process.stdout.write(`${JSON.stringify(message)}\n`);
  const bridge = new Bridge(home, emit);
  const input = createInterface({ input: process.stdin });
  // The window owns this process: closing stdin or a signal ends the turn and its commands.
  await new Promise<void>((resolve) => {
    input.on("close", resolve);
    process.once("SIGTERM", resolve);
    process.once("SIGINT", resolve);
    input.on("line", (line) => {
      const message = parseWindowMessage(line);
      if (!message) {
        emit({ type: "done", heard: 0, outcome: "failed", code: "setup", detail: "Bad message" });
        return resolve();
      }
      bridge.receive(message).catch(() => {
        emit({
          type: "done",
          heard: 0,
          outcome: "failed",
          code: "other",
          detail: "Internal error",
        });
        resolve();
      });
    });
  });
  input.close();
  await bridge.close();
  return 0;
}

try {
  process.exit(await main(process.argv.slice(2)));
} catch {
  process.stderr.write("moyyi-harness: Unable to finish cleanly.\n");
  process.exit(1);
}
