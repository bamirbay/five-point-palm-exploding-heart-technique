// The Linked PRs pane (right panel, ⌘⇧K): where you choose what the focused agent's review shows. First its own
// worktree, then its linked PRs (state.js groupsFor: its labels, its own branch's group, its sub-agents' PRs; each with
// its GitHub stack, else its base -> branch chain), each group from the one on main up, from any repo. A click chooses
// it (state.js choose) and opens the review tab; the Changes sidebar shows the same. Comments sent from a PR's review go
// to the agent and name the PR. Below: your other open PRs and stacks, to link (the same label agents set themselves
// with hc label).
import { div } from "gpui-kit";
import { h_flex, v_flex, Scrollbar } from "gpui-base";
import { exec, panes, spaces, theme } from "herdr";
import { target, groupsFor, allGroups, link, linkKey, openTab, viewOf, choose, commentsOf, stackUrl } from "./state.js";
import { C } from "./git.js";

const FAILED = new Set(["FAILURE", "ERROR"]), MERGED = "#a371f7";
// "[Area] [5/8] feat(api): add y" -> "add y".
const short = (title) => title.replace(/^(\[[^\]]*\]\s*)+/, "").replace(/^\w+(\([^)]*\))?!?:\s*/, "");
// A group's name: the [tag] or commit scope most of its titles share ("Entity Parsing", "coding-agent-insights"), else
// its first PR's title (a lone PR's title, always).
const tag = (title) => /^\[([^\]]+)\]/.exec(title)?.[1] ?? /^\w+\(([^)]+)\)!?:/.exec(title)?.[1] ?? null;
function groupName(prs) {
  const count = {};
  for (const p of prs) { const k = tag(p.title); if (k) count[k] = (count[k] ?? 0) + 1; }
  const [best, n] = Object.entries(count).sort((a, b) => b[1] - a[1])[0] ?? [];
  return prs.length > 1 && n * 2 > prs.length ? best : short(prs[0].title);
}
if (short("[Entity Parsing] [5/8] feat(api): expose x") !== "expose x" || short("fix: y") !== "y"
  || groupName([{ title: "[Entity Parsing] [5/8] feat(api): a" }, { title: "[Entity Parsing] [6/8] feat(api): b" }]) !== "Entity Parsing"
  || groupName([{ title: "feat(core): a" }, { title: "feat(cai): b" }, { title: "feat(cai): c" }]) !== "cai"
  || groupName([{ title: "feat(x): add a" }, { title: "feat(y): b" }]) !== "add a" || groupName([{ title: "[X] feat(a): b" }]) !== "b") throw new Error("group name self-check failed");
// [[repo, its items]], repos in the order they first appear.
const byRepo = (items, repoOf) => { const m = new Map(); for (const x of items) m.set(repoOf(x), [...(m.get(repoOf(x)) ?? []), x]); return [...m]; };
if (JSON.stringify(byRepo(["a1", "b1", "a2"], (x) => x[0])) !== '[["a",["a1","a2"]],["b",["b1"]]]') throw new Error("byRepo self-check failed");

// The persisted names stay "stack": the panel's view id, my-tabs.stack and the stack.* labels.
export class LinkedPane {
  constructor(cx) { this.handle = cx.focus_handle(); this.note = null; }
  command(name) { if (name === "focus") this.handle.focus(); }

  act(cx, f) {
    this.note = null;
    cx.spawn(async (cx) => { try { await f(); } catch (e) { this.note = String(e.message ?? e); } cx.notify(); });
  }

  render(cx) {
    const t = theme(), terminal = target().terminal, groups = groupsFor(terminal), picked = viewOf(terminal).pr?.url;
    const pane = panes().find((p) => p.terminal === terminal), tab = spaces().flatMap((s) => s.tabs).find((x) => x.id === pane?.tab);
    const chip = (id, label, action) => div().id(id).flex_none().px(6).py(1).rounded(4).border_1().border_color(t.border).text_size(12).text_color(t.dim)
      .cursor_pointer().hover((s) => s.bg(t.hover).text_color(t.foreground)).on_click((_e, cx) => { cx.stop_propagation(); action(cx); }).child(label);
    const dim = (text) => div().px(8).py(6).text_size(12).text_color(t.dim).child(text);

    // Line 1: position, title, the PR's number (opens it on GitHub). Line 2: the review state (or Draft, Merged, Closed)
    // in a fixed-width slot, then "<icon> CI", so CI lines up on every row; `extra` (a lone PR's group chips) and your
    // unsent comments on the right. One text size. Only open PRs with a local worktree open a review.
    const row = (si, extra = []) => (p, i, list) => {
      const open = p.state === "OPEN", drafts = p.dir ? commentsOf(`comments:${JSON.stringify([null, p.dir])}`).length : 0;
      const ci = open && p.ci ? (p.ci === "SUCCESS" ? ["✓", C.green] : FAILED.has(p.ci) ? ["✗", C.red] : ["●", C.amber]) : null;
      const [word, color] = p.state === "MERGED" ? ["Merged", MERGED] : p.state === "CLOSED" ? ["Closed", t.dim] : p.draft ? ["Draft", t.dim]
        : p.review === "APPROVED" ? ["Approved", C.green] : p.review === "CHANGES_REQUESTED" ? ["Changes requested", C.red] : ["Waiting on review", C.amber];
      return v_flex().id(`st-${si}-${p.url}`).flex_none().px(8).py(6).gap(3).rounded(7).text_size(12)
        .when(picked === p.url, (e) => e.bg(t.selected))
        .when(open && Boolean(p.dir), (e) => e.cursor_pointer().hover((s) => s.bg(t.hover)).on_click(() => { choose(terminal, p); openTab(); }))
        .when(open && !p.dir, (e) => e.opacity(0.5).tooltip("No local worktree for this branch"))
        .child(h_flex().gap(8).items_center()
          .child(div().w(18).flex_none().text_color(t.dim).child(list.length > 1 ? `${i + 1}` : ""))
          .child(div().flex_1().min_w(0).truncate().text_color(open ? t.foreground : t.dim).child(short(p.title)))
          .child(chip(`gh-${si}-${p.url}`, `#${p.number}`, () => { exec("open", [p.url]).catch(() => null); }).tooltip("Open on GitHub")))
        .child(h_flex().pl(26).gap(8).items_center()
          .child(div().w(116).flex_none().truncate().text_color(color).child(word))
          .child(h_flex().flex_1().min_w(0).gap(4).items_center().when(Boolean(ci), (e) => e.child(div().text_color(ci[1]).child(ci[0])).child(div().text_color(ci[1]).child("CI"))))
          .children(extra.filter(Boolean))
          .when(drafts > 0, (e) => e.child(div().flex_none().text_color(C.hunkText).child(`${drafts} unsent comment${drafts === 1 ? "" : "s"}`))));
    };
    // A group's line: name (a GitHub stack's name opens its page), then what goes on the right. Section headings and
    // Link rows share it; their repo's heading is above them.
    const repoHead = (id, repo) => div().id(id).flex_none().px(8).pt(10).pb(2).text_size(12).font_semibold().child(repo);
    const groupLine = (id, prs, name, ...right) => {
      const url = stackUrl(prs[0]);
      return h_flex().id(id).flex_none().h(28).px(8).gap(8).items_center()
        .child(h_flex().flex_1().min_w(0).child(div().id(`${id}-name`).min_w(0).truncate().text_size(12).text_color(t.muted).child(name)
          .when(Boolean(url), (e) => e.cursor_pointer().hover((s) => s.text_color(t.foreground)).tooltip("Open the stack on GitHub")
            .on_click((_e, cx) => { cx.stop_propagation(); exec("open", [url]).catch(() => null); }))))
        .children(right.filter(Boolean));
    };
    const linkRow = (s) => groupLine(`link-${s[0].url}`, s, groupName(s),
      chip(`do-link-${s[0].url}`, "Link", (cx) => this.act(cx, () => link(terminal, linkKey(s[0]), stackUrl(s[0]) ?? s.at(-1).url))));
    // A group of 2 or more PRs: a heading (its name, the sub-agent it came from, its GitHub stack's number), then its PRs.
    // A lone PR: its row, with those chips on line 2. Unlink when a label made it (not for the agent's own branch's group
    // or a sub-agent's).
    const unlink = (s, si) => s.key && chip(`unlink-${si}`, "Unlink", (cx) => this.act(cx, () => link(terminal, s.key, null)));
    const section = (s, si) => {
      const via = s.via && div().flex_none().text_size(11).text_color(t.dim).child(`from ${s.via}`);
      if (!s.prs.length) return [h_flex().id(`sec-${si}`).flex_none().h(28).px(8).gap(8).items_center()
        .child(div().flex_1().text_size(12).text_color(t.muted).child("Linked PR no longer open")).children([unlink(s, si)].filter(Boolean))];
      if (s.prs.length === 1) return s.prs.map(row(si, [via, unlink(s, si)]));
      return [groupLine(`sec-${si}`, s.prs, groupName(s.prs), via,
        s.prs[0].stack && chip(`gh-stack-${si}`, `#${s.prs[0].stack}`, () => { exec("open", [stackUrl(s.prs[0])]).catch(() => null); }).tooltip("Open the stack on GitHub"), unlink(s, si)).mt(4),
      ...s.prs.map(row(si))];
    };
    const shown = new Set(groups.flatMap((s) => s.prs.map((p) => p.url)));
    const others = terminal ? allGroups().filter((s) => !shown.has(s[0].url)) : [];
    const who = tab?.name || pane?.program?.name || terminal;
    const status = !terminal ? "Focus an agent" : !groups.length ? "No linked PRs" : `comments go to ${who}`;
    const label = (text) => div().px(8).pt(16).pb(4).text_size(11).text_color(t.dim).child(text);
    // The agent's own changes: what its review shows unless a linked PR is chosen.
    const own = terminal && h_flex().id("own").flex_none().h(28).px(8).gap(8).items_center().rounded(7).cursor_pointer()
      .when(!picked, (e) => e.bg(t.selected)).hover((s) => s.bg(t.hover)).on_click(() => { choose(terminal, null); openTab(); })
      .child(div().flex_none().text_size(12).font_semibold().child("This worktree"))
      .child(div().flex_1().min_w(0).truncate().text_size(12).text_color(t.muted).child(pane?.branch ?? ""));
    const linked = byRepo(groups.map((s, si) => [s, si]), ([s]) => s.prs[0]?.repo ?? "")
      .flatMap(([repo, list]) => [...(repo ? [repoHead(`repo-${repo}`, repo)] : []), ...list.flatMap(([s, si]) => section(s, si))]);
    const toLink = byRepo(others, (s) => s[0].repo).flatMap(([repo, list]) => [repoHead(`link-repo-${repo}`, repo), ...list.map(linkRow)]);
    const body = [...(own ? [own] : []), ...linked, ...(others.length ? [label(groups.length ? "Link another" : "Link one of your PRs"), ...toLink] : [])];
    if (terminal && !groups.length && !others.length) body.push(dim("You have no open PRs."));

    return v_flex().id("stack").size_full().min_h(0).rounded(10).overflow_hidden().bg(t.background).border_1().border_color(t.border)
      .text_color(t.foreground).text_size(13).track_focus(this.handle)
      .child(h_flex().h(42).flex_none().px(14).gap(8).items_center().border_b(1).border_color(t.border)
        .child(div().font_semibold().flex_none().child("Linked PRs"))
        .child(div().flex_1().min_w(0).truncate().text_size(11.5).text_color(t.dim).child(status)))
      .when(Boolean(this.note), (e) => e.child(div().px(10).py(6).text_size(11).text_color(C.red).child(this.note)))
      .child(div().flex_1().min_h(0).relative()
        .child(v_flex().id("stack-list").absolute().inset_0().overflow_y_scroll().p(6).gap(2).children(body))
        .child(Scrollbar.vertical("stack-list").absolute().inset_0()));
  }
}
