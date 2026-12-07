// Review, in three roles, picked by props:
// - a launcher (an overlay without props.agent): opens or shows the focused terminal's review tab (mod.open,
//   cmd-shift-g), or props.terminal's showing props.pr (the work mod's PR pane; null: its own worktree), then closes;
// - a review tab (props.agent: the terminal it belongs to): every changed file's diff, comments to that agent (tab.js);
// - the right sidebar: the changed files, mode switch and commit (list.js);
// - the Linked PRs pane (props.view "stack"): the focused agent's PRs, each opening its review tab (stack.js).
// Shared state and the terminal a review is about: state.js. Git reads and diff helpers: git.js. Refresh: repo.js.
import { View, div } from "gpui-kit";
import { props, closeOverlay, nextCommand } from "herdr";
import { tied, openTab, choose } from "./state.js";
import { ReviewTab } from "./tab.js";
import { ReviewList } from "./list.js";
import { StackPane } from "./stack.js";

export default class Review extends View {
  init(_props, cx) {
    if (props()?.overlay && !tied()) {
      this.launcher = true;
      const { terminal, pr } = props();
      cx.spawn(async () => { if (terminal) choose(terminal, pr ?? null); openTab(undefined, terminal); closeOverlay(props().overlay); });
      return;
    }
    this.view = tied() ? new ReviewTab(cx) : props()?.view === "stack" ? new StackPane(cx) : new ReviewList(cx);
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
