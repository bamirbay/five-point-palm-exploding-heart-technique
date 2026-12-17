# Five Point Palm Exploding Heart Technique

My agent setup: a Herdr window for working with coding agents, plus the agent rules and skills it relies on, for both
Claude Code and Codex.

The Herdr window:
- **Spaces** are projects. Each space can link to a Linear project.
- **Tabs** are agent sessions.
- **Review** shows a branch's diff. You comment on lines and send the comments to the agent.
- **PR and Linear panes** list your PRs and issues, each tied to the session that works on it.

## What's in it

| Path | What |
|---|---|
| `herdr-app/layouts/my-main.json` | The window: the stock `main` layout, plus the panes and the status bar badge below |
| `herdr-app/mods/my-spaces` | Spaces list. A space can link to a Linear project; `cmd-l` opens it in the Linear app |
| `herdr-app/mods/my-agents` | Agents list. Each row shows its repo, branch, Linear issue and PR (with CI and review state). Sub-agents can open beside the focused pane |
| `herdr-app/mods/review` | Each agent's review shows one thing: its own worktree, or one of its linked PRs, chosen in the Linked PRs pane or by a click in the PR pane. The Changes sidebar lists that review's files (the branch's, the uncommitted ones, or only what changed since your last Send) and the review tab shows every file's diff in one scroll, with line comments sent to the agent. Both show the same, and opening the tab never changes it. For a linked PR, Send tells the agent which PR |
| `herdr-app/mods/work` | The PR pane, the Linear pane and the status bar badge. The badge polls GitHub and Linear and posts PR alerts. Clicking a PR opens its review in the session it belongs to (on its branch, linking it, or above the sub-agent working on it); with none, or merged, GitHub. `#N` always opens GitHub |
| `herdr-app/mods/my-tabs` | The tab bar, with **PRs** (a red dot when a PR needs you), **Linked PRs**, **Linear** and **Changes** buttons on the right. It also handles `cmd-w` and `cmd-shift-s`, because it is always on screen |
| `herdr-app/mods/my-pane` | Each pane's header. After the name it shows the branch's Linear issue and PR. Its close button follows the `cmd-w` rules |
| `herdr-app/keys.json` | Key bindings (see below) |
| `herdr-app/CLAUDE.md` | Notes for agents that edit the mods (run `./install.sh` after an edit) |
| `AGENTS.md` | Global agent instructions for both harnesses: repo nicknames, and the Herdr rules (helpers, reviewers). `~/.claude/CLAUDE.md` and `~/.codex/AGENTS.md` link here |
| `skills/` | Skills, each linked from `~/.claude/skills/` (Claude Code) and `~/.agents/skills/` (Codex). handoff writes a handoff to `~/Developer/scratch/<date>-<topic>.md` and prints the `cd <worktree> && claude "..."` line for the next agent. grill-me (from mattpocock/skills), find-skills (vercel-labs/skills) and thermo-nuclear-code-quality-review (cursor/plugins) are copies of third-party skills: to update one, copy it again from its source |
| `worktrunk/config.toml` | Worktrunk (`wt`) settings: worktrees go to `<repo>/.worktrees/<branch without bekzat/>` (Herdr finds PRs by that path), and a hook copies ignored `.env` files and `node_modules` in (not `.venv`), then runs `~/Developer/tools/setup-worktree-env` |
| `herdr-core/templates/` | Herdr launch templates for the [correctness](skills/review-correctness/SKILL.md) and [quality](skills/review-quality/SKILL.md) review skills. Codex and Claude Code can also invoke the skills directly |
| `bin/gh` | `gh` for agents in any harness: in a Herdr terminal, a PR an agent opens with `gh pr create` is linked to it (the Linked PRs label). Linked to `~/.local/bin/gh` |
| `claude/settings.json` | Claude Code settings this repo owns: the extra folders (`~/Developer/scratch`, `notes`, `repos`) and a hook that, in Herdr, sends delegation to `hc run` instead of the Agent tool (Explore and web-fetch still work). install.sh merges it into `~/.claude/settings.json` and gives Codex the same folders as `writable_roots` |
| `claude/file-suggestion.sh` | Claude's `@` autocomplete, in place of the built-in one: the project's files and folders plus `~/Developer/scratch` and `notes`, ranked by `fzf`. Folders that have each word you typed come first. It lists the tree once when you type `@`, so each key only runs `fzf`. Linked to `~/.claude/file-suggestion.sh`; `--self-check` tests it |
| `install.sh` | Links everything into place (see Install) |

## Install

1. Clone this repo anywhere and run `./install.sh`. It links each piece where Herdr and Claude read it:
   - `herdr-app/keys.json`, `layouts/*.json` and each mod → `~/.config/herdr-app/`
   - `herdr-core/templates/*.md` → `~/.config/herdr-core/templates/`
   - `AGENTS.md` → `~/.claude/CLAUDE.md` and `~/.codex/AGENTS.md`, and each skill → `~/.claude/skills/` and `~/.agents/skills/`
   - `bin/gh` → `~/.local/bin/gh`, and `claude/file-suggestion.sh` → `~/.claude/file-suggestion.sh` (needs
     `brew install fd fzf`)
   - `claude/settings.json` merged into `~/.claude/settings.json`, and its folders into `writable_roots` in `~/.codex/config.toml`
   - `worktrunk/config.toml` → `~/.config/worktrunk/config.toml` (install with `brew install worktrunk && wt config shell install`)

   It never replaces a real file: move yours away first (merge your own `keys.json` and `CLAUDE.md` into the repo's).
   Then run `herdr-app do layout.switch --name my-main`.
2. Change the settings to yours:
   - `herdr-app/mods/work/main.js` top: `REPOS_DIR`.
   - `herdr-app/mods/my-agents/main.js` and `herdr-app/mods/my-pane/main.js`: `LINEAR`, the Linear workspace URL.
3. Linear: create a personal API key (Linear → Settings → Security & access).
   Run `security add-generic-password -s herdr-linear -a linear -w` and paste the key.
   The key stays in Keychain.
4. Node for hooks:
   - If Claude hooks fail with `node: command not found` in agents started by `hc`: those programs get your login
     session's PATH (it has `~/.local/bin` and Homebrew) and don't read shell profiles, so node from nvm or mise is
     missing. Link it there, as Herdr does with `hc`: `ln -s "$(command -v node)" ~/.local/bin/node`.
     No restart needed. Re-link after you switch node versions.

Herdr watches its own folder, not this repo: after editing anything in `herdr-app/`, run `./install.sh` again (from the
main checkout). Re-linking makes Herdr reload. A link moved to another folder, such as a worktree, takes effect only
after a Herdr restart: see `herdr-app/CLAUDE.md`.

Or tell your Claude: "add the Herdr setup from this repo".

## Keys

| Key | Action |
|---|---|
| `cmd-b` / `cmd-shift-b` | Left / right sidebar |
| `cmd-1..9`, `ctrl-1..9` | Tabs, spaces |
| `cmd-shift-up` / `down` | Previous / next space |
| `cmd-alt-left` / `right` / `up` / `down` (also `cmd-up` / `down`) | Move to the pane in that direction |
| `cmd-left` / `right` | Start / end of the line (in the terminal) |
| `cmd-r` / `cmd-shift-r` | Rename tab / space |
| `cmd-t`, `cmd-shift-t` | New tab, new Claude tab |
| `cmd-w`, `cmd-shift-w` | Close the pane. A terminal's pane asks first (Enter closes, Esc cancels). On a sub-agent, it goes back under its parent and keeps running. Never closes a space's last pane |
| `cmd-k` | Clear the terminal |
| `cmd-l` | Open the space's Linear project, or link one |
| `cmd-shift-g` | Review tab for the focused terminal, as you left it |
| `cmd-shift-i` / `cmd-shift-l` | PR pane / Linear pane (again: hide) |
| `cmd-shift-k` | Linked PRs pane (again: hide): the focused agent's PRs, from any repo, under a heading per repo. They are its own branch's PR, its sub-agents' PRs, and the ones its `stack.<name>` labels name (`hc label $HC_TERMINAL_ID stack.<name>=<PR or GitHub stack URL>`, or **Link** in the pane), each with its stack. Stacks are GitHub's (PRs in none are grouped by base branch). Clicking a row (or **This worktree**) chooses what the agent's review shows. In the review tab, `[` / `]` step through the PRs |
| `cmd-shift-s` | Open the focused agent's newest sub-agent to the right |

The review tab takes the keyboard when it opens (or after any click in it). Its keys, while no comment is being written
(`?` shows them in the tab):

| Key | Action |
|---|---|
| `j` / `k`, `↓` / `↑` | Next / previous line (`shift-↓` / `shift-↑` extend the selection) |
| `J` / `K` | Next / previous file |
| `space` / `shift-space`, `g` / `G` | Page down / up, top / bottom |
| `a`, `cmd-shift-c`, double-click | Comment on the selected lines; a header's "＋ comment" comments on the whole file |
| `cmd-enter` | Send the comments to the agent. In the comment box, `enter` saves and `shift-enter` starts a new line |
| `p` | Preview the message first; again (or `cmd-enter`) sends |
| `v`, `cmd-e` | Mark the file viewed (it folds in place; it reopens if the file changes) |
| `o`, `cmd-shift-e` | Show only this file (again: show all) |
| `esc` | Close the help, preview or comment box, or clear the selection |

## What it runs

- `git`: diffs, worktrees and cleanup. Each GitHub poll also lists each repo's worktrees, to find every PR's local one.
- `gh`: your PRs, review threads and PR links. `gh` must be logged in.
- `curl`: Linear's API, with the key read from Keychain.
- `hc send`: comments to agents. `hc label`: Link and Unlink in the Linked PRs pane.
- `git add -A` into a copy of the index on each review Send (for Since sent). It is saved as `herdr-review-sent.index`
  in the worktree's git folder, and removing the worktree removes it.

Nothing runs on a timer except two polls, from the badge only: GitHub every 2 minutes and Linear every 5.
