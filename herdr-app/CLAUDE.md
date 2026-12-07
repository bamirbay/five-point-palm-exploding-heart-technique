# Herdr mods

- Herdr reads these files through links in `~/.config/herdr-app`, made by `../install.sh` from the main checkout. It
  watches its own folder, not this repo, so it doesn't see an edit here. It also keeps the folder each link pointed to
  when it started: moving a link to another folder (a worktree) takes effect only after a Herdr restart (⌘Q, then open
  it again; terminals keep running).
- Edit in a worktree, as in any repo. Check each changed mod with `herdr-app check herdr-app/mods/<name>` (it runs the
  self-checks), then `herdr-app status` (its `errors` list).
- To try a change live before it merges, link only the changed mods to the worktree
  (`ln -sfn <worktree>/herdr-app/mods/<name> ~/.config/herdr-app/mods/<name>`), then restart Herdr. Never run the
  worktree's `install.sh`: it links everything, `~/.claude/CLAUDE.md` and the skills too, to a folder that goes away.
- After the merge, update the main checkout, run `../install.sh` there (links back to it, and Herdr reloads), and
  restart Herdr if a link pointed to a worktree.
- Change only the mods here. Herdr replaces its shipped mods on update: to change one, `mod.clone` it, then move the
  clone here and run `../install.sh`.
- Herdr's own guide for writing mods: `~/.config/herdr-app/AGENTS.md`.
- Keep `../README.md` (key table, what each mod does) in step.
