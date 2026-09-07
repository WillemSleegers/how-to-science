#!/usr/bin/env bash
# PreToolUse (Edit|Write) on content/**/*.qmd: remind Claude to verify prose claims.
set -uo pipefail

path=$(jq -r '.tool_input.file_path // empty')
case "$path" in
  */content/*.qmd) ;;
  *) exit 0 ;;
esac

jq -cn '{
  hookSpecificOutput: {
    hookEventName: "PreToolUse",
    additionalContext: (
      "Prose-claim check before this edit:\n" +
      "1. For every declarative sentence you are adding, name the claim and where it comes from: code you ran this session, a source file you read, or the page text you verified. If you cannot, do not write it.\n" +
      "2. Cut any sentence whose only job is to connect two others.\n" +
      "3. Claims about scope, applicability, or comparison (\"X is better for Y\", \"this only matters when Z\", \"unlike A, B does...\") need checking, not plausibility.\n" +
      "4. Do not inherit the surrounding text'"'"'s assumptions. If the paragraph you are editing already asserts something unverified, check it or flag it."
    )
  }
}'
