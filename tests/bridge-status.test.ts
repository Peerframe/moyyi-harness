import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, it, onTestFinished } from "vitest";
import { BRIDGE_PROTOCOL } from "../src/bridge/protocol.ts";

const root = join(import.meta.dirname, "..");
const manifest = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));

function run(host: string | null, ...args: string[]) {
  const home = mkdtempSync(join(tmpdir(), "moyyi-bridge-status-"));
  onTestFinished(() => rmSync(home, { recursive: true, force: true }));
  if (host !== null) writeFileSync(join(home, "host.mjs"), host);
  const result = spawnSync(
    process.execPath,
    [join(root, "src/bridge/main.ts"), ...args, "--home", home],
    { encoding: "utf8", timeout: 15_000 },
  );
  expect(result.status).toBe(0);
  return result.stdout;
}

it("reports the package version, so the window can tell releases apart", () => {
  expect(manifest.name).toBe("moyyi-harness");
  expect(run(null, "--version").trim()).toBe(manifest.version);
});

it.each([
  ["no host file", null, { ready: false, reason: "missing" }],
  ["a host file that does not load", "throw Error('SECRET')", { ready: false, reason: "invalid" }],
  ["a host file without a model", "export default {}", { ready: false, reason: "invalid" }],
  [
    "a configured model",
    'export default { model: { provider: "fake", model: "fake-model" } }',
    { ready: true, provider: "fake", model: "fake-model" },
  ],
])("states the interface version with %s", (_name, host, expected) => {
  const status = run(host, "status");
  expect(JSON.parse(status)).toMatchObject({ protocol: BRIDGE_PROTOCOL, ...expected });
  expect(status).not.toContain("SECRET");
});
