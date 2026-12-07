// Review, in three roles, picked by props:
// - a launcher (an overlay without props.agent): opens or shows the focused terminal's review tab (mod.open,
//   cmd-shift-g), or props.terminal's showing the open PR at URL props.pr (the work mod's PR pane; null: its own
//   worktree), then closes;
// - a review tab (props.agent: the terminal it belongs to): every changed file's diff, comments to that agent (tab.js);
// - the right sidebar: the changed files, mode switch and commit (list.js);
// - the Linked PRs pane (props.view "stack"): the focused agent's PRs, each opening its review tab (linked.js).
// Shared state and the terminal a review is about: state.js. Git reads and diff helpers: git.js. Refresh: repo.js.
import { View, div } from "gpui-kit";
import { props, closeOverlay, nextCommand } from "herdr";
import { tied, openTab, choose, openPRs } from "./state.js";
import { ReviewTab } from "./tab.js";
import { ReviewList } from "./list.js";
import { LinkedPane } from "./linked.js";

export default class Review extends View {
  init(_props, cx) {
    if (props()?.overlay && !tied()) {
      this.launcher = true;
      const { terminal, pr } = props();
      cx.spawn(async () => { if (terminal) choose(terminal, openPRs().find((x) => x.url === pr) ?? null); openTab({ terminal }); closeOverlay(props().overlay); });
      return;
    }
    this.view = tied() ? new ReviewTab(cx) : props()?.view === "stack" ? new LinkedPane(cx) : new ReviewList(cx);
    // keys.json "mod:review": review.comment / send / viewed / only (the tab); "focus" from pane.go.
    cx.spawn(async (cx) => {
      for (;;) {
        const command = (await nextCommand()).split(/[.:]/).pop();
        this.view.command(command, cx);
        cx.notify();
      }
    });
  }

  render(cx) { return this.launcher ? div() : this.view.render(cx); }
}
