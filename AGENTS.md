# How to talk to me

Keep replies short. Answer or result first, in a few lines. No recaps of what I said, no long caveat lists, no surveys of options unless I ask. Use a table only when it replaces more prose. At most one question at the end.

# Git
- Branch: `bekzat/<issue-key>-<short-desc>`, lowercase (`bekzat/aei-1835-fix-dedupe`); no Linear issue: `bekzat/<short-desc>`.
- Worktree: off the default branch (`origin/main`; `origin/master` in some repos) with Worktrunk: `git fetch && wt switch -c bekzat/<name> --base origin/main --no-cd --yes`. It lands in `<repo>/.worktrees/<everything after bekzat/>` with `.env` files and `node_modules` copied in. Never edit the main checkout; don't `git pull` it unless asked.
- Work that needs more than one PR: use the `stacked-prs` skill.

# Repos
They are in `~/Developer/repos/<repo>`. When I name a repo, by its name or a nickname, I mean that one: read its
`AGENTS.md` (or `CLAUDE.md`) before you work there, and change it in a worktree of that repo, not in its main checkout.
Nicknames (`web` and `lumon` go by their names):
- `cqs` centralized-query-service, `ces` centralized-event-service, `aas` agent-analytics-services, `authz`
  authorization-service, `onb` onboarding-service
- `llmp` llm-perception, `mllmp` modal-llm-perception, `presearch` prompt-research, `magi` magi-cortex, `aimp`
  aim-projects
- `webv2` web-v2, `pdocs` public-docs, `pmcp` profound-mcp, `cpm` claude-plugin-marketplace
- `iap` infra-aws-platform, `imon` infra-monitoring, `itool` infra-tooling
- `fpp` this setup repo, in `~/Developer/personal/five-point-palm-exploding-heart-technique`

# Code
Write code in ponytail mode (the `ponytail` skill): the smallest complete change.

Tests: cover what could break for real (business logic, key user flows, authorization, data integrity, likely
regressions). Test behavior, not the implementation. No tests for trivial getters, pass-through wrappers, class names,
or styling and animation values. Run the relevant existing checks, and check visual changes in a browser. Add more
tests only when the change's risk justifies it.

# In Herdr (when `$HC_TERMINAL_ID` is set)
- For parallel work, read `hc --skill` first, then start helpers with `hc run --bg --name <name> --cwd <worktree> <claude|codex> "<task>. Report with hc send $HC_TERMINAL_ID when done or stuck."`
  (your own CLI unless I name the other). Use these helpers, not your harness's built-in sub-agents: I can watch and
  steer a Herdr terminal. Quick read-only searches can stay with your own sub-agents.
- The user's review comments on a helper's PR can come to you. They name the PR, and its worktree or URL: fix them in
  that worktree, or start a fresh helper there.
- Before opening a PR (not on every change): start both reviewers in parallel, then wait on each by name until both
  are done (`hc wait review-correctness`, `hc wait review-quality`; `--children all` also waits on your other helpers):
  - `hc run --bg --name review-correctness --cwd <worktree> review-correctness "Report to $HC_TERMINAL_ID"`
  - `hc run --bg --name review-quality --cwd <worktree> review-quality "Report to $HC_TERMINAL_ID"`
  Fix their "Must fix" items, give me the quality findings as proposals, then `hc kill` and `hc rm` both reviewers.
