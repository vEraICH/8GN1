//! Three checks that only a drawn page can answer (issue #221). They were written before the judge's answers about them were
//! read. They ask the table what a thing is, and the page where it stands and how large it is.
use super::{Check, Report};
use crate::tree::{Drawn, Id, Kind};
use std::collections::{HashMap, HashSet};

/// Half a pixel: less than that is rounding.
const SAME: f64 = 0.5;
/// Controls nearer than this stand together: a little over six steps of the theme's spacing.
const BESIDE: f64 = 24.0;
/// How far a block may move when the content comes, before a person sees it jump.
const JUMP: f64 = 4.0;
/// How far a placeholder may be from what replaces it. A bar is drawn lower than the line of text it stands for.
const NEAR: f64 = 8.0;

impl Check<'_> {
    fn look(&self, id: Id) -> Option<&Drawn> {
        self.tree.nodes[id].drawn.as_ref()
    }
    fn seen(&self, id: Id) -> Option<&Drawn> {
        self.look(id).filter(|d| d.seen)
    }
    fn key(&self, id: Id) -> Option<u32> {
        Some(self.look(id)?.key)
    }
    /// The elements of another camera's look, by the name that each is known by across cameras.
    fn by_name(&self) -> HashMap<&str, Id> {
        self.ids().rev().filter_map(|id| Some((self.look(id)?.name.as_deref()?, id))).collect()
    }
    /// What has the name of `id` in `other`, and whether that is sure: with one more or one less of a kind, numbers shift.
    fn namesake(&self, id: Id, other: &Check, names: &HashMap<&str, Id>) -> Option<(Id, bool)> {
        let mine = self.look(id)?;
        let &found = names.get(mine.name.as_deref()?)?;
        Some((found, other.look(found)?.of == mine.of))
    }
    /// The same elements in another look at the same page.
    fn by_key(&self) -> HashMap<u32, Id> {
        self.ids().rev().filter_map(|id| Some((self.key(id)?, id))).collect()
    }
    fn view_of(&self, id: Id) -> Id {
        self.tree.above(id).find(|&n| self.is(n, |f| f.view)).unwrap_or(0)
    }

    // ---- 0.2.0 rule 7, as drawn: controls that stand together have the same height.

    pub fn same_height_as_drawn(&self) -> (Vec<Report>, usize) {
        let (mut out, mut asked) = (vec![], 0);
        let controls: Vec<(Id, &Drawn)> = self.ids().filter(|&id| self.is(id, |f| f.height.is_some())).filter_map(|id| Some((id, self.seen(id)?))).collect();
        let mut done = vec![];
        for (i, &(b, on_b)) in controls.iter().enumerate() {
            for &(a, on_a) in &controls[..i] {
                let shared = (on_a.y + on_a.h).min(on_b.y + on_b.h) - on_a.y.max(on_b.y);
                let gap = (on_b.x - on_a.x - on_a.w).max(on_a.x - on_b.x - on_b.w);
                if shared < on_a.h.min(on_b.h) / 2.0 || !(-1.0..=BESIDE).contains(&gap) || self.view_of(a) != self.view_of(b) || self.tree.above(b).any(|n| n == a) {
                    continue;
                }
                asked += 1;
                if (on_a.h - on_b.h).abs() > SAME && !self.in_line_up(a) && !done.contains(&b) {
                    done.push(b);
                    let (one, other) = (self.tree.tag(b).unwrap_or_default(), self.tree.tag(a).unwrap_or_default());
                    out.push(self.report(
                        "same-height-drawn",
                        "0.2.0-rules.md, rule 7, as drawn",
                        b,
                        true,
                        format!("<{one}> is drawn {} pixels tall, beside a <{other}> of {}.", on_b.h, on_a.h),
                    ));
                }
            }
        }
        (out, asked)
    }

    // ---- table.md rule 5: on a phone a table scrolls sideways, its cells stay on one line, and no column is hidden.

    /// `self` is the page on a phone, `desk` the same page on a desk.
    pub fn table_on_a_phone(&self, desk: &Check) -> (Vec<Report>, usize) {
        let (mut out, mut asked) = (vec![], 0);
        let mut report = |id: Id, sure: bool, message: String| out.push(self.report("table-on-a-phone", "table.md, rule 5", id, sure, message));
        let on_desk = desk.by_name();
        let desk_says: HashSet<String> =
            desk.ids().filter(|&id| desk.is(id, |f| f.cell) && desk.seen(id).is_some()).map(|id| desk.words(id).trim().to_string()).filter(|said| !said.is_empty()).collect();
        for table in self.ids().filter(|&id| self.is(id, |f| f.table)) {
            let was = self.namesake(table, desk, &on_desk).and_then(|(id, _)| desk.seen(id));
            let Some(now) = self.seen(table) else {
                if was.is_some() {
                    asked += 1;
                    report(table, false, "The table is there on a desk and hidden on a phone. It should scroll sideways.".into());
                }
                continue;
            };
            asked += 1;
            let cells: Vec<Id> = self.below(table).into_iter().filter(|&n| self.is(n, |f| f.cell)).collect();
            // Hidden on the phone, seen on the desk. Where the table or the column is called otherwise on a desk, the cell has no
            // namesake there, and is known by its words. What it says may still be shown elsewhere in the row.
            let on_a_desk = |c: Id| match self.namesake(c, desk, &on_desk) {
                Some((d, _)) => desk.seen(d).is_some(),
                None => desk_says.contains(self.words(c).trim()),
            };
            let gone = cells.iter().filter(|&&c| self.seen(c).is_none() && on_a_desk(c));
            // A hidden heading is only a loss when what stands under it is one too.
            let (heads, gone): (Vec<Id>, Vec<Id>) = gone.copied().partition(|&c| self.is(c, |f| f.cell_text.is_empty()));
            let lost: Vec<Id> = gone
                .into_iter()
                .filter(|&c| {
                    let row = self.tree.above(c).find(|&n| self.is(n, |f| f.row)).unwrap_or(table);
                    let shown: String =
                        self.below(row).into_iter().filter(|&n| self.seen(n).is_some() && matches!(self.tree.nodes[n].kind, Kind::Text(_))).map(|n| self.words(n) + " ").collect();
                    let said = self.words(c);
                    said.trim().is_empty() || !shown.contains(said.trim())
                })
                .collect();
            // A match by name is certain only where no number can have shifted. Two tables in another order have the same counts,
            // so the two cells must say the same too.
            let sure = |c: Id| self.namesake(c, desk, &on_desk).is_some_and(|(d, sure)| sure && desk.words(d).trim() == self.words(c).trim());
            if let Some(&first) = lost.iter().find(|&&c| sure(c)).or(lost.first()) {
                let heads: Vec<String> = heads.iter().map(|&c| self.words(c).trim().to_string()).collect();
                report(
                    first,
                    sure(first),
                    format!(
                        "On a phone {} cells are hidden, and nothing else in their rows says what they said. Columns: {}.",
                        lost.len(),
                        if heads.is_empty() { "not named".into() } else { heads.join(", ") }
                    ),
                );
            }
            // A piece of text on more than one line; or, less surely, several things under each other in one cell.
            let texts = |c: Id| self.below(c).into_iter().filter(|&n| matches!(self.tree.nodes[n].kind, Kind::Text(_))).filter_map(|n| self.seen(n)).collect::<Vec<_>>();
            let broken: Vec<Id> = cells.iter().copied().filter(|&c| texts(c).iter().any(|t| t.lines > 1)).collect();
            let stacked: Vec<Id> = cells.iter().copied().filter(|&c| texts(c).iter().any(|a| texts(c).iter().any(|b| b.y >= a.y + a.h - 1.0))).collect();
            if let Some(&first) = broken.first() {
                report(
                    first,
                    true,
                    format!(
                        "On a phone the text of {} cells is on more than one line, such as \"{}\". Cells stay on one line, and the table scrolls sideways.",
                        broken.len(),
                        self.words(first).trim()
                    ),
                );
            } else if let Some(&first) = stacked.first() {
                report(first, false, format!("On a phone {} cells have lines of text under each other, such as \"{}\".", stacked.len(), self.words(first).trim()));
            }
            // Wider than what it stands in, and nothing around it scrolls.
            let frame = self.tree.above(table).filter_map(|n| self.look(n)).find(|d| d.scrolls);
            let screen = self.look(1).map_or(f64::MAX, |d| d.x + d.w);
            if frame.is_none() && now.x + now.w > screen + 1.0 {
                report(table, true, "On a phone the table is wider than the screen, and nothing around it scrolls sideways.".into());
            }
        }
        (out, asked)
    }

    // ---- skeleton.md rule 1: the placeholder has the size of what replaces it. Compares the page before and after.

    /// `self` is the page while it waits, `after` the same page with its content.
    pub fn placeholder_fits(&self, after: &Check) -> (Vec<Report>, usize) {
        let later = after.by_key();
        let bars: Vec<(Id, &Drawn)> = self.ids().filter(|&id| self.is(id, |f| f.placeholder)).filter_map(|id| Some((id, self.seen(id)?))).collect();
        let Some(&(first, _)) = bars.first() else { return (vec![], 0) };
        let mut out = vec![];
        let mut report = |id: Id, sure: bool, message: String| out.push(self.report("placeholder-fits", "skeleton.md, rule 1", id, sure, message));

        // Blocks: the cards on the page while it waits, against those that come.
        let blocks =
            |check: &Check| -> Vec<(Id, Drawn)> { check.ids().filter(|&id| check.is(id, |f| f.has_actions_place)).filter_map(|id| Some((id, check.seen(id)?.clone()))).collect() };
        let waiting: Vec<(Id, Drawn)> = blocks(self).into_iter().filter(|(id, _)| bars.iter().any(|(b, _)| self.tree.above(*b).any(|n| n == *id))).collect();
        let (all_before, all_after) = (blocks(self), blocks(after));
        if !waiting.is_empty() && all_before.len() != all_after.len() {
            report(first, true, format!("There are {} cards while the page waits, and {} when the content is there.", all_before.len(), all_after.len()));
            return (out, 1);
        }
        let mut moved: Vec<(Id, f64, String)> = vec![];
        for ((id, a), (_, b)) in all_before.iter().zip(&all_after) {
            for (what, x, y) in [("starts", a.y, b.y), ("is as tall as", a.h, b.h), ("is as wide as", a.w, b.w), ("stands from the left at", a.x, b.x)] {
                if (x - y).abs() > JUMP {
                    moved.push((*id, (x - y).abs(), format!("{what} {x} pixels, and then {y}")));
                }
            }
        }
        if let Some((id, _, how)) = moved.iter().max_by(|a, b| a.1.total_cmp(&b.1)) {
            report(
                *id,
                true,
                format!(
                    "When the content comes, {} of {} cards change size or place. This one {how}.",
                    moved.iter().map(|m| m.0).collect::<std::collections::HashSet<_>>().len(),
                    all_before.len()
                ),
            );
            return (out, 1);
        }
        // The nearest thing around the bars that stays: it must not grow or shrink.
        let stays = |id: Id| self.tree.above(id).filter(|&n| n != 0).find_map(|n| Some((n, self.seen(n)?, after.seen(*later.get(&self.key(n)?)?)?)));
        let grown = bars.iter().filter_map(|&(b, _)| stays(b)).filter(|(_, a, b)| (a.h - b.h).abs() > JUMP).max_by(|x, y| (x.1.h - x.2.h).abs().total_cmp(&(y.1.h - y.2.h).abs()));
        if let Some((_, a, b)) = grown {
            report(first, true, format!("The part of the page around the placeholders is {} pixels tall, and {} when the content is there.", a.h, b.h));
            return (out, 1);
        }
        // The blocks fit. Each bar should also stand where something comes.
        let leaves: Vec<&Drawn> = after
            .ids()
            .filter(|&id| matches!(after.tree.nodes[id].kind, Kind::Text(_)) || after.children(id).is_empty() || after.is(id, |f| f.bar.is_some() || !f.figures.is_empty()))
            .filter_map(|id| after.seen(id))
            .collect();
        let fits =
            |bar: &Drawn| leaves.iter().any(|l| (l.y + l.h / 2.0 - bar.y - bar.h / 2.0).abs() <= NEAR && (l.h - bar.h).abs() <= NEAR && l.x < bar.x + bar.w && bar.x < l.x + l.w);
        let alone = bars.iter().filter(|(_, b)| !fits(b)).count();
        if alone * 3 > bars.len() {
            report(first, false, format!("{alone} of {} placeholders stand where nothing of their height comes.", bars.len()));
        }
        (out, 1)
    }
}
