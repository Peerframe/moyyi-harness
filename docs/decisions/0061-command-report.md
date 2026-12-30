# ADR 0061 — Answer from the receipt of an explicitly requested command

2026-12-30 · Accepted

Shell guidance alone still allowed follow-up inspections and a second approval
after a successful, literal command. The window can close tool use before the
next model request when execution itself is the requested outcome.

The bridge recognizes a narrow set of English and Chinese requests to run one
literal command, optionally reporting the output, exit code or result. The
command can occupy its own line, one fenced line or an inline code span.
A leading window address is ignored only for recognition. The exact user
message goes to the model. Other instructions, including explicit verification,
leave the tool loop open.

The parent run must have made just one request with a single successful call.
After recording results, the core consults an optional trusted host predicate.
The bridge requires the identical shell command, workspace root, foreground
execution and a matching complete receipt with normal exit, code zero and
untruncated output. A stored output attachment, a different command or any
steering disqualifies the shortcut. Approval by itself provides no evidence
of execution. A successful exit by itself provides no evidence of a broader
goal.

The next request uses the existing answer-only notice and tool choice.
The transcript, approval policy, tool catalog and normal request budget stay
unchanged. A provider tool call in that response is paired without execution
and fails the run. A new user message permits further tools. Other clients,
delegated runs and the evidence-answer workflow keep their usual policy.
Explicit refusals still use [ADR 0060](0060-explicit-decline.md).
