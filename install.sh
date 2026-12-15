#!/bin/sh
# Links this repo's pieces into the places Herdr, Claude Code and Codex read them from. Safe to run again: it only
# replaces links, never a real file or folder (move yours away first). Two settings files are real files, so it merges
# into them instead: claude/settings.json into ~/.claude/settings.json (its keys win), and the same extra folders into
# Codex's writable_roots. Re-linking also makes Herdr reload the mods: it watches its own folder, not this repo, so run
# this after editing anything in herdr-app/. Run it from the main checkout: from a worktree it links everything there.
# Links moved to another folder take effect after a Herdr restart.
set -e
R=$(cd "$(dirname "$0")" && pwd)
link() { # <path in this repo> <where it goes>
  if [ -e "$2" ] && [ ! -L "$2" ]; then echo "skipped $2: a real file is there (move it away, then run this again)"; return; fi
  # A new link renamed over the old one, so the file is never missing: Herdr writes a default keys.json (plain ⌘W
  # closes the tab) the moment it is. shortcut: mv -h is macOS; on Linux it is mv -T.
  mkdir -p "$(dirname "$2")" && ln -sfn "$R/$1" "$2.new" && mv -fh "$2.new" "$2" && echo "linked $2"
}
H=~/.config/herdr-app
link herdr-app/keys.json "$H/keys.json"
for f in "$R"/herdr-app/layouts/*.json; do link "herdr-app/layouts/${f##*/}" "$H/layouts/${f##*/}"; done
for d in "$R"/herdr-app/mods/*/; do d=${d%/}; link "herdr-app/mods/${d##*/}" "$H/mods/${d##*/}"; done
for f in "$R"/herdr-core/templates/*.md; do link "herdr-core/templates/${f##*/}" ~/.config/herdr-core/templates/"${f##*/}"; done
link AGENTS.md ~/.claude/CLAUDE.md
link AGENTS.md ~/.codex/AGENTS.md
link worktrunk/config.toml ~/.config/worktrunk/config.toml
# Skills: Claude Code reads ~/.claude/skills, Codex ~/.agents/skills.
for d in "$R"/skills/*/; do d=${d%/}; link "skills/${d##*/}" ~/.claude/skills/"${d##*/}"; link "skills/${d##*/}" ~/.agents/skills/"${d##*/}"; done
# Tools for agents in any harness (bin/gh), ahead of Homebrew on PATH.
for f in "$R"/bin/*; do link "bin/${f##*/}" ~/.local/bin/"${f##*/}"; done

link claude/file-suggestion.sh ~/.claude/file-suggestion.sh
S=~/.claude/settings.json
[ -f "$S" ] || echo '{}' > "$S"
jq -s '.[0] * .[1]' "$S" "$R/claude/settings.json" > "$S.new" && mv "$S.new" "$S" && echo "merged claude/settings.json into $S"
# Codex can read anywhere; these let it write there too. A TOML array of strings is written like a JSON one.
# shortcut: sed -i '' is macOS; on Linux it is sed -i.
C=~/.codex/config.toml roots=$(jq -c --arg h "$HOME" '.permissions.additionalDirectories | map(sub("^~"; $h))' "$R/claude/settings.json")
if [ ! -f "$C" ]; then echo "skipped Codex: no $C"
elif grep -q '^writable_roots = ' "$C"; then sed -i '' "s|^writable_roots = .*|writable_roots = $roots|" "$C" && echo "set writable_roots in $C"
elif grep -q '^\[sandbox_workspace_write\]' "$C"; then echo "skipped $C: add writable_roots = $roots under [sandbox_workspace_write]"
else printf '\n[sandbox_workspace_write]\nwritable_roots = %s\n' "$roots" >> "$C" && echo "set writable_roots in $C"; fi
