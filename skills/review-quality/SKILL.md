---
name: review-quality
description: Run the read-only maintainability check on the current branch before opening a PR or when asked for a code quality review.
---

Use the `thermo-nuclear-code-quality-review` skill to review the current branch.

Use the base ref supplied by the caller. Otherwise use `origin/<baseRefName>` for an existing PR (`gh pr view --json baseRefName -q .baseRefName`). If there is no PR, use `origin/HEAD` and fall back to `origin/main`. Review everything since `git merge-base HEAD <base>`, including staged, unstaged, and untracked changes.

Keep the review read-only. Do not edit files, commit, push, or start agents. Return the full report to the caller using their reporting instructions.
