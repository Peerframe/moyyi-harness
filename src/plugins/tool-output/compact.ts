import { canonicalizeJson } from "../../contracts/index.ts";

const encoder = new TextEncoder();
const bytes = (s: string) => encoder.encode(s).length;
const encoding = "In order, keep strings verbatim. For each value append prefix + value + suffix.";
const rangeEncoding =
  "Complete section in order. Strings are literal. Groups use prefix + value + suffix for values or each zero-padded integer from first to last inclusive. Expand only as needed.";
type Part =
  | string
  | ({ prefix: string; suffix: string } & ({ values: string[] } | { first: string; last: string }));

function group(prefix: string, values: string[], suffix: string): Part {
  const first = values[0];
  const last = values.at(-1);
  // Match every literal, including its width, before replacing an entire run.
  if (
    values.length >= 4 &&
    first !== undefined &&
    last !== undefined &&
    /^[0-9]{1,9}$/.test(first) &&
    values.every(
      (value, i) =>
        value.length === first.length &&
        value === String(Number(first) + i).padStart(first.length, "0"),
    )
  )
    return { prefix, first, last, suffix };
  return { prefix, values, suffix };
}

// Split after the separator, including the literal backslash-n in serialized output.
function lines(text: string) {
  const rows: string[] = [];
  let start = 0;
  for (const match of text.matchAll(/\n|\\n/g)) {
    const end = match.index + match[0].length;
    rows.push(text.slice(start, end));
    start = end;
  }
  if (start < text.length) rows.push(text.slice(start));
  return rows;
}

function pack(rows: string[]) {
  const parts: Part[] = [];
  let plain = 0;
  for (let i = 0; i < rows.length; ) {
    const first = rows[i] ?? "";
    let head = first.length;
    let tail = first.length;
    let j = i + 1;
    // Shrink shared spans in one pass. An outlier starts a fresh run.
    for (; j < rows.length; j++) {
      const row = rows[j] ?? "";
      let a = 0;
      let b = 0;
      while (a < head && first[a] === row[a]) a++;
      const limit = Math.min(tail, Math.min(first.length, row.length) - a);
      while (b < limit && first.at(-1 - b) === row.at(-1 - b)) b++;
      if (a + b < Math.max(16, Math.max(first.length, row.length) / 2)) break;
      head = a;
      tail = b;
    }
    if (j - i >= 3) {
      // Do not split surrogate pairs or leave shared digits of a counter implicit.
      if (!first.slice(0, head).isWellFormed()) head--;
      if (!first.slice(first.length - tail).isWellFormed()) tail--;
      while (head && /[0-9]/.test(first.charAt(head - 1))) head--;
      while (tail && /[0-9]/.test(first.charAt(first.length - tail))) tail--;
      if (plain < i) parts.push(rows.slice(plain, i).join(""));
      parts.push(
        group(
          first.slice(0, head),
          rows.slice(i, j).map((row) => row.slice(head, row.length - tail)),
          first.slice(first.length - tail),
        ),
      );
      plain = j;
      i = j;
    } else i++;
  }
  if (plain < rows.length) parts.push(rows.slice(plain).join(""));
  return parts;
}

export function compactSection(receipt: string): string {
  const { text, ...meta } = JSON.parse(receipt);
  if (
    typeof text !== "string" ||
    bytes(text) < 4096 ||
    !Number.isSafeInteger(meta.endOffset) ||
    meta.endOffset !== meta.nextOffset
  )
    return receipt;
  const parts = pack(lines(text));
  if (parts.length === 1 && typeof parts[0] === "string") return receipt;
  const hasRange = parts.some((part) => typeof part !== "string" && "first" in part);
  const packed = canonicalizeJson({
    ...meta,
    encoding: hasRange ? rangeEncoding : encoding,
    parts,
  });
  // The outer tool result escapes the JSON receipt a second time.
  return bytes(packed) <= 0.8 * bytes(receipt) &&
    bytes(JSON.stringify(packed)) < bytes(JSON.stringify(receipt))
    ? packed
    : receipt;
}
