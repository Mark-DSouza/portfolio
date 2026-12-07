#!/usr/bin/env bash
# PostToolUse(Edit|Write): lint a prose file Claude just edited with Vale and
# hand the alerts back as context (ADR-0004). Same scope and alert level as
# `bun run lint:prose`. Uses the edited file's own checkout, so edits in a
# worktree are linted against that worktree's config. Advisory: never blocks.
set -uo pipefail

f=$(jq -r '.tool_input.file_path // empty')
[ -n "$f" ] && [ -f "$f" ] || exit 0
root=$(git -C "$(dirname "$f")" rev-parse --show-toplevel 2>/dev/null) || exit 0
rel=${f#"$root"/}
case "$rel" in
  CONTEXT.md | docs/*.md | docs/*.mdx | src/content/*.md | src/content/*.mdx) ;;
  *) exit 0 ;;
esac
command -v vale >/dev/null || exit 0
cd "$root" || exit 0
# A fresh worktree has no synced styles (.vale/styles is gitignored).
[ -d .vale/styles/Microsoft ] || vale sync >/dev/null 2>&1 || exit 0

out=$(vale --minAlertLevel=warning --output=JSON "$rel" 2>/dev/null |
  jq -r 'to_entries[] | .key as $f | .value[] | "\($f):\(.Line):\(.Span[0]) \(.Severity) \(.Check): \(.Message)"' 2>/dev/null)
[ -n "$out" ] || exit 0
jq -n --arg ctx "$(printf 'Vale (ADR-0004) alerts in %s. Fix every error (errors fail CI); warnings are advisory:\n%s' "$rel" "$out")" \
  '{hookSpecificOutput: {hookEventName: "PostToolUse", additionalContext: $ctx}}'
