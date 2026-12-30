import { expect, it } from "vitest";
import { canonicalizeJson } from "../../contracts/index.ts";
import { compactSection } from "./compact.ts";

const handle = `tool-output:${"a".repeat(64)}`;
function record(text: string, end: number | null = Buffer.byteLength(text)) {
  return canonicalizeJson({
    handle,
    text,
    found: true,
    offset: 0,
    nextOffset: Buffer.byteLength(text),
    totalBytes: 65536,
    endOffset: end,
  });
}

function unpack(text: string, ranges: string[][] = []) {
  const raw = record(text);
  const result = compactSection(raw);
  const { encoding, parts, ...meta } = JSON.parse(result);
  expect(encoding).toBe(
    ranges.length
      ? "Complete section in order. Strings are literal. Groups use prefix + value + suffix for values or each zero-padded integer from first to last inclusive. Expand only as needed."
      : "In order, keep strings verbatim. For each value append prefix + value + suffix.",
  );
  const values: string[] = [];
  const endpoints: string[][] = [];
  let decoded = "";
  for (const part of parts) {
    if (typeof part === "string") {
      decoded += part;
      continue;
    }
    const append = (value: string) => {
      values.push(value);
      decoded += part.prefix + value + part.suffix;
    };
    if ("first" in part) {
      expect(part).not.toHaveProperty("values");
      endpoints.push([part.first, part.last]);
      for (let i = BigInt(part.first); i <= BigInt(part.last); i++)
        append(i.toString().padStart(part.first.length, "0"));
    } else for (const value of part.values) append(value);
  }
  expect(endpoints).toEqual(ranges);
  expect(canonicalizeJson({ ...meta, text: decoded })).toBe(raw);
  expect(Buffer.byteLength(JSON.stringify(result))).toBeLessThan(
    Buffer.byteLength(JSON.stringify(raw)),
  );
  return values;
}

function rows(ids: string[], separator = "\n") {
  return ids
    .map((id) => `   ${"context ".repeat(90)}|${id}| ${"🌿".repeat(180)} ${separator}`)
    .join("");
}

it("encodes only entire consecutive groups and preserves both padded endpoints and exceptions", () => {
  const small = ["0", "1", "2", "3"];
  expect(unpack(rows(small, "\r\n"), [["0", "3"]])).toEqual(small);
  const padded = ["008", "009", "010", "011"];
  const mixed = ["015", "016", "017", "018", "020"];
  const text = `start\n${rows(padded, "\\n")}stop\n${rows(mixed)}end`;
  expect(unpack(text, [["008", "011"]])).toEqual([...padded, ...mixed]);
  const wide = ["999999996", "999999997", "999999998", "999999999"];
  expect(unpack(rows(wide), [["999999996", "999999999"]])).toEqual(wide);
});

it("keeps short, mixed-width, wide, repeated, reversed and non-decimal values explicit", () => {
  for (const ids of [
    ["001", "002", "003"],
    ["07", "08", "09", "010"],
    ["7", "8", "9", "10"],
    ["0000000001", "0000000002", "0000000003", "0000000004"],
    ["01", "02", "02", "03"],
    ["3", "2", "1", "0"],
    ["1", "2", "x", "4"],
    ["１", "２", "３", "４"],
  ])
    expect(unpack(rows(ids))).toEqual(ids);
});

it("retains each value in order, all separators, exceptions and exact byte ranges", () => {
  const ids = ["001", "002", "003", "003", "008", "004"];
  const text = ["\r\n", "\n", "\\n", "\\r\\n"]
    .map((sep) =>
      ids.map((id) => `   日志 | ${id} | ${"waiting for input ".repeat(10)} ${sep}`).join(""),
    )
    .join("unrelated\n\n");
  expect(unpack(`${text}end  `)).toEqual([...ids, ...ids, ...ids, ...ids]);
});

it("does not cut shared surrogate halves from varying values", () => {
  const text = Array.from(
    { length: 64 },
    (_, i) => `${"前置 ".repeat(8)}${i % 2 ? "😀𐀀" : "😃𐐀"}${" 结束".repeat(8)}\n`,
  ).join("");
  expect(unpack(text).slice(0, 2)).toEqual(["😃𐐀", "😀𐀀"]);
});

it("keeps incomplete, short and low-savings receipts verbatim", () => {
  const line = `${"x".repeat(63)}\n`;
  const text = line.repeat(64);
  for (const raw of [
    record(text, null),
    record(text, 4100),
    record(text.slice(1)),
    record("a".repeat(16384)),
    record("\n".repeat(12000)),
    record(`${"x".repeat(8000)}\n${line.repeat(4)}`),
  ])
    expect(compactSection(raw)).toBe(raw);
  expect(unpack(text)).toHaveLength(64);
});
