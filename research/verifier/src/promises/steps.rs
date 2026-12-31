//! The promises that hold across a step and across cameras, 9 to 14 of the design. Each compares two looks at one screen:
//! before and after a press, a desk and a phone, the page before and after it was scrolled. All of them are "may be": a panel,
//! a move or a button that is missing can each be meant. No component is named here; what the table says of one is asked of it.
use super::{Area, Page, capital, prop, short};
use crate::drawn::{Screen, State};
use crate::table::{Facts, Table};
use std::collections::{HashMap, HashSet};

pub struct Step {
    /// The frame the report is about, by its place in the screen.
    pub state: usize,
    pub promise: usize,
    /// The element, so that one thing with one fault is said once for each camera. 0: the page as a whole.
    pub key: u32,
    pub path: String,
    pub message: String,
}

/// A gap this wide between a panel and what opened it is still touching: an arrow and an offset fit in it.
const TOUCHES: f64 = 24.0;
/// Less than this much of each other is a border laid on a border, not covering.
const LAPS: f64 = 4.0;
/// A wrapper this much higher than what was pressed is still the same control, such as the field around a button in it. A
/// part with a screen's usual padding around one button is higher than that.
const WRAPPER: f64 = 16.0;
/// A move that a person sees. The same as the hair of the other promises.
const MOVED: f64 = 1.0;
/// What changes for ever says so with its role (the design, "Certain, or may be").
const LIVE: [&str; 4] = ["timer", "log", "marquee", "progressbar"];

#[derive(Clone, Copy, PartialEq)]
enum Opens {
    Beside,
    Over,
}

/// The part of a group that folded when another opened, and stayed folded.
struct Folded {
    /// What left the page with it, by node of the page the step was taken from.
    gone: HashSet<usize>,
    /// The top of what left, and the room that was given back.
    top: f64,
    room: f64,
}

/// Two looks at the same page: which node of the first each node of the second is. By key; what was drawn anew under another
/// key is known by looking the same.
struct Pair {
    was: Vec<Option<usize>>,
    is: Vec<Option<usize>>,
}

impl<'a> Page<'a> {
    fn facts<'t>(&'t self, i: usize, table: &'t Table) -> impl Iterator<Item = &'t Facts> + 't {
        self.nodes[i].names.iter().filter_map(|n| table.components.get(&n.name))
    }
    /// What kind of part that lies over the page this is, by its component or by its role. A component's own word counts first:
    /// a popover is read as a dialog, and stands beside its button.
    fn panel(&self, i: usize, table: &Table) -> Option<Opens> {
        if !self.element(i) {
            return None;
        }
        let said = self.facts(i, table).find_map(|f| match f.opens.as_deref() {
            Some("beside") => Some(Opens::Beside),
            Some("over") => Some(Opens::Over),
            _ => None,
        });
        said.or_else(|| match prop(&self.nodes[i], "role") {
            Some("menu" | "listbox" | "tooltip") => Some(Opens::Beside),
            Some("dialog" | "alertdialog") => Some(Opens::Over),
            _ if self.nodes[i].tag == "dialog" || self.says(i, "aria-modal", "true") => Some(Opens::Over),
            _ => None,
        })
    }
    fn out_of_flow(&self, i: usize) -> bool {
        matches!(self.nodes[i].pos.as_str(), "absolute" | "fixed") || self.nodes[i].tag == "dialog" || self.nodes[i].props.contains_key("popover")
    }
    fn any_up(&self, i: usize, test: impl Fn(usize) -> bool) -> bool {
        self.with_up(i).any(test)
    }
    /// Words, a picture or a control: what a person sees move.
    fn thing(&self, i: usize) -> bool {
        self.nodes[i].seen && self.content_of_its_own(i) && !self.for_readers_only(i)
    }
    /// A part that changes on its own, and says so.
    fn live(&self, i: usize) -> bool {
        self.any_up(i, |n| prop(&self.nodes[n], "role").is_some_and(|r| LIVE.contains(&r)) || self.nodes[n].tag == "progress")
    }
    /// What comes and goes by itself: a message that is announced.
    fn passing_by(&self, i: usize, table: &Table) -> bool {
        self.any_up(i, |n| {
            matches!(prop(&self.nodes[n], "role"), Some("status" | "alert")) || self.nodes[n].props.contains_key("aria-live") || self.facts(n, table).any(|f| f.passing)
        })
    }
    fn tooltip(&self, i: usize, table: &Table) -> bool {
        self.any_up(i, |n| self.says(n, "role", "tooltip") || self.facts(n, table).any(|f| f.by_pointing))
    }
    /// Not asked about where it stands: what moves by itself, what only a screen reader has, the inside of a drawing.
    fn not_placed(&self, i: usize, table: &Table) -> bool {
        self.any_up(i, |n| self.nodes[n].turned) || self.up(i).any(|n| self.nodes[n].tag == "svg") || self.live(i) || self.passing_by(i, table) || self.for_readers_only(i)
    }
    /// Where a box stands in the window.
    fn in_window(&self, i: usize) -> Area {
        let [x, y, w, h] = self.nodes[i].place;
        Area::of([x - self.scrolled.0, y - self.scrolled.1, w, h])
    }
    /// Parked beside the window, where nobody sees it.
    fn parked(&self, i: usize) -> bool {
        let a = self.in_window(i);
        a.r <= MOVED || a.l >= self.window.0 - MOVED
    }

    fn sign(&self, i: usize) -> (&str, Option<&str>, Option<&str>) {
        let n = &self.nodes[i];
        (&n.tag, n.text.as_deref(), n.name.as_deref())
    }

    fn pair(&self, before: &Page) -> Pair {
        let keys: HashMap<u32, usize> = before.nodes.iter().enumerate().map(|(i, n)| (n.key, i)).collect();
        let mut was: Vec<Option<usize>> = self.nodes.iter().map(|n| keys.get(&n.key).copied()).collect();
        let mut is = vec![None; before.nodes.len()];
        for (i, w) in was.iter().enumerate() {
            if let Some(w) = w {
                is[*w] = Some(i);
            }
        }
        // Drawn anew: a thing under a new key that looks as one that is gone.
        let mut gone: HashMap<_, Vec<usize>> = HashMap::new();
        for b in (0..before.nodes.len()).rev() {
            if is[b].is_none() && before.nodes[b].seen && before.content_of_its_own(b) {
                gone.entry(before.sign(b)).or_default().push(b);
            }
        }
        for i in 0..self.nodes.len() {
            if was[i].is_none()
                && self.nodes[i].seen
                && self.content_of_its_own(i)
                && let Some(b) = gone.get_mut(&self.sign(i)).and_then(Vec::pop)
            {
                was[i] = Some(b);
                is[b] = Some(i);
            }
        }
        Pair { was, is }
    }

    /// What can be seen now and could not before the step.
    fn brought(&self, before: &Page, pair: &Pair) -> Vec<bool> {
        (0..self.nodes.len()).map(|i| self.nodes[i].seen && pair.was[i].is_none_or(|w| !before.nodes[w].seen)).collect()
    }

    /// The parts that lie over the page and were brought, each the outermost of its kind: the known ones, and then what is
    /// only placed over the page.
    fn panels(&self, new: &[bool], table: &Table) -> Vec<(usize, Option<Opens>)> {
        let outer = |i: usize, test: &dyn Fn(usize) -> bool| !self.up(i).any(|n| new[n] && test(n));
        let known = |n: usize| self.panel(n, table).is_some();
        let mut out: Vec<(usize, Option<Opens>)> =
            (0..self.nodes.len()).filter(|&i| new[i] && known(i) && outer(i, &known) && !self.for_readers_only(i)).map(|i| (i, self.panel(i, table))).collect();
        let placed = |n: usize| self.element(n) && self.out_of_flow(n);
        for i in 0..self.nodes.len() {
            if !new[i] || !placed(i) || !outer(i, &placed) || self.for_readers_only(i) {
                continue;
            }
            let related = out.iter().any(|&(p, _)| self.any_up(p, |n| n == i) || self.any_up(i, |n| n == p));
            if !related && self.below(i).iter().any(|&n| self.thing(n)) {
                out.push((i, None));
            }
        }
        out
    }

    fn find_opener(&self, before: &Page, pair: &Pair, state: &State) -> Option<usize> {
        let name = state.opener.as_deref()?;
        let was = before.nodes.iter().position(|n| n.name.as_deref() == Some(name))?;
        pair.is[was]
    }

    /// A sheet or a drawer: it stands against an edge of the window and takes the whole of that edge.
    fn against_an_edge(&self, i: usize) -> bool {
        let a = self.in_window(i);
        let (w, h) = self.window;
        a.w() >= w - 2.0 && (a.t <= MOVED || a.b >= h - MOVED) || a.h() >= h - 2.0 && (a.l <= MOVED || a.r >= w - MOVED)
    }

    // ---- 9. What opens touches what opened it, and does not cover it.

    fn touches(&self, opener: usize, panels: &[(usize, Option<Opens>)], table: &Table, out: &mut Vec<(usize, String)>) {
        let controls = prop(&self.nodes[opener], "aria-controls").and_then(|id| self.with_id(id));
        let beside: Vec<usize> = panels.iter().filter(|p| p.1 == Some(Opens::Beside)).map(|p| p.0).collect();
        // Where the opener says which part is its own, only that one is judged.
        let its = |p: usize| controls.is_some_and(|c| self.any_up(c, |n| n == p) || self.any_up(p, |n| n == c));
        let named = beside.iter().any(|&p| its(p));
        for &p in &beside {
            if named && !its(p) || self.any_up(opener, |n| n == p) || self.against_an_edge(p) {
                continue;
            }
            // A tooltip that something else is described by is that thing's, such as one on the button that took the focus.
            if self.tooltip(p, table) {
                let ids: HashSet<&str> = std::iter::once(p).chain(self.below(p)).filter_map(|n| prop(&self.nodes[n], "id")).collect();
                let described: Vec<usize> =
                    (0..self.nodes.len()).filter(|&n| prop(&self.nodes[n], "aria-describedby").is_some_and(|d| d.split_whitespace().any(|id| ids.contains(id)))).collect();
                if !described.is_empty() && !described.iter().any(|&d| self.any_up(d, |n| n == opener) || self.any_up(opener, |n| n == d)) {
                    continue;
                }
            }
            let panel = Area::of(self.nodes[p].place);
            let pressed = Area::of(self.nodes[opener].place);
            let (w, h) = panel.shared(&pressed);
            if w > LAPS && h > LAPS && !self.any_up(p, |n| n == opener) {
                // With room on no side, lying on the opener is the only way to stay in the window.
                let (of, (wide, high)) = (self.in_window(opener), self.window);
                let room = of.t >= panel.h() - MOVED || high - of.b >= panel.h() - MOVED || of.l >= panel.w() - MOVED || wide - of.r >= panel.w() - MOVED;
                if room {
                    out.push((p, format!("{} lies on {}, which opened it. Put it beside it.", capital(&self.called(p)), self.called(opener))));
                }
                continue;
            }
            // What it may stand against: the opener, a wrapper that is hardly larger, and what the table calls an anchor.
            // A wrapper that draws no box of its own can be a whole row of the page: with the panel farther from the opener than it
            // is wide, it stands against the row and not against what was pressed.
            let away = (-w).max(-h).max(0.0);
            let near = away <= panel.w();
            let wrappers = self.up(opener).take_while(|&n| n > 0 && self.nodes[n].place[3] <= pressed.h() + WRAPPER).filter(|&n| near || self.nodes[n].framed);
            // Of a field without a line of its own, also the box with a line around it that holds it: the field as a person sees it.
            let field = matches!(self.nodes[opener].tag.as_str(), "input" | "textarea") || self.role(opener) == "combobox";
            // With many values and large text it is as high as half a phone, so its height does not tell it from a card: a card that
            // holds another field does.
            let one_field = |n: usize| !self.below(n).iter().any(|&o| o != opener && matches!(self.nodes[o].tag.as_str(), "input" | "textarea" | "select") && self.nodes[o].seen);
            let frame = self.up(opener).find(|&n| self.nodes[n].framed).filter(|&n| field && !self.nodes[opener].framed && self.nodes[n].place[3] <= self.window.1 && one_field(n));
            let anchors = (0..self.nodes.len()).filter(|&n| self.nodes[n].seen && self.facts(n, table).any(|f| f.anchor));
            let gap = std::iter::once(opener)
                .chain(wrappers)
                .chain(frame)
                .chain(anchors)
                .map(|n| {
                    let (w, h) = panel.shared(&Area::of(self.nodes[n].place));
                    (-w).max(-h).max(0.0)
                })
                .fold(f64::MAX, f64::min);
            if gap > TOUCHES {
                out.push((p, format!("{} opens {gap:.0} pixels away from {}, which opened it. Let it stand against it.", capital(&self.called(p)), self.called(opener))));
            }
        }
    }

    // ---- 10. What opens is whole inside the window.

    fn whole(&self, panels: &[(usize, Option<Opens>)], new: &[bool], out: &mut Vec<(usize, String)>) {
        let (width, height) = self.window;
        for &(p, _) in panels {
            // What unfolds in the flow of the page is reached by scrolling, as all of the page is.
            if !self.any_up(p, |n| self.out_of_flow(n)) {
                continue;
            }
            // What a part that scrolls holds can be brought into view; what a part cuts off cannot.
            let shown = self.shown(p, Area::of(self.nodes[p].place));
            if shown.lost.0 > MOVED || shown.lost.1 > MOVED {
                let cut = shown.lost.0.max(shown.lost.1);
                out.push((p, format!("{} is cut by {cut:.0} pixels by what holds it. Draw it outside that part, or make the part larger.", capital(&self.called(p)))));
                continue;
            }
            // A part that scrolls and was there before cuts what is placed in it, as the foot of a table cuts a menu of its last
            // row. A layer that came with the panel and scrolls it is the panel's own.
            let scrolls = |n: usize| self.nodes[n].over.as_ref().is_some_and(|o| o.iter().any(|h| h == "s"));
            if self.any_up(p, |n| new[n] && self.out_of_flow(n)) && !self.up(p).any(|n| new[n] && scrolls(n)) {
                let seen = self.seen_part(p, Area::of(self.nodes[p].place));
                let cut = (self.nodes[p].place[2] - seen.w()).max(self.nodes[p].place[3] - seen.h());
                if cut > MOVED {
                    out.push((p, format!("{} is cut by {cut:.0} pixels by the part that scrolls around it. Draw it outside that part.", capital(&self.called(p)))));
                    continue;
                }
            }
            let a = shown.area;
            let (x, y) = self.scrolled;
            let worst = [(x - a.l, "left"), (a.r - x - width, "right"), (y - a.t, "top"), (a.b - y - height, "bottom")].into_iter().max_by(|a, b| a.0.total_cmp(&b.0)).unwrap();
            if worst.0 > MOVED {
                out.push((
                    p,
                    format!(
                        "{} opens {:.0} pixels past the {} of the window. Let it open where there is room, or make it scroll within the window.",
                        capital(&self.called(p)),
                        worst.0,
                        worst.1
                    ),
                ));
            }
        }
    }

    // ---- 11. When something opens, nothing else moves.

    /// How far a thing has moved, on the page and in the window alike. What stays in the window while the page is scrolled
    /// moves on the page only, and what goes with the page moves in the window only: neither has moved.
    fn moved(&self, i: usize, before: &Page, b: usize) -> (f64, f64) {
        let (now, then) = (self.nodes[i].place, before.nodes[b].place);
        let page = (now[0] - then[0], now[1] - then[1]);
        let window = (page.0 - (self.scrolled.0 - before.scrolled.0), page.1 - (self.scrolled.1 - before.scrolled.1));
        let less = |a: f64, b: f64| if a.abs() <= b.abs() { a } else { b };
        (less(page.0, window.0), less(page.1, window.1))
    }

    fn nothing_else_moves(
        &self,
        before: &Page,
        pair: &Pair,
        new: &[bool],
        panels: &[(usize, Option<Opens>)],
        opener: Option<usize>,
        table: &Table,
        out: &mut Vec<(usize, String)>,
    ) {
        let (now, then) = (&self.nodes[0], &before.nodes[0]);
        // A scroll bar that comes or goes because the page grew gives the whole page another width.
        let (Some(a), Some(b)) = (now.page, then.page) else { return };
        let free = now.locked.is_some_and(|l| !l[1]) && then.locked.is_some_and(|l| !l[1]);
        // The body is as wide as the window leaves it: the room a scroll bar takes is seen there.
        if (now.place[2] - then.place[2]).abs() > MOVED && free && (a[3] > self.window.1 + MOVED) != (b[3] > before.window.1 + MOVED) {
            return;
        }
        let of_opener = |i: usize| opener.is_some_and(|o| self.any_up(i, |n| n == o));
        // Where new content takes room in the flow of the page: what stands from there down may move down or up to make it.
        // New are elements and words that were not seen, and words that were changed where they stand.
        let changed = |i: usize| self.nodes[i].text.is_some() && pair.was[i].is_some_and(|w| before.nodes[w].text != self.nodes[i].text);
        // Other words on as many lines, such as a count, make no room.
        let taller = |i: usize| pair.was[i].is_some_and(|w| (before.nodes[w].place[3] - self.nodes[i].place[3]).abs() > MOVED);
        let room = (1..self.nodes.len())
            .filter(|&i| (new[i] || changed(i) && taller(i)) && self.nodes[i].seen && !of_opener(i) && !self.not_placed(i, table))
            .filter(|&i| {
                // The new part of its chain: nothing there lies over the page.
                let chain = std::iter::once(i).chain(self.up(i).take_while(|&n| new[n]));
                chain.into_iter().all(|n| !self.out_of_flow(n) && self.panel(n, table).is_none())
            })
            .map(|i| self.nodes[i].place[1])
            .fold(f64::MAX, f64::min);
        // What unfolds may fold another part, and a tab puts one panel in the place of another: what stood from there down moves
        // too. What has a popup or opens over the page takes nothing away from it. A mark placed in what unfolds is not over the page.
        let has_popup = opener.is_some_and(|o| prop(&self.nodes[o], "aria-haspopup").is_some_and(|p| p != "false") || self.role(o) == "combobox");
        let over = panels.iter().any(|&(p, _)| self.with_up(p).take_while(|&n| new[n]).last().is_some_and(|n| self.out_of_flow(n)));
        let gone = |b: usize| before.nodes[b].seen && pair.is[b].is_none_or(|i| !self.nodes[i].seen);
        let was_opener = opener.and_then(|o| pair.was[o]);
        let folded = (1..before.nodes.len())
            .filter(|&b| !has_popup && !over && opener.is_some() && gone(b) && !before.not_placed(b, table) && !before.any_up(b, |n| Some(n) == was_opener))
            .filter(|&b| !before.with_up(b).take_while(|&n| gone(n)).any(|n| before.out_of_flow(n)))
            .map(|b| before.nodes[b].place[1])
            .fold(f64::MAX, f64::min);
        let room = room.min(folded);
        let mut moved: Vec<(usize, f64, f64)> = vec![];
        for i in 1..self.nodes.len() {
            let Some(b) = pair.was[i] else { continue };
            // What is inside what opened is not "something else", also where it says the same as a thing that left.
            let inside = panels.iter().any(|&(p, _)| self.any_up(i, |n| n == p));
            if new[i] || inside || !self.thing(i) || !before.thing(b) || changed(i) || of_opener(i) || self.not_placed(i, table) || self.parked(i) && before.parked(b) {
                continue;
            }
            let (x, y) = self.moved(i, before, b);
            if x.abs() <= MOVED && (y.abs() <= MOVED || before.nodes[b].place[1] >= room - MOVED) {
                continue;
            }
            moved.push((i, x, y));
        }
        // The page was scrolled, though something opened over it: everything left the place where the person was looking.
        let by = (self.scrolled.0 - before.scrolled.0, self.scrolled.1 - before.scrolled.1);
        let by = if by.0.abs() > by.1.abs() { by.0 } else { by.1 };
        if moved.is_empty() && over && by.abs() > MOVED {
            let left = (1..self.nodes.len()).find(|&i| {
                let Some(b) = pair.was[i] else { return false };
                let (now, then) = (self.in_window(i), before.in_window(b));
                let was_in_view = then.b > 0.0 && then.t < before.window.1;
                !new[i] && self.thing(i) && before.thing(b) && was_in_view && !self.not_placed(i, table) && ((now.t - then.t).abs() > MOVED || (now.l - then.l).abs() > MOVED)
            });
            if let Some(i) = left {
                out.push((
                    i,
                    format!(
                        "The page was scrolled by {:.0} pixels when this opened, and {} is not where it was. Let it open without scrolling the page.",
                        by.abs(),
                        self.called(i)
                    ),
                ));
            }
        }
        if let Some(&(first, x, y)) = moved.first() {
            let way = if y.abs() >= x.abs() {
                if y > 0.0 { "down" } else { "up" }
            } else if x > 0.0 {
                "to the right"
            } else {
                "to the left"
            };
            let others = match moved.len() - 1 {
                0 => String::new(),
                1 => " One other thing moved too.".into(),
                n => format!(" {n} other things moved too."),
            };
            out.push((
                first,
                format!(
                    "{} moved {way} by {:.0} pixels when this opened.{others} What opens takes no room from what is there.",
                    capital(&self.called(first)),
                    x.abs().max(y.abs())
                ),
            ));
        }
    }

    /// What says that it unfolds a part of the page: not the way to a popup.
    fn unfolds(&self, i: usize) -> bool {
        let plain = prop(&self.nodes[i], "aria-haspopup").is_none_or(|p| p == "false") && self.role(i) != "combobox";
        plain && (self.nodes[i].props.contains_key("aria-expanded") || self.nodes[i].tag == "summary")
    }

    /// Shows something beside its own summary.
    fn details_open(&self, summary: usize) -> bool {
        self.nodes[summary].parent.is_some_and(|d| self.children[d].iter().any(|&c| c != summary && self.nodes[c].seen))
    }

    /// Where only one part of a group is open at a time: the part that folded when `opener` opened, and is folded still.
    /// `self` is the page after closing. Nothing is found where the other parts stay open, nor where what opened is a panel,
    /// such as a menu whose button says only that it is expanded.
    fn folded_with(&self, origin: &Page, pair: &Pair, opened: &Page, during: &Pair, opener: usize, table: &Table) -> Option<Folded> {
        let new = opened.brought(origin, during);
        // A panel lies over the page. A tooltip is not what the button opens: it shows because the button has the focus.
        let opens_a_panel = opened
            .panels(&new, table)
            .iter()
            .any(|&(p, kind)| kind.is_some() && !opened.tooltip(p, table) && opened.with_up(p).take_while(|&n| new[n]).any(|n| opened.out_of_flow(n)));
        if !origin.unfolds(opener) || opens_a_panel {
            return None;
        }
        let folded = |page: &Page, i: Option<usize>, b: usize| {
            i.is_some_and(|i| if origin.nodes[b].tag == "summary" { !page.details_open(i) } else { page.says(i, "aria-expanded", "false") })
        };
        let other = (0..origin.nodes.len()).find(|&b| {
            let was_open = if origin.nodes[b].tag == "summary" { origin.details_open(b) } else { origin.says(b, "aria-expanded", "true") };
            b != opener && origin.unfolds(b) && was_open && folded(opened, during.is[b], b) && folded(self, pair.is[b], b)
        })?;
        // The part that holds both, and what stands around the folded one's button within it, the nearest first.
        let group = origin.up(opener).find(|&g| origin.any_up(other, |n| n == g))?;
        let around: Vec<usize> = origin.with_up(other).take_while(|&n| n != group).collect();
        let at = *around.last()?;
        let gone = |root: usize| -> HashSet<usize> {
            std::iter::once(root).chain(origin.below(root)).filter(|&b| origin.nodes[b].seen && pair.is[b].is_none_or(|i| !self.nodes[i].seen)).collect()
        };
        // What leaves the button itself, such as a mark that says it is open, does not say where its part is. But where the
        // button is less high without it, that is its part, as in a branch of a tree, which holds its own.
        let holds = pair.is[other].is_some_and(|i| origin.nodes[other].place[3] - self.nodes[i].place[3] > MOVED);
        let mark = if holds { HashSet::new() } else { gone(other) };
        let part = |n: usize| -> HashSet<usize> { &gone(n) - &mark };
        // What the button says is its part; or else what left from nearest around it, or right after it. Not all that left
        // from the column or the section it stands in: that is no part of it.
        let mut left = match prop(&origin.nodes[other], "aria-controls").and_then(|id| origin.with_id(id)) {
            Some(named) => part(named),
            None => around.iter().map(|&n| part(n)).find(|g| !g.is_empty()).unwrap_or_default(),
        };
        if left.is_empty() {
            let after = origin.children[group].iter().copied().skip_while(|&c| c != at).skip(1).find(|&c| origin.element(c));
            left = after.map(part).unwrap_or_default();
        }
        let top = left.iter().map(|&b| origin.nodes[b].place[1]).fold(f64::MAX, f64::min);
        // How far the button that was pressed came up says it best, where it stood below. Else how much less high the group is.
        // One that did not come up says nothing, such as a button lower down in another column.
        let up = pair.is[opener].filter(|_| origin.nodes[opener].place[1] >= top).map(|i| -self.moved(i, origin, opener).1).filter(|&up| up > MOVED);
        let room = up.or(pair.is[group].map(|i| origin.nodes[group].place[3] - self.nodes[i].place[3])).unwrap_or(0.0).max(0.0);
        (!left.is_empty()).then_some(Folded { gone: &left | &mark, top, room })
    }

    // ---- 12. In `closed again`, what opened is gone and the rest is as at `rest`, box for box.

    /// A painted layer over the page, with or without words: the shade of a dialog. One parked outside the window is away.
    fn layer_left(&self, i: usize) -> bool {
        let (w, h) = self.in_window(i).shared(&Area::of([0.0, 0.0, self.window.0, self.window.1]));
        w > MOVED && h > MOVED && self.element(i) && self.nodes[i].seen && !self.nodes[i].clear && self.nodes[i].fill && self.out_of_flow(i)
    }

    /// `self` is the page after closing, `origin` the page the step was taken from, `opened` the page while it was open.
    fn closed_as_it_was(&self, origin: &Page, opened: &Page, table: &Table, state: &State) -> Option<(Option<usize>, String)> {
        let pair = self.pair(origin);
        let during = opened.pair(origin);
        let open_new = opened.brought(origin, &during);
        let pressed = state.opener.as_deref().and_then(|name| origin.nodes.iter().position(|n| n.name.as_deref() == Some(name)));
        let folded = pressed.and_then(|o| self.folded_with(origin, &pair, opened, &during, o, table));
        let opener = opened.find_opener(origin, &during, state).and_then(|o| {
            let key = opened.nodes[o].key;
            self.nodes.iter().position(|n| n.key == key)
        });
        // What only shows because the focus is back on the opener: its tooltip, and what it is described by.
        let described: HashSet<usize> =
            opener.map_or_else(HashSet::new, |o| prop(&self.nodes[o], "aria-describedby").unwrap_or("").split_whitespace().filter_map(|id| self.with_id(id)).collect());
        // A part that says it is busy stays on purpose. Only that part: a list that loads inside a panel does not hold the panel.
        let busy = |page: &Page, n: usize| page.says(n, "aria-busy", "true");
        let beside = |page: &Page, i: usize, described: &HashSet<usize>| {
            page.tooltip(i, table) || page.live(i) || page.passing_by(i, table) || page.any_up(i, |n| described.contains(&n) || busy(page, n))
        };
        let keys: HashSet<u32> = opened.nodes.iter().enumerate().filter(|&(i, _)| open_new[i]).map(|(_, n)| n.key).collect();
        let of_opener = |i: usize| opener.is_some_and(|o| self.any_up(i, |n| n == o));
        // The shade of a part that stays because it is busy stays with it.
        let held = (1..self.nodes.len()).any(|i| self.nodes[i].seen && keys.contains(&self.nodes[i].key) && busy(self, i));
        let still = (1..self.nodes.len()).find(|&i| {
            (self.thing(i) || !held && !of_opener(i) && self.layer_left(i))
                && keys.contains(&self.nodes[i].key)
                && !beside(self, i, &described)
                && pair.was[i].is_none_or(|w| !origin.nodes[w].seen)
        });
        if let Some(i) = still {
            return Some((Some(i), format!("{} is still there after closing what opened it.", capital(&self.called(i)))));
        }
        let (x, y) = (self.scrolled.0 - origin.scrolled.0, self.scrolled.1 - origin.scrolled.1);
        if x.abs() > MOVED || y.abs() > MOVED {
            return Some((None, format!("After closing, the page is scrolled {:.0} pixels from where it was. Give the focus back without scrolling.", x.abs().max(y.abs()))));
        }
        for i in 1..self.nodes.len() {
            if !self.thing(i) || self.not_placed(i, table) || of_opener(i) || beside(self, i, &described) {
                continue;
            }
            let Some(b) = pair.was[i].filter(|&b| origin.nodes[b].seen) else {
                return Some((Some(i), format!("{} is there after closing, and was not before.", capital(&self.called(i)))));
            };
            if self.nodes[i].text != origin.nodes[b].text {
                continue;
            }
            let (x, y) = self.moved(i, origin, b);
            let (w, h) = (self.nodes[i].place[2] - origin.nodes[b].place[2], self.nodes[i].place[3] - origin.nodes[b].place[3]);
            // What stood below the folded part comes up by just the room that the part gave back.
            let below = folded.as_ref().is_some_and(|f| origin.nodes[b].place[1] >= f.top - MOVED && (y + f.room).abs() <= MOVED);
            let y = if below { 0.0 } else { y };
            let by = [x, y, w, h].into_iter().fold(0.0, |m: f64, d| m.max(d.abs()));
            if by > MOVED {
                return Some((Some(i), format!("{} is {by:.0} pixels from how it was before, after closing. Put everything back as it was.", capital(&self.called(i)))));
            }
        }
        // Seen before and nowhere now.
        let lost = (1..origin.nodes.len()).find(|&b| {
            let away = pair.is[b].is_none_or(|i| !self.nodes[i].seen);
            origin.thing(b) && away && !folded.as_ref().is_some_and(|f| f.gone.contains(&b)) && !origin.not_placed(b, table) && !beside(origin, b, &HashSet::new())
        });
        lost.map(|b| (None, format!("{} is gone after closing, and was there before.", capital(&origin.called(b)))))
    }
}

// ---- 13. A thing to press at one width can be reached at the other. It holds both ways.

/// The words of a thing's name, without its role and number: the same at any width.
fn words_of(name: &str) -> Option<String> {
    let from = name.find('"')? + 1;
    let to = name.rfind('"')?;
    let words = name.get(from..to)?.trim().to_lowercase();
    (!words.is_empty()).then_some(words)
}

impl<'a> Page<'a> {
    /// A part that its component leaves out on this camera on purpose, as the table says of that component.
    fn left_out(&self, i: usize, camera: &str, table: &Table) -> bool {
        self.up(i).any(|n| {
            // Cut as the words of a name are: see `short` in `drawn/inside.mjs`.
            let cut = |w: &String| w.split_whitespace().collect::<Vec<_>>().join(" ").chars().take(40).collect::<String>().trim().to_lowercase();
            let of = |name: &str| self.nodes[n].names.iter().find_map(|m| m.options.get(name)).map(cut);
            self.facts(n, table).flat_map(|f| &f.left_out).any(|l| {
                l.on == camera
                    && (l.inside.is_empty() || self.up(i).take_while(|&m| m != n).any(|m| self.nodes[m].tag == l.inside))
                    && (l.named_by.is_empty() || self.nodes[i].parent == Some(n) && of(&l.named_by).is_some_and(|w| self.nodes[i].name.as_deref().and_then(words_of) == Some(w)))
            })
        })
    }
    /// What a person can press here: the node and the words it may be known by. Those of its name, which count hidden text
    /// too, and those a screen reader reads, which leave out a letter or a sign drawn beside them.
    fn presses(&self) -> Vec<(usize, Vec<String>)> {
        let across = self.nodes[0].page.map_or(self.window.0, |p| p[2].max(self.window.0));
        let held = self.nodes[0].locked.is_some_and(|l| l[0]);
        (0..self.nodes.len())
            .filter(|&i| {
                let node = &self.nodes[i];
                node.area.is_some() && node.seen && !node.clear && !node.disabled && !self.says(i, "aria-disabled", "true") && !self.put_away(i) && !self.for_readers_only(i)
            })
            // Parked beside or above the page, as a drawer that is shut is.
            .filter(|&i| {
                let [x, y, w, h] = self.nodes[i].place;
                // Cut away whole by what holds it, with nothing that scrolls it into view.
                let shown = self.shown(i, Area::of(self.nodes[i].place)).area;
                shown.w() > MOVED && shown.h() > MOVED && y + h > MOVED && x + w > MOVED && x < if held { self.window.0 } else { across } - MOVED
            })
            .filter_map(|i| {
                let read = self.read_as(i).to_lowercase().chars().take(40).collect::<String>().trim().to_string();
                let words: Vec<String> = self.nodes[i].name.as_deref().and_then(words_of).into_iter().chain(Some(read).filter(|w| !w.is_empty())).collect();
                (!words.is_empty()).then_some((i, words))
            })
            .collect()
    }
    /// The words of the choices of a list that the browser draws by itself, when the list is seen.
    fn choices(&self) -> Vec<String> {
        (0..self.nodes.len())
            .filter(|&i| self.nodes[i].tag == "option" && self.up(i).any(|n| self.nodes[n].tag == "select" && self.nodes[n].seen))
            .filter_map(|i| {
                let words = self.words(i).trim().to_lowercase();
                (!words.is_empty()).then_some(words)
            })
            .collect()
    }
}

fn reached_at_both(screen: &Screen, pages: &[Option<Page>], table: &Table, out: &mut Vec<Step>) {
    let of = |camera: &'static str| (0..screen.states.len()).filter(move |&i| screen.states[i].camera == camera);
    for (here, there, place) in [("desk", "phone", "a phone"), ("phone", "desk", "a desk")] {
        let at_rest = |camera: &'static str| of(camera).find(|&i| screen.states[i].frame == "rest").and_then(|i| pages[i].as_ref());
        let (Some(rest), Some(rest_there)) = (at_rest(here), at_rest(there)) else { continue };
        let reached: HashSet<String> = of(there).filter_map(|i| pages[i].as_ref()).flat_map(|p| p.presses().into_iter().flat_map(|p| p.1).chain(p.choices())).collect();
        let shown_there: HashSet<String> = rest_there.presses().into_iter().flat_map(|p| p.1).collect();
        let among = |set: &HashSet<String>, words: &[String]| words.iter().any(|w| set.contains(w));
        let mut said: HashSet<Vec<String>> = HashSet::new();
        let Some(state) = of(there).find(|&s| screen.states[s].frame == "rest") else { continue };
        let lacks = |page: &Page, i: usize| Step {
            state,
            promise: 13,
            key: page.nodes[i].key,
            path: page.nodes[i].path.clone(),
            message: format!("On {place} nothing reaches {}, which the other width shows: not on the page, and not in a menu or a drawer that the walk opened.", page.called(i)),
        };
        // What each opener brings. What is missing in a menu that both widths have is said for itself; a drawer's own close
        // button is a button, so only choices and links are asked.
        // What is a list to choose from there is not walked: what a choice brings is not known.
        let chosen: HashSet<String> = rest_there.choices().into_iter().collect();
        let mut inside: Vec<(usize, Vec<String>, Step)> = vec![];
        for (i, words) in rest.presses() {
            let name = rest.nodes[i].name.as_deref();
            for opened in of(here).filter(|&s| screen.states[s].frame == "open" && name.is_some() && screen.states[s].opener.as_deref() == name).filter_map(|s| pages[s].as_ref()) {
                for (n, its) in opened.presses() {
                    let choice = opened.role(n).starts_with("menuitem") || opened.role(n) == "link";
                    if choice && !rest.nodes.iter().any(|o| o.seen && o.key == opened.nodes[n].key) && !among(&chosen, &words) && !among(&reached, &its) {
                        inside.push((i, its, lacks(opened, n)));
                    }
                }
            }
            // Before the words are noted: the app's own thing with the same words is still asked for.
            if rest.left_out(i, there, table) || among(&reached, &words) || !said.insert(words) {
                continue;
            }
            // A list to choose from: what matters is that its choices are reached, not its label.
            let mut options = rest.below(i).into_iter().filter(|&n| rest.nodes[n].tag == "option").peekable();
            if rest.nodes[i].tag == "select" && options.peek().is_some() && options.all(|n| reached.contains(&rest.words(n).trim().to_lowercase())) {
                continue;
            }
            let node = &rest.nodes[i];
            // It folds what is there: nothing is reached through it.
            if rest.says(i, "aria-expanded", "true") {
                continue;
            }
            // It is the way to what the other width has: the button of a menu or of a drawer. Either something it brings is
            // shown there at once, or more than half of what it brings is reached there. A drawer's own close button is not.
            let holds = node.name.as_deref().is_some_and(|name| {
                of(here).filter(|&s| screen.states[s].frame == "open" && screen.states[s].opener.as_deref() == Some(name)).filter_map(|s| pages[s].as_ref()).any(|opened| {
                    let brought: Vec<Vec<String>> = opened
                        .presses()
                        .into_iter()
                        .filter(|&(n, _)| opened.nodes[n].key != node.key && !rest.nodes.iter().any(|o| o.seen && o.key == opened.nodes[n].key))
                        .map(|p| p.1)
                        .collect();
                    brought.iter().any(|w| among(&shown_there, w)) || 2 * brought.iter().filter(|w| among(&reached, w)).count() > brought.len()
                })
            });
            if holds {
                continue;
            }
            // Its whole menu is missing with it, and is not said again.
            inside.retain(|(o, ..)| *o != i);
            out.push(lacks(rest, i));
        }
        out.extend(inside.into_iter().filter_map(|(_, its, step)| said.insert(its).then_some(step)));
    }
}

// ---- 14. A part that scrolls does not jump when the page scrolls.

fn parts_stay_put(screen: &Screen, out: &mut Vec<Step>) {
    for (s, state) in screen.states.iter().enumerate() {
        if state.frame != "scrolled" {
            continue;
        }
        let Some(before) = screen.states.iter().find(|o| Some(&o.name) == state.from.as_ref() && o.camera == state.camera) else { continue };
        let page = |label: &str| label == "the page" || label == "the page sideways";
        if !state.at.iter().any(|(l, v)| page(l) && before.at.get(l).is_some_and(|b| (v - b).abs() > MOVED)) {
            continue;
        }
        let mut parts: Vec<&String> = state.at.keys().filter(|l| !page(l)).collect();
        parts.sort();
        for label in parts {
            let (now, Some(&then)) = (state.at[label], before.at.get(label)) else { continue };
            // It grew, and there is less left to scroll: it stands at its end.
            let ends = state.most.get(label).is_some_and(|&m| (m - now.abs()).abs() <= MOVED && before.most.get(label).is_some_and(|&b| b > m + MOVED));
            if (now - then).abs() > MOVED && !ends {
                out.push(Step {
                    state: s,
                    promise: 14,
                    key: 0,
                    path: label.clone(),
                    message: format!(
                        "The part that scrolls ({}) jumped by {:.0} pixels when the page was scrolled. Leave each part where the person left it.",
                        short(label),
                        (now - then).abs()
                    ),
                });
                break;
            }
        }
    }
}

/// The promises 9 to 14 of one screen, over all its frames.
pub fn screen(screen: &Screen, table: &Table) -> Vec<Step> {
    let pages: Vec<Option<Page>> = screen.states.iter().map(|s| Page::new(s, &table.line_up, screen.sample)).collect();
    let find = |name: Option<&String>, camera: &str| screen.states.iter().position(|s| Some(&s.name) == name && s.camera == camera);
    let mut out = vec![];
    for (s, state) in screen.states.iter().enumerate() {
        let Some(page) = &pages[s] else { continue };
        let add = |out: &mut Vec<Step>, promise: usize, found: Vec<(usize, String)>| {
            out.extend(found.into_iter().map(|(i, message)| Step { state: s, promise, key: page.nodes[i].key, path: page.nodes[i].path.clone(), message }));
        };
        match state.frame.as_str() {
            "open" | "deeper" => {
                // Where the walk had to scroll to the opener, the page as it stood then.
                let before = match &state.was {
                    Some(was) => Page::new(was, &table.line_up, screen.sample),
                    None => find(state.from.as_ref(), &state.camera).and_then(|f| Page::new(&screen.states[f], &table.line_up, screen.sample)),
                };
                let Some(before) = before else { continue };
                let pair = page.pair(&before);
                let new = page.brought(&before, &pair);
                let panels = page.panels(&new, table);
                let opener = page.find_opener(&before, &pair, state);
                if let Some(o) = opener.filter(|&o| page.nodes[o].seen) {
                    let mut found = vec![];
                    page.touches(o, &panels, table, &mut found);
                    add(&mut out, 9, found);
                }
                let mut found = vec![];
                page.whole(&panels, &new, &mut found);
                add(&mut out, 10, found);
                let mut found = vec![];
                page.nothing_else_moves(&before, &pair, &new, &panels, opener, table, &mut found);
                add(&mut out, 11, found);
            }
            "closed again" | "still open" => {
                let Some(opened) = find(state.from.as_ref(), &state.camera) else { continue };
                let Some(origin) = find(screen.states[opened].from.as_ref(), &state.camera) else { continue };
                let (Some(open_page), Some(origin)) = (&pages[opened], &pages[origin]) else { continue };
                if let Some((node, message)) = page.closed_as_it_was(origin, open_page, table, &screen.states[opened]) {
                    let (key, path) = node.map_or((0, "the page".to_string()), |i| (page.nodes[i].key, page.nodes[i].path.clone()));
                    out.push(Step { state: s, promise: 12, key, path, message });
                }
            }
            _ => {}
        }
    }
    reached_at_both(screen, &pages, table, &mut out);
    parts_stay_put(screen, &mut out);
    out
}
