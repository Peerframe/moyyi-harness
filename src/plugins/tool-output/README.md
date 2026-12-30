# Recorded tool output

`read_tool_output(handle, offset, length?, find?, through?)` reads only text referenced by a trusted tool-result
record in the current session. It has a read effect, uses the existing read policy and honors
revocation, cancellation and capability expiry. A guessed hash or a handle in user text is not
authority. The plugin has no direct store, file or network access.

The runtime stores text-only oversized results in its existing content-addressed blob store.
The transcript keeps a bounded head, omitted-byte count, tail and handle with a typed reference.
Multiple original text parts are joined with one newline. Capture does not repeat the tool or
enlarge file/parser reads; content already clipped inside a capability cannot be recovered.
Runtime repetition advice is separate from the stored observation. It uses the complete reminder
when that fits, then `Runtime reminder: repeated call; check existing evidence.`, or is omitted
when neither fits. Advice alone never causes a spill or makes a bounded observation fail. For an
actual spill, the retrieval handle takes priority over reminder text within the unchanged cap.

## Model experience

- The [tool catalog](../../../docs/tool-catalog.md#read_tool_output) shows the exact schema
  and description. Markers and usage guidance add a fixed cost
  (roughly 80 tokens in total, model dependent). The DeepSeek window places this
  schema after the other built-ins and before MCP. The migration changes the
  prefix once. Subsequent edits can reuse the common built-ins. Tool order
  and shared instructions stay fixed across searches and pages. Results append to
  history. Each page costs tokens proportional to its escaped text and a small JSON header.
- After a successful text result exceeds its normal output limit and is stored in full,
  the runtime budgets at most 2 KiB for the serialized preview, including the retrieval
  hint and any reminder. Its head and tail are split around the omitted-byte count.
  The new prefix cost depends on content and escaping, typically a few hundred tokens
  for English text. Later requests reuse the same recorded preview. Existing records,
  inline results, failure diagnostics and the range reader keep their original budgets.
- The preview ends with `Retrieve with read_tool_output using handle="tool-output:<hash>".`
  With at least 512 bytes available for the preview, it adds the following guidance.

  > For a short value near byte N, start with offset=max(0,N-128) and length=256. Widen only if incomplete.

  For a stored result over 8192 bytes and a preview budget of at least 1024 bytes,
  the preview also advises including a requested bound on the very first read.

  > If an end marker is requested, set through to that exact marker on the FIRST read, even at a known offset. Omit length. Stop when nextOffset equals endOffset.

  The hints cost roughly 25 and 40 tokens within the existing preview budget. Shortened history keeps only the compact hint, including
  when projecting older previews. Recorded results remain unchanged.
- Ranges return JSON with `handle`, `offset`, `nextOffset`, `totalBytes` and `text`.
  Offsets count UTF-8 bytes aligned to complete characters. Use `nextOffset` to continue.
  Without markers the range and JSON response shape are unchanged.
- Both optional markers are case-sensitive literals of 1–256 Unicode code points. Search
  the recorded text verbatim, including escapes inside structured output. No regex,
  normalization, separate index or other session is involved.
  - With `find`, offset is the inclusive search start. The page begins at the first
    match and includes `found: true`. A miss returns `found: false`, empty text and
    both offsets at EOF. Use a small page for a short value.
  - With `through`, the first end marker at or after the selected start is included.
    `endOffset` is the exclusive byte position after that marker even on an earlier
    page. A missing end marker gives `endOffset: null` and ordinary bounded pages.
    For a section, continue with the same `through` from `nextOffset`, dropping `find`.
    A page stops before a split terminator. Use sufficient length for a whole marker.
    An incomplete start match or a page unable to advance fails explicitly.
- If a page of at least 4096 bytes has more data and no `through` argument,
  the plugin appends a separate guidance part when the serialized budget permits.
  It costs about 45 tokens for that page. It does not change the data, offsets,
  earlier inputs, small lookups or tool definitions. N is the returned nextOffset.

  > If a requested end marker is still ahead, read ONE next page with offset=N, through set to that exact marker, and no length. Repeat until nextOffset reaches endOffset. Copy values verbatim.

- An explicit `length` of 1–8192 always requests a plain text range. Omit it
  for an ordinary 8192-byte page or a 256-byte `find` lookup (at least the
  byte length of the start literal). There is no model-facing page count.
  A section with `through` and no length can finish within 16384 bytes if
  the original, uncompressed result fits its existing serialized budget.
  Otherwise the runtime returns an ordinary page and its continuation.
  A page too small for a character fails instead of returning an unchanged offset.
- Only complete sections read without a length can replace `text` with `parts`.
  Strings remain literal. Each group of similar lines carries a `prefix`,
  a `suffix` including separators, and ordered `values` or a numeric range.
  The receipt describes the encoding in place (about 20 tokens).

  > In order, keep strings verbatim. For each value append prefix + value + suffix.

  When any group is an exact sequence, the receipt uses this rule instead
  (about 35 tokens, once per receipt). `first` and `last` are strings of
  equal width. Only runs of at least four ASCII decimal values of 1–9 digits,
  checked individually for an exact step of one and identical padding, qualify.
  Gaps, duplicates and mixed widths keep their explicit values.

  > Complete section in order. Strings are literal. Groups use prefix + value + suffix for values or each zero-padded integer from first to last inclusive. Expand only as needed.

  This representation requires at least 4096 original bytes, 20% savings in
  receipt bytes and a smaller escaped result. Token savings depend on the model.
  All values, exceptions and byte offsets survive. A model needing plain text
  can request an explicit length. Earlier observations and cached prefixes do
  not change when a result is appended. The first-read hint and range encoding
  apply only to new observations. Tool definitions are unchanged. See
  [ADR 0068](../../../docs/decisions/0068-first-marker.md).
- Earlier spilled results can be projected more compactly when the context is full. That
  changes the request prefix from the first projected result; original records and references
  remain intact. Explicit compaction may summarize the visible handle, but does not delete it.

## Limits and fixed errors

`Tool output handle is unavailable in this session` deliberately covers malformed, unknown and
foreign handles. Other fixed errors include `Recorded tool output is missing or invalid`,
`Tool output markers require 1 to 256 Unicode characters`,
`Tool output offset exceeds the recorded byte length` and
`Tool output range cannot fit the current output limit`. No raw host error or file path is needed.

Full text remains subject to the existing 64 MiB blob ceiling and a host's stricter blob limit.
Image parts are not encoded as text. A custom output limit too small to represent a handle is
reported as `Tool output limit cannot fit an output retrieval handle`; limits are never raised.
Format 2 references survive reopen, backup and restore. Old programs require their matching
pre-upgrade data backup; they cannot open a format 2 store.

The design is adapted from DSH spill/spill-policy and result pruning; see the central provenance
record for the pinned source and license. No DSH package or framework is a dependency.
