#!/bin/sh
# Claude Code's @ autocomplete (fileSuggestion in claude/settings.json): the project's files and folders, and
# ~/Developer/scratch and notes, ranked by fzf against what you typed. Up to 5 folders whose path has each word you
# typed come first, then files by fuzzy match: 15 in all. With nothing typed yet, only the top level shows, without
# dotfiles. Scratch and notes match as scratch/... and notes/... and go in as full paths. Needs fd, fzf and jq.
# Input: {"query": "..."} on stdin. install.sh links this to ~/.claude/file-suggestion.sh.
[ "$1" = --self-check ] && {
  t=$(mktemp -d) && mkdir -p "$t/p/apps/web" "$t/p/node_modules/x" "$t/Developer/scratch" "$t/Developer/notes/sql" &&
  touch "$t/p/apps/web/page.tsx" "$t/p/node_modules/x/web.js" "$t/Developer/scratch/2026-12-09-asset-writes-stack.md" &&
  run() { echo "{\"query\":\"$1\"}" | HOME=$t TMPDIR=$t CLAUDE_PROJECT_DIR=$t/p "$0"; }
  got=$(run "asset stack"; run web; touch "$t/p/apps/web/new.tsx"; run new.tsx; run "" >/dev/null; sleep 1; run new.tsx)
  rm -rf "$t"
  [ "$got" = "$t/Developer/scratch/2026-12-09-asset-writes-stack.md
apps/web/
apps/web/page.tsx
apps/web/new.tsx" ] || { printf 'file-suggestion self-check failed:\n%s\n' "$got" >&2; exit 1; }
  echo "file-suggestion self-check passed"; exit 0
}
q=$(jq -r '.query // ""') p=${CLAUDE_PROJECT_DIR:-$PWD} tab=$(printf '\t')
c=${TMPDIR:-/tmp}/file-suggestion-$(printf %s "$p" | cksum | cut -d' ' -f1)
# "<what fzf matches>\t<what goes in the prompt>", for folders and files; fd ends folders with /.
list() {
  (cd "$p" && fd --type d --type f $1 --exclude .git --exclude .worktrees --exclude node_modules --strip-cwd-prefix) | awk '{ print $0 "\t" $0 }'
  for d in "$HOME/Developer/scratch" "$HOME/Developer/notes"; do
    case "$d/" in "$p"/*) continue ;; esac # already listed as part of the project
    [ -d "$d" ] && fd --type d --type f $1 --exclude .git . "$d" | awk -v h="$HOME/Developer/" '{ print substr($0, length(h) + 1) "\t" $0 }'
  done
}
# Splits the list into <name>.d (folders) and <name>.f (files).
save() {
  awk -v d="$1.d.$$" -v f="$1.f.$$" 'BEGIN { printf "" > d; printf "" > f } { print > (/\/\t/ ? d : f) }' &&
  mv "$1.d.$$" "$1.d" && mv "$1.f.$$" "$1.f"
}
rank() { fzf --filter "$q" --scheme path --delimiter "$tab" --nth 1 "$@"; }
show() { { rank --exact < "$1.d" | head -5; rank < "$1.f" | head -15; } | cut -f2 | head -15; }
if [ -z "$q" ]; then
  # Claude Code runs this on every keystroke and never stops an old run, so the tree is walked only when you type @,
  # in the background. Files added after that show up at the next @.
  { list --hidden | save "$c"; } </dev/null >/dev/null 2>&1 &
  list "--max-depth 1" | save "$c.top" && show "$c.top"
else
  [ -s "$c.f" ] || list --hidden | save "$c"
  show "$c"
fi
