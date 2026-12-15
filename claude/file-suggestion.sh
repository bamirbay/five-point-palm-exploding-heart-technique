#!/bin/sh
# Claude Code's @ autocomplete (fileSuggestion in claude/settings.json): the project's files and folders, and
# ~/Developer/scratch and notes, ranked by fzf against what you typed. Up to 5 folders whose path has each word you
# typed come first, then files by fuzzy match: 15 in all. With nothing typed yet, only the top level shows, without
# dotfiles. Scratch and notes match as scratch/... and notes/... and go in as full paths. Needs fd, fzf and jq.
# Input: {"query": "..."} on stdin. install.sh links this to ~/.claude/file-suggestion.sh.
[ "$1" = --self-check ] && {
  t=$(mktemp -d) && mkdir -p "$t/p/apps/web" "$t/p/node_modules/x" "$t/Developer/scratch" "$t/Developer/notes/sql" &&
  touch "$t/p/apps/web/page.tsx" "$t/p/node_modules/x/web.js" "$t/Developer/scratch/2026-12-09-asset-writes-stack.md" &&
  got=$(echo '{"query":"asset stack"}' | HOME=$t CLAUDE_PROJECT_DIR=$t/p "$0"; echo '{"query":"web"}' | HOME=$t CLAUDE_PROJECT_DIR=$t/p "$0")
  rm -rf "$t"
  [ "$got" = "$t/Developer/scratch/2026-12-09-asset-writes-stack.md
apps/web/
apps/web/page.tsx" ] || { printf 'file-suggestion self-check failed:\n%s\n' "$got" >&2; exit 1; }
  echo "file-suggestion self-check passed"; exit 0
}
q=$(jq -r '.query // ""') p=${CLAUDE_PROJECT_DIR:-$PWD} tab=$(printf '\t') opts=--hidden
[ -z "$q" ] && opts="--max-depth 1"
# "<what fzf matches>\t<what goes in the prompt>", for one type: d (folders) or f (files).
list() {
  (cd "$p" && fd --type "$1" $opts --exclude .git --exclude .worktrees --exclude node_modules --strip-cwd-prefix) | awk '{ print $0 "\t" $0 }'
  for d in "$HOME/Developer/scratch" "$HOME/Developer/notes"; do
    case "$d/" in "$p"/*) continue ;; esac # already listed as part of the project
    [ -d "$d" ] && fd --type "$1" $opts --exclude .git . "$d" | awk -v h="$HOME/Developer/" '{ print substr($0, length(h) + 1) "\t" $0 }'
  done
}
rank() { fzf --filter "$q" --scheme path --delimiter "$tab" --nth 1 "$@"; }
{ list d | rank --exact | head -5; list f | rank | head -15; } | cut -f2 | head -15
