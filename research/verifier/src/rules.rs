//! Fourteen rules, each a pass over the tree. They know the table's facts, never a component's name.
mod blocks;
mod composed;
mod drawn;
mod six;

use crate::read::shown;
use crate::table::{Facts, LabelFact, Table};
use crate::tree::{At, Cond, Id, Is, Kind, Prop, Tree, clash};
use serde::Serialize;
use std::collections::HashSet;

#[derive(Serialize, Clone, Debug)]
pub struct Report {
    pub rule: &'static str,
    /// Where the rule is written.
    pub source: String,
    pub at: At,
    /// The same place, in the tree.
    #[serde(skip)]
    pub node: Id,
    pub message: String,
    /// False when it depends on a value the code does not settle.
    pub sure: bool,
}

pub struct Check<'t> {
    pub tree: &'t Tree,
    pub table: &'t Table,
    /// Which set of heights in the table to use.
    pub heights: &'t str,
    /// These are samples, so a mark for a line-up counts. On a screen it is only an attribute.
    pub samples: bool,
}

/// Elements that sit in a line of text. Any other plain element starts a line of its own.
const INLINE: [&str; 12] = ["a", "abbr", "b", "code", "em", "i", "kbd", "label", "small", "span", "strong", "svg"];

enum Layout {
    Row,
    Column,
    Flow,
}

impl Check<'_> {
    pub fn all(&self) -> Vec<Report> {
        let mut out = self.same_height();
        out.extend(self.one_main_action());
        out.extend(self.controls_are_named());
        out.extend(self.cells_have_a_colour().0);
        out.extend(self.actions_have_their_place().0);
        out.extend(self.headings_come_in_order().0);
        out.extend(self.editors_are_tied_to_their_label().0);
        out.extend(self.figures_are_in_text().0);
        out.extend(self.choices_are_few().0);
        out.extend(self.main_action_is_last().0);
        out.extend(self.labels_are_short().0);
        out.extend(self.values_say_their_label().0);
        out.extend(self.pictures_are_read_once().0);
        out.extend(self.bars_are_named().0);
        out.extend(self.blocks_are_composed());
        out.extend(self.components_are_composed());
        // Things set side by side to be compared are not a screen: a size or a main action too many is the point.
        let lined_up = |r: &Report| matches!(r.rule, "same-height" | "one-main-action") && self.in_line_up(r.node);
        out.retain(|r| !lined_up(r));
        out
    }

    fn in_line_up(&self, id: Id) -> bool {
        self.samples && std::iter::once(id).chain(self.tree.above(id)).any(|n| self.tree.prop(n, &self.table.line_up).is_some())
    }

    fn report(&self, rule: &'static str, source: &str, id: Id, sure: bool, message: String) -> Report {
        // The rule may be written again in the file of the component it is reported on, or of one around it.
        let own = std::iter::once(id).chain(self.tree.above(id)).find_map(|n| self.facts(n)?.sources.get(rule));
        Report { rule, source: own.map_or(source, String::as_str).to_string(), at: self.tree.nodes[id].at, node: id, sure, message }
    }

    /// A report whose source is settled by the one who reports.
    fn report_as(&self, rule: &'static str, source: &str, id: Id, sure: bool, message: String) -> Report {
        Report { rule, source: source.to_string(), at: self.tree.nodes[id].at, node: id, sure, message }
    }

    fn facts(&self, id: Id) -> Option<&Facts> {
        match &self.tree.nodes[id].kind {
            Kind::Element { tag, ours: true, .. } => self.table.components.get(tag),
            Kind::Element { tag, .. } => self.table.elements.get(tag),
            _ => None,
        }
    }
    fn is(&self, id: Id, fact: impl Fn(&Facts) -> bool) -> bool {
        self.facts(id).is_some_and(fact)
    }
    fn children(&self, id: Id) -> &[Id] {
        &self.tree.nodes[id].children
    }
    fn ids(&self) -> std::ops::Range<Id> {
        0..self.tree.nodes.len()
    }

    /// Every value an option may have here, each with what holds then. `None` when that cannot be told.
    fn values(&self, id: Id, option: &str, default: &str) -> Option<Vec<(Vec<Cond>, String)>> {
        fn list(prop: &Prop, conds: &[Cond], default: &str, out: &mut Vec<(Vec<Cond>, String)>) -> Option<()> {
            match prop {
                Prop::Str(s) => out.push((conds.to_vec(), s.clone())),
                Prop::Bool(b) => out.push((conds.to_vec(), b.to_string())),
                Prop::Nothing => out.push((conds.to_vec(), default.to_string())),
                Prop::OneOf(options) => options.iter().try_for_each(|(c, o)| list(o, &[conds, c].concat(), default, out))?,
                _ => return None,
            }
            Some(())
        }
        let mut out = vec![];
        match self.tree.prop(id, option) {
            Some(prop) => list(prop, &[], default, &mut out)?,
            None if self.tree.is_open(id) => return None,
            None => out.push((vec![], default.to_string())),
        }
        let here = self.tree.conditions(id, &[], 0);
        out.retain(|(conds, _)| !clash(conds, &here));
        Some(out)
    }

    /// The class names on an element: those it has for certain, those it may have, and whether that is all.
    fn classes(&self, id: Id) -> (Vec<String>, Vec<String>, bool) {
        fn collect(prop: &Prop, sure: bool, out: &mut (Vec<String>, Vec<String>, bool)) {
            match prop {
                Prop::Str(s) => (if sure { &mut out.0 } else { &mut out.1 }).extend(s.split_whitespace().map(String::from)),
                Prop::Text(parts) => parts.iter().for_each(|p| collect(p, sure, out)),
                Prop::OneOf(options) => options.iter().for_each(|(_, p)| collect(p, false, out)),
                Prop::Unknown(_) | Prop::Made(..) | Prop::List(_) | Prop::Other => out.2 = false,
                _ => {}
            }
        }
        let mut out = (vec![], vec![], !self.tree.is_open(id));
        if let Some(prop) = self.tree.prop(id, "className") {
            collect(prop, true, &mut out);
        }
        out
    }

    // ---- Rule 7 of 0.2.0: controls placed together are the same height. Looks at what stands beside what.

    /// How often each rule had something to judge. Silence means little without it.
    pub fn asked(&self) -> [usize; RULES] {
        [
            self.lines().iter().filter(|l| l.iter().filter(|&&c| !self.height(c).is_empty()).count() > 1).count(),
            self.ids().filter(|&id| (id == 0 || self.is(id, |f| f.view)) && !self.main_actions(id, id).is_empty()).count(),
            self.ids().filter(|&id| self.is(id, |f| f.needs_name || f.label.as_ref().is_some_and(|l| !l.wraps))).count(),
            self.cells_have_a_colour().1,
            self.actions_have_their_place().1,
            self.headings_come_in_order().1,
            self.editors_are_tied_to_their_label().1,
            self.figures_are_in_text().1,
            self.choices_are_few().1,
            self.main_action_is_last().1,
            self.labels_are_short().1,
            self.values_say_their_label().1,
            self.pictures_are_read_once().1,
            self.bars_are_named().1,
        ]
    }

    fn lines(&self) -> Vec<Vec<Id>> {
        let mut lines = vec![];
        let mut last = vec![];
        self.line(0, &mut last, &mut lines);
        lines.push(last);
        lines
    }

    fn same_height(&self) -> Vec<Report> {
        self.lines().iter().filter_map(|line| self.compare(line)).collect()
    }

    fn layout(&self, id: Id) -> Layout {
        if let Some(layout) = self.facts(id).and_then(|f| f.layout.as_deref()) {
            return if layout == "row" { Layout::Row } else { Layout::Column };
        }
        let (mut words, maybe, _) = self.classes(id);
        words.extend(maybe);
        // Read as on a desk: `sm:flex-row` counts, `max-sm:flex-col` does not. Later widths come last.
        let mut found = Layout::Flow;
        let (mut flex, mut column, mut columns) = (false, false, false);
        for width in ["", "sm:", "md:", "lg:"] {
            for word in &words {
                let word = if width.is_empty() { word.as_str() } else { word.strip_prefix(width).unwrap_or("") };
                match word {
                    "flex" | "inline-flex" => (flex, found) = (true, Layout::Row),
                    "grid" | "inline-grid" => (flex, found) = (false, Layout::Column),
                    "block" => (flex, found) = (false, Layout::Flow),
                    "flex-col" | "flex-col-reverse" => column = true,
                    "flex-row" | "flex-row-reverse" => column = false,
                    "grid-cols-1" => columns = false,
                    "grid-flow-col" => columns = true,
                    w if w.starts_with("grid-cols-") => columns = true,
                    _ => {}
                }
            }
        }
        match found {
            Layout::Row if flex && column => Layout::Column,
            Layout::Column if columns => Layout::Row,
            other => other,
        }
    }

    /// Adds to `line` the controls that stand on the same line as this node. Lines that end inside it go to `done`.
    fn line(&self, id: Id, line: &mut Vec<Id>, done: &mut Vec<Vec<Id>>) {
        let own_line = |ids: &[Id], done: &mut Vec<Vec<Id>>| {
            let mut own = vec![];
            ids.iter().for_each(|&c| self.line(c, &mut own, done));
            own
        };
        match &self.tree.nodes[id].kind {
            Kind::Text(_) | Kind::Hole(..) => {}
            Kind::Root | Kind::OneOf | Kind::Branch(_) | Kind::Repeat => self.children(id).iter().for_each(|&c| self.line(c, line, done)),
            Kind::Slot(_) => {
                let own = own_line(self.children(id), done);
                done.push(own);
            }
            Kind::Element { tag, ours, .. } => {
                if self.is(id, |f| f.height.is_some()) {
                    line.push(id);
                    return;
                }
                if self.is(id, |f| f.draws_nothing) {
                    self.children(id).iter().for_each(|&c| self.line(c, line, done));
                    return;
                }
                let mut lines: Vec<Vec<Id>> = vec![];
                match self.layout(id) {
                    Layout::Row => lines.push(own_line(self.children(id), done)),
                    Layout::Column => self.children(id).iter().for_each(|c| lines.push(own_line(&[*c], done))),
                    Layout::Flow => {
                        let mut run = vec![];
                        for &c in self.children(id) {
                            if self.breaks_line(c) { lines.push(own_line(&[c], done)) } else { self.line(c, &mut run, done) }
                        }
                        lines.push(run);
                    }
                }
                lines.retain(|l| !l.is_empty());
                let is_box = *ours && self.facts(id).is_none_or(|f| f.layout.is_none());
                let row = matches!(self.layout(id), Layout::Row) || INLINE.contains(&tag.as_str());
                // One control in a wrapper still stands beside what is next to the wrapper. So does a row in a row.
                let single = lines.len() == 1 && (row || lines[0].iter().enumerate().all(|(i, &a)| lines[0][..i].iter().all(|&b| self.tree.together(a, &[], b, &[]).is_none())));
                if single && !is_box && !self.is(id, |f| f.view) {
                    line.append(&mut lines[0]);
                } else {
                    done.append(&mut lines);
                }
            }
        }
    }

    fn breaks_line(&self, id: Id) -> bool {
        match &self.tree.nodes[id].kind {
            Kind::Element { .. } if self.is(id, |f| f.draws_nothing) => self.children(id).iter().any(|&c| self.breaks_line(c)),
            Kind::Element { .. } if self.is(id, |f| f.height.is_some()) => self.is(id, |f| f.fills_line) || self.is(id, |f| f.value_when.is_some()) && self.shows_value(id),
            Kind::Element { ours: true, .. } => true,
            Kind::Element { tag, .. } => !INLINE.contains(&tag.as_str()),
            Kind::OneOf | Kind::Branch(_) | Kind::Repeat => self.children(id).iter().any(|&c| self.breaks_line(c)),
            _ => false,
        }
    }

    /// The heights a control may have here, each with what holds then. Empty when that cannot be told.
    fn height(&self, id: Id) -> Vec<(Vec<Cond>, f64)> {
        let known = || {
            let fact = self.facts(id)?.height.as_ref()?;
            let sizes = self.table.heights.get(self.heights)?.get(self.tree.tag(id)?)?;
            self.values(id, &fact.option, &fact.default)?.into_iter().map(|(c, v)| Some((c, *sizes.get(&v)?))).collect::<Option<Vec<_>>>()
        };
        known().unwrap_or_default()
    }

    fn compare(&self, line: &[Id]) -> Option<Report> {
        let mut unsure = None;
        let heights: Vec<_> = line.iter().map(|&id| self.height(id)).collect();
        for (i, &b) in line.iter().enumerate() {
            for (j, &a) in line[..i].iter().enumerate() {
                for (when_a, x) in &heights[j] {
                    for (when_b, y) in heights[i].iter().filter(|(_, y)| x != y) {
                        let Some(sure) = self.tree.together(a, when_a, b, when_b) else { continue };
                        let message =
                            format!("<{}> is {y} pixels tall and stands beside a <{}> of {x}. Controls placed together are the same height.", self.tree.tag(b)?, self.tree.tag(a)?);
                        let report = self.report("same-height", "0.2.0-rules.md, rule 7", b, sure, message);
                        if sure {
                            return Some(report);
                        }
                        unsure = unsure.or(Some(report));
                    }
                }
            }
        }
        unsure
    }

    // ---- button.md rule 1: at most one main action in a view. Looks at everything inside a region.

    fn one_main_action(&self) -> Vec<Report> {
        let mut out = vec![];
        for view in self.ids().filter(|&id| id == 0 || self.is(id, |f| f.view)) {
            let found = self.main_actions(view, view);
            let place = self.tree.tag(view).map_or("this page".to_string(), |t| format!("one <{t}>"));
            let report = |m: &Main, sure, message| self.report("one-main-action", "button.md, rule 1", m.id, sure, message);
            // The first two that can be seen together; two that surely can, before two that may.
            let mut pair: Option<(usize, usize, bool)> = None;
            'search: for j in 1..found.len().min(MANY) {
                for i in 0..j {
                    match self.both_main(&found[i], &found[j]) {
                        Some(true) => {
                            pair = Some((i, j, true));
                            break 'search;
                        }
                        Some(false) => pair = pair.or(Some((i, j, false))),
                        None => {}
                    }
                }
            }
            if let Some((i, j, sure)) = pair {
                let mut set = vec![i, j];
                for k in 0..found.len().min(MANY) {
                    if !set.contains(&k) && set.iter().all(|&m| self.both_main(&found[m], &found[k]).is_some_and(|s| s || !sure)) {
                        set.push(k);
                    }
                }
                let up_to = if sure { "" } else { "Up to " };
                out.push(report(&found[j], sure, format!("{up_to}{} main actions in {place}. At most one: make the others quieter.", set.len())));
            } else if let Some(only) = found.iter().find(|m| m.repeated == Some(true)).or(found.iter().find(|m| m.repeated.is_some())) {
                out.push(report(only, only.repeated == Some(true), format!("A main action is drawn for each item of a list, in {place}. At most one in a view.")));
            }
        }
        out
    }

    fn both_main(&self, a: &Main, b: &Main) -> Option<bool> {
        // Two panels of which one shows at a time.
        let panel = |id: Id| self.tree.above(id).find(|&n| self.is(n, |f| f.one_at_a_time));
        if let (Some(x), Some(y)) = (panel(a.id), panel(b.id))
            && x != y
            && self.tree.nodes[x].parent == self.tree.nodes[y].parent
        {
            return None;
        }
        self.tree.together(a.id, &a.conds, b.id, &b.conds)
    }

    /// The main actions in a view, not counting views open over this one.
    fn main_actions(&self, id: Id, view: Id) -> Vec<Main> {
        if id != view && self.is(id, |f| f.view) {
            return vec![];
        }
        let mut found = vec![];
        if let Some(fact) = self.facts(id).and_then(|f| f.main_action.as_ref())
            && let Some(values) = self.values(id, &fact.option, &fact.default)
        {
            found.extend(values.into_iter().filter(|(_, v)| *v == fact.value).map(|(conds, _)| Main { id, repeated: self.repeated(id, view, &conds), conds }));
        }
        found.extend(self.children(id).iter().flat_map(|c| self.main_actions(*c, view)));
        found
    }

    /// Whether this is drawn for each item of a list in the view: `None` when it is not, `Some(false)` when it depends on the item.
    fn repeated(&self, id: Id, view: Id, more: &[Cond]) -> Option<bool> {
        let mut conds = more.to_vec();
        for n in std::iter::once(id).chain(self.tree.above(id)).take_while(|&n| n != view) {
            match &self.tree.nodes[n].kind {
                Kind::Branch(more) => conds.extend(more.iter().cloned()),
                Kind::Repeat if !self.children(n).iter().any(|&c| self.is(c, |f| f.one_at_a_time)) => {
                    return (!conds.iter().any(|c| c.once)).then(|| !conds.iter().any(|c| c.each || c.is == Is::Unsaid));
                }
                _ => {}
            }
        }
        None
    }

    // ---- input.md rules 1 and 2: every control has a name. Looks at what a control sits inside, and follows ids.

    fn controls_are_named(&self) -> Vec<Report> {
        let mut out = vec![];
        let report = |id: Id, source, message| self.report("control-has-name", source, id, true, message);
        let index = self.index();
        for id in self.ids() {
            let tag = self.tree.tag(id).unwrap_or_default();
            if self.is(id, |f| f.needs_name) && !self.tree.is_open(id) && !matches!(self.tree.prop(id, "type"), Some(Prop::Str(t)) if t == "hidden" || t == "submit") {
                match self.name_of(id, &index) {
                    Name::Given => {}
                    Name::PointsAtNothing(target) => {
                        out.push(report(id, "input.md, rule 1", format!("<{tag}> is named by the element with the id \"{target}\", and there is none.")))
                    }
                    // Said once, at the label.
                    Name::None if self.tree.above(id).any(|p| self.label(p).is_some_and(|l| !l.wraps)) => {}
                    Name::None => out.push(report(id, "input.md, rule 1", format!("<{tag}> has no name. A placeholder is not one. Put it in a label, or give it an aria-label."))),
                }
            }
            if let Some(label) = self.label(id).filter(|l| !l.wraps) {
                let target = self.tree.prop(id, &label.target);
                // Its label stands beside a value that may be plain text: then there is nothing to point at.
                if matches!(target, None | Some(Prop::Nothing)) && self.caption(id).is_some() {
                    continue;
                }
                // What a control draws inside itself, such as a list's choices, is not where an id would be.
                let mut inside = self.below(id);
                inside.retain(|&n| !self.tree.above(n).take_while(|&p| p != id).any(|p| self.is(p, |f| f.needs_name)));
                let hidden = self.tree.is_open(id) || inside.iter().any(|&n| self.tree.is_open(n) || matches!(self.tree.nodes[n].kind, Kind::Hole(..)));
                if !inside.iter().any(|&n| same(target, self.tree.prop(n, "id"))) && !hidden {
                    let control = inside.iter().find(|&&n| self.is(n, |f| f.needs_name || f.height.is_some())).and_then(|&n| self.tree.tag(n)).unwrap_or("control");
                    out.push(report(
                        id,
                        "input.md, rule 2",
                        format!("<{tag}> points at \"{}\", and nothing inside it has that id. The {control} is not tied to its label.", target.map_or("nothing".into(), shown)),
                    ));
                }
            }
        }
        out
    }

    /// The option whose words a component shows beside what is inside it, when it does so here: some do it only with
    /// one value of an option, as a field does only when its label stands beside the value.
    fn caption(&self, id: Id) -> Option<&str> {
        let facts = self.facts(id)?;
        if facts.caption.is_empty() {
            return None;
        }
        if let Some(when) = &facts.caption_when {
            let values = self.values(id, &when.option, &when.default)?;
            if values.is_empty() || values.iter().any(|(_, v)| *v != when.value) {
                return None;
            }
        }
        Some(&facts.caption)
    }

    /// It shows a value that is pressed or edited in place: always, or, for some, only with one value of an option,
    /// as a button does only when it is drawn as plain words. Unknown counts as no.
    fn shows_value(&self, id: Id) -> bool {
        let Some(facts) = self.facts(id) else { return false };
        facts.value
            || facts
                .value_when
                .as_ref()
                .is_some_and(|when| self.values(id, &when.option, &when.default).is_some_and(|values| !values.is_empty() && values.iter().all(|(_, v)| *v == when.value)))
    }

    fn label(&self, id: Id) -> Option<&LabelFact> {
        self.facts(id)?.label.as_ref()
    }

    fn below(&self, id: Id) -> Vec<Id> {
        let mut out = self.children(id).to_vec();
        let mut i = 0;
        while i < out.len() {
            out.extend(self.children(out[i]));
            i += 1;
        }
        out
    }

    /// What a large tree would otherwise be searched for once for each control.
    fn index(&self) -> Index {
        let mut index = Index::default();
        for id in self.ids() {
            index.hidden |= self.tree.is_open(id) || matches!(self.tree.nodes[id].kind, Kind::Hole(..));
            index.ids.extend(self.tree.prop(id, "id").and_then(key));
            if let Some(label) = self.label(id)
                && self.has_words(id, label)
            {
                index.targets.extend(self.tree.prop(id, &label.target).and_then(key));
            }
        }
        index
    }

    fn name_of(&self, id: Id, index: &Index) -> Name {
        for name in &self.table.names {
            match self.tree.prop(id, name) {
                None | Some(Prop::Nothing) => {}
                Some(Prop::Str(s)) if s.trim().is_empty() => {}
                // `aria-labelledby` points at another element, which must be there.
                Some(prop @ Prop::Str(s)) if name.ends_with("by") => {
                    let there = key(prop).is_some_and(|k| index.ids.contains(&k));
                    return if there || index.hidden { Name::Given } else { Name::PointsAtNothing(s.clone()) };
                }
                Some(_) => return Name::Given,
            }
        }
        let pointed_at = self.tree.prop(id, "id").and_then(key).is_some_and(|k| index.targets.contains(&k));
        let around = self.tree.above(id).any(|p| self.label(p).is_some_and(|l| l.wraps && self.has_words(p, l)));
        if pointed_at || around { Name::Given } else { Name::None }
    }

    // ---- table.md rule 3: the text of a cell is given its colour. Looks at what is in the cell, and at the class names it ends up with.

    fn cells_have_a_colour(&self) -> (Vec<Report>, usize) {
        let (mut out, mut asked) = (vec![], 0);
        let mut rows: Vec<(Id, Vec<Id>)> = vec![];
        for id in self.ids().filter(|&id| self.is(id, |f| !f.cell_text.is_empty()) && self.holds_a_value(id)) {
            let row = self.tree.above(id).find(|&n| matches!(self.tree.nodes[n].kind, Kind::Element { ours: true, .. })).unwrap_or(0);
            match rows.last_mut() {
                Some((last, cells)) if *last == row => cells.push(id),
                _ => rows.push((row, vec![id])),
            }
        }
        for (_, cells) in rows {
            asked += 1;
            let wanted = &self.facts(cells[0]).unwrap().cell_text;
            let (mut bare, mut unsure) = (vec![], vec![]);
            for &cell in &cells {
                let (words, maybe, all) = self.classes(cell);
                if words.iter().any(|w| wanted.contains(w)) {
                    continue;
                }
                let inside = self.below(cell).iter().any(|&n| self.classes(n).0.iter().any(|w| is_colour(w)));
                let other = words.iter().chain(&maybe).any(|w| is_colour(w));
                if all && !inside && !other { bare.push(cell) } else { unsure.push(cell) }
            }
            if let Some(&first) = bare.first().or(unsure.first()) {
                let names = wanted.join(" for the main value and ");
                let (count, what) = if bare.is_empty() { (unsure.len(), "may not have the right text colour") } else { (bare.len(), "have no text colour") };
                let message = format!("{count} of the {} values in this row {what}, so they look alike. Use {names} for the others.", cells.len());
                out.push(self.report("cell-colour", "table.md, rule 3", first, !bare.is_empty(), message));
            }
        }
        (out, asked)
    }

    /// Text of its own, not only a badge, a button or another thing with a look of its own.
    fn holds_a_value(&self, id: Id) -> bool {
        self.children(id).iter().any(|&c| match &self.tree.nodes[c].kind {
            Kind::Text(_) | Kind::Hole(_, Some(_)) => true,
            Kind::Element { ours: true, .. } | Kind::Slot(_) => false,
            Kind::Element { tag, .. } => {
                !["button", "a", "input", "select", "svg", "img"].contains(&tag.as_str()) && !self.classes(c).0.iter().any(|w| w == "sr-only") && self.holds_a_value(c)
            }
            _ => self.holds_a_value(c),
        })
    }

    // ---- card.md rule 4: a card's actions go in its footer, the main one first. Looks at what an action sits inside.

    fn actions_have_their_place(&self) -> (Vec<Report>, usize) {
        let (mut out, mut asked) = (vec![], 0);
        let mut places: Vec<(Id, Vec<Id>)> = vec![];
        for id in self.ids() {
            let Some(fact) = self.facts(id).and_then(|f| f.main_action.as_ref()) else { continue };
            let Some((block, place)) = self.block_of(id) else { continue };
            asked += 1;
            if let Some(place) = place {
                match places.iter_mut().find(|(p, _)| *p == place) {
                    Some((_, actions)) => actions.push(id),
                    None => places.push((place, vec![id])),
                }
                continue;
            }
            let submits = matches!(self.tree.prop(id, "type"), Some(Prop::Str(t)) if t == "submit");
            let strong = self.values(id, &fact.option, &fact.default).is_some_and(|vs| vs.iter().all(|(_, v)| fact.strong.contains(v)));
            let block = self.tree.tag(block).unwrap_or_default();
            let message = format!("An action of this <{block}> is outside the part that is made for actions.");
            out.push(self.report("actions-in-footer", "card.md, rule 4", id, submits || strong, message));
        }
        for (_, actions) in places {
            let main = |id: Id| {
                let fact = self.facts(id)?.main_action.as_ref()?;
                Some(self.values(id, &fact.option, &fact.default)?.iter().all(|(_, v)| *v == fact.value))
            };
            if main(actions[0]) == Some(false)
                && let Some(&later) = actions.iter().find(|&&a| main(a) == Some(true) && self.tree.together(actions[0], &[], a, &[]).is_some())
            {
                out.push(self.report("actions-in-footer", "card.md, rule 4", later, true, "The main action comes after another one. It goes first.".into()));
            }
        }
        (out, asked)
    }

    /// The block an action belongs to, and the place for actions it is in. `None` when it belongs to something smaller:
    /// an item of a list, a row, a field, or something that opens over the page.
    fn block_of(&self, id: Id) -> Option<(Id, Option<Id>)> {
        let mut place = None;
        for n in self.tree.above(id) {
            if matches!(self.tree.nodes[n].kind, Kind::Repeat | Kind::Slot(_)) {
                return None;
            }
            let Kind::Element { ours: true, .. } = self.tree.nodes[n].kind else { continue };
            let facts = self.facts(n)?;
            if facts.has_actions_place {
                return Some((n, place));
            }
            if facts.actions_place {
                place = place.or(Some(n));
            }
            if facts.opens_choices || facts.view || !(facts.part || facts.draws_nothing) {
                return None;
            }
        }
        None
    }

    // ---- card.md rule 3: a level 2 heading comes before a card's title. Looks at what comes before, on the whole page.

    fn headings_come_in_order(&self) -> (Vec<Report>, usize) {
        let (mut out, mut asked) = (vec![], 0);
        // A part of a page says nothing about what comes before it.
        if !self.tree.page {
            return (out, asked);
        }
        let view_of = |id: Id| self.tree.above(id).find(|&n| self.is(n, |f| f.view)).unwrap_or(0);
        let headings: Vec<(Id, u8)> = self.ids().filter_map(|id| Some((id, self.level(id)?))).collect();
        for (i, &(id, _)) in headings.iter().enumerate() {
            let Some(wanted) = self.facts(id).and_then(|f| f.after_heading) else { continue };
            asked += 1;
            let before = headings[..i].iter().filter(|(h, level)| *level == wanted && (view_of(*h) == 0 || self.tree.above(id).any(|n| n == view_of(*h))));
            let found: Vec<bool> = before.filter_map(|(h, _)| self.tree.together(*h, &[], id, &[]).map(|_| self.always_with(*h, id))).collect();
            if !found.contains(&true) {
                let last = headings[..i].last().map_or("no heading".to_string(), |(_, l)| format!("a heading of level {l}"));
                let message =
                    format!("<{}> is a heading of level {}, and no level {wanted} comes before it. Before it there is {last}.", self.tree.tag(id).unwrap_or_default(), wanted + 1);
                out.push(self.report("heading-order", "card.md, rule 3", id, found.is_empty(), message));
            }
        }
        (out, asked)
    }

    /// Whether `a` is on screen whenever `b` is, as far as the conditions say.
    fn always_with(&self, a: Id, b: Id) -> bool {
        let of_b = self.tree.conditions(b, &[], 0);
        self.tree.conditions(a, &[], 0).iter().all(|c| of_b.contains(c))
    }

    pub(super) fn level(&self, id: Id) -> Option<u8> {
        if matches!(self.tree.prop(id, "role"), Some(Prop::Str(r)) if r == "heading") {
            return match self.tree.prop(id, "aria-level") {
                Some(Prop::Num(n)) => Some(*n as u8),
                Some(Prop::Str(s)) => s.parse().ok(),
                _ => Some(2),
            };
        }
        self.facts(id)?.heading
    }

    // ---- markdown-editor.md rule 3: a name, and a visible label that points at the editor. Looks for the words shown just before it.

    fn editors_are_tied_to_their_label(&self) -> (Vec<Report>, usize) {
        let (mut out, mut asked) = (vec![], 0);
        let editors: Vec<Id> = self.ids().filter(|&id| self.is(id, |f| f.visible_label)).collect();
        if editors.is_empty() {
            return (out, asked);
        }
        let index = self.index();
        for id in editors {
            asked += 1;
            let tag = self.tree.tag(id).unwrap_or_default();
            let report = |sure, message| self.report("visible-label", "markdown-editor.md, rule 3", id, sure, message);
            let name = match self.tree.prop(id, "aria-label") {
                None | Some(Prop::Nothing) if self.tree.is_open(id) => continue,
                None | Some(Prop::Nothing) => {
                    out.push(report(true, format!("<{tag}> has no aria-label.")));
                    continue;
                }
                Some(name) => plain(&shown(name)),
            };
            if self.tree.prop(id, "id").and_then(key).is_some_and(|k| index.targets.contains(&k)) {
                continue;
            }
            let Some((words, is_label)) = self.shown_before(id) else { continue };
            let words = plain(&words);
            let alike = !words.is_empty() && (name.contains(&words) || words.contains(&name));
            if is_label || alike {
                let message = format!("\"{words}\" stands above <{tag}> as its label, and does not point at it. Give the editor an id and point the label at that.");
                out.push(report(is_label || words == name, message));
            }
        }
        (out, asked)
    }

    /// The words nearest before this node, and whether they are a label for certain.
    fn shown_before(&self, id: Id) -> Option<(String, bool)> {
        let mut at = id;
        for up in self.tree.above(id) {
            // A title above a part, such as a Banner's, is not the label of a control in it.
            if let Some(caption) = self.caption(up).filter(|_| self.is(up, |f| f.label.is_some() || f.names_value)) {
                return Some((shown(self.tree.prop(up, caption)?), true));
            }
            if let Some(label) = self.label(up).filter(|l| !l.wraps) {
                return Some((shown(self.tree.prop(up, &label.text)?), true));
            }
            let before = self.children(up).iter().take_while(|&&c| c != at).collect::<Vec<_>>();
            for &&c in before.iter().rev() {
                let words = self.words(c);
                if !words.trim().is_empty() {
                    return Some((words, self.label(c).is_some()));
                }
                // Another control or component stands between: what is above it belongs to that.
                if matches!(self.tree.nodes[c].kind, Kind::Element { ours: true, .. }) {
                    return None;
                }
            }
            if self.is(up, |f| f.view || f.has_actions_place) {
                return None;
            }
            at = up;
        }
        None
    }

    fn words(&self, id: Id) -> String {
        std::iter::once(id)
            .chain(self.below(id))
            .filter_map(|n| match &self.tree.nodes[n].kind {
                Kind::Text(text) => Some(shown(text)),
                _ => None,
            })
            .collect::<Vec<_>>()
            .join(" ")
    }

    // ---- chart.md rule 2: a chart's figures are in text on the page too. Follows each figure to where else it is used.

    fn figures_are_in_text(&self) -> (Vec<Report>, usize) {
        let (mut out, mut asked) = (vec![], 0);
        if !self.tree.page {
            return (out, asked);
        }
        let charts: Vec<Id> = self.ids().filter(|&id| self.is(id, |f| !f.figures.is_empty())).collect();
        if charts.is_empty() {
            return (out, asked);
        }
        // Everything the page says in text, outside the charts: the options of an element are not text.
        let said: Vec<(Id, &Prop)> = self
            .ids()
            .filter_map(|id| match &self.tree.nodes[id].kind {
                Kind::Text(p) | Kind::Hole(_, Some(p)) => Some((id, p)),
                _ => None,
            })
            .collect();
        for id in charts {
            asked += 1;
            let figures: Vec<&Prop> = self
                .facts(id)
                .iter()
                .flat_map(|f| &f.figures)
                .filter_map(|f| self.tree.prop(id, &f.name()))
                .flat_map(|p| if let Prop::List(all) = p { all.iter().collect() } else { vec![] })
                .filter(|p| !matches!(p, Prop::Nothing))
                .collect();
            let near: Vec<&Prop> = said.iter().filter(|(n, _)| self.tree.together(*n, &[], id, &[]).is_some()).map(|(_, p)| *p).collect();
            let found = figures.iter().filter(|f| near.iter().any(|p| says(p, f))).count();
            let tag = self.tree.tag(id).unwrap_or_default();
            if figures.is_empty() {
                out.push(self.report(
                    "figures-in-text",
                    "chart.md, rule 2",
                    id,
                    false,
                    format!("The figures of <{tag}> could not be read, so look whether the page says them in text."),
                ));
            } else if found < figures.len() {
                let message = format!("{} of the {} figures <{tag}> draws are nowhere in the text of the page.", figures.len() - found, figures.len());
                out.push(self.report("figures-in-text", "chart.md, rule 2", id, found == 0, message));
            }
        }
        (out, asked)
    }

    fn has_words(&self, id: Id, label: &LabelFact) -> bool {
        if label.text.is_empty() {
            return self.below(id).iter().any(|&n| matches!(self.tree.nodes[n].kind, Kind::Text(_) | Kind::Hole(..)));
        }
        match self.tree.prop(id, &label.text) {
            None | Some(Prop::Nothing) => self.tree.is_open(id),
            Some(Prop::Str(s)) => !s.trim().is_empty(),
            Some(_) => true,
        }
    }
}

/// How many counts `asked` gives.
pub const RULES: usize = 14;

/// What a report calls each rule.
pub const NAMES: [&str; RULES + 2] = [
    "same-height",
    "one-main-action",
    "control-has-name",
    "visible-label",
    "cell-colour",
    "actions-in-footer",
    "heading-order",
    "figures-in-text",
    "short-fixed-list",
    "main-action-last",
    "short-labels",
    "value-has-label",
    "read-once",
    "bar-has-name",
    "block-composition",
    "component-composition",
];

/// How many main actions in one view are compared with each other. Past this the answer has long been clear.
const MANY: usize = 200;

struct Main {
    id: Id,
    /// What makes it a main action, when that depends.
    conds: Vec<Cond>,
    /// Drawn for each item of a list. `Some(false)`: only for some items, and nothing says how many.
    repeated: Option<bool>,
}

/// A class that sets the colour of text, by Tailwind's naming.
fn is_colour(word: &str) -> bool {
    const OTHER: [&str; 21] = [
        "xs", "sm", "base", "lg", "xl", "2xl", "3xl", "4xl", "5xl", "6xl", "left", "right", "center", "justify", "start", "end", "wrap", "nowrap", "balance", "pretty", "ellipsis",
    ];
    word.strip_prefix("text-").is_some_and(|rest| !OTHER.contains(&rest) && !rest.starts_with('['))
}

/// Words as they are compared: small letters, without the marks around them.
fn plain(words: &str) -> String {
    words.split_whitespace().collect::<Vec<_>>().join(" ").trim_end_matches([':', '*', ' ']).to_lowercase()
}

/// Whether a piece of text says a figure: the figure is in it, or it was made from the figure.
fn says(text: &Prop, figure: &Prop) -> bool {
    let same = match (text, figure) {
        (Prop::Unknown(a) | Prop::Made(a, _), Prop::Unknown(b) | Prop::Made(b, _)) => a == b,
        (Prop::Num(a), Prop::Num(b)) => a == b,
        (Prop::Str(s), Prop::Num(n)) => s.replace(',', "").split(|c: char| !(c.is_ascii_digit() || c == '.')).any(|w| w.trim_matches('.').parse::<f64>().is_ok_and(|x| x == *n)),
        _ => false,
    };
    same || match text {
        Prop::Text(parts) | Prop::Made(_, parts) | Prop::List(parts) => parts.iter().any(|p| says(p, figure)),
        Prop::OneOf(options) => options.iter().any(|(_, p)| says(p, figure)),
        _ => false,
    }
}

enum Name {
    Given,
    PointsAtNothing(String),
    None,
}

#[derive(Default)]
struct Index {
    /// Every `id` in the tree.
    ids: HashSet<String>,
    /// Every id that a label with words points at.
    targets: HashSet<String>,
    /// Something in the tree could not be read, so an id that was not found may still be there.
    hidden: bool,
}

/// A value as something to look up. Two things that merely could not be read are not the same, so they have no key.
fn key(prop: &Prop) -> Option<String> {
    (!matches!(prop, Prop::Nothing | Prop::Function | Prop::Other | Prop::Elements | Prop::List(_) | Prop::OneOf(_))).then(|| match prop {
        Prop::Made(n, _) => format!("{:?}", Prop::Unknown(*n)),
        _ => format!("{prop:?}"),
    })
}

/// The same value for certain.
fn same(a: Option<&Prop>, b: Option<&Prop>) -> bool {
    a.and_then(key).is_some_and(|a| b.and_then(key) == Some(a))
}
