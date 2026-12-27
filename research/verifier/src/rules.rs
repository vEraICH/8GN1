//! Three rules, each a pass over the tree. They know the table's facts, never a component's name.
use crate::read::shown;
use crate::table::{Facts, LabelFact, Table};
use crate::tree::{At, Id, Kind, Prop, Tree};
use serde::Serialize;
use std::collections::HashSet;

#[derive(Serialize, Clone, Debug)]
pub struct Report {
    pub rule: &'static str,
    /// Where the rule is written.
    pub source: &'static str,
    pub at: At,
    pub message: String,
    /// False when it depends on a value the code does not settle.
    pub sure: bool,
}

pub struct Check<'t> {
    pub tree: &'t Tree,
    pub table: &'t Table,
    /// Which set of heights in the table to use.
    pub heights: &'t str,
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
        out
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

    /// Every value an option may have here, or `None` when that cannot be told.
    fn values(&self, id: Id, option: &str, default: &str) -> Option<Vec<String>> {
        fn list(prop: &Prop, default: &str, out: &mut Vec<String>) -> Option<()> {
            match prop {
                Prop::Str(s) => out.push(s.clone()),
                Prop::Nothing => out.push(default.to_string()),
                Prop::OneOf(options) => options.iter().try_for_each(|o| list(o, default, out))?,
                _ => return None,
            }
            Some(())
        }
        let mut out = vec![];
        match self.tree.prop(id, option) {
            Some(prop) => list(prop, default, &mut out)?,
            None if self.tree.is_open(id) => return None,
            None => out.push(default.to_string()),
        }
        Some(out)
    }

    // ---- Rule 7 of 0.2.0: controls placed together are the same height. Looks at what stands beside what.

    /// How often each rule had something to judge: lines with two controls or more, views with a main action,
    /// and controls or labels that need tying. Silence means little without it.
    pub fn asked(&self) -> [usize; 3] {
        [
            self.lines().iter().filter(|l| l.iter().filter(|&&c| !self.height(c).is_empty()).count() > 1).count(),
            self.ids().filter(|&id| (id == 0 || self.is(id, |f| f.view)) && !self.main_actions(id, id).is_empty()).count(),
            self.ids().filter(|&id| self.is(id, |f| f.needs_name || f.label.as_ref().is_some_and(|l| !l.wraps))).count(),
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
        let mut words = vec![];
        fn collect(prop: &Prop, out: &mut Vec<String>) {
            match prop {
                Prop::Str(s) => out.extend(s.split_whitespace().map(String::from)),
                Prop::Text(parts) | Prop::OneOf(parts) => parts.iter().for_each(|p| collect(p, out)),
                _ => {}
            }
        }
        if let Some(prop) = self.tree.prop(id, "className") {
            collect(prop, &mut words);
        }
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
            Kind::Text(_) | Kind::Hole(_) => {}
            Kind::Root | Kind::OneOf | Kind::Branch | Kind::Repeat => self.children(id).iter().for_each(|&c| self.line(c, line, done)),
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
                let single = lines.len() == 1 && (row || lines[0].iter().enumerate().all(|(i, &a)| lines[0][..i].iter().all(|&b| !self.tree.together(a, b))));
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
            Kind::Element { .. } if self.is(id, |f| f.height.is_some()) => self.is(id, |f| f.fills_line),
            Kind::Element { ours: true, .. } => true,
            Kind::Element { tag, .. } => !INLINE.contains(&tag.as_str()),
            Kind::OneOf | Kind::Branch | Kind::Repeat => self.children(id).iter().any(|&c| self.breaks_line(c)),
            _ => false,
        }
    }

    /// The heights a control may have here. Empty when that cannot be told.
    fn height(&self, id: Id) -> Vec<f64> {
        let known = || {
            let fact = self.facts(id)?.height.as_ref()?;
            let sizes = self.table.heights.get(self.heights)?.get(self.tree.tag(id)?)?;
            self.values(id, &fact.option, &fact.default)?.iter().map(|v| sizes.get(v).copied()).collect::<Option<Vec<f64>>>()
        };
        known().unwrap_or_default()
    }

    fn compare(&self, line: &[Id]) -> Option<Report> {
        let mut unsure = None;
        for (i, &b) in line.iter().enumerate() {
            for &a in &line[..i] {
                let (x, y) = (self.height(a), self.height(b));
                if x.is_empty() || y.is_empty() || !self.tree.together(a, b) || (x.len() == 1 && y.len() == 1 && x == y) {
                    continue;
                }
                let sure = x.iter().all(|h| !y.contains(h));
                let sizes = |hs: &[f64]| hs.iter().map(|h| h.to_string()).collect::<Vec<_>>().join(" or ");
                let report = Report {
                    rule: "same-height",
                    source: "0.2.0-rules.md, rule 7",
                    at: self.tree.nodes[b].at,
                    message: format!(
                        "<{}> is {} pixels tall and stands beside a <{}> of {}. Controls placed together are the same height.",
                        self.tree.tag(b)?,
                        sizes(&y),
                        self.tree.tag(a)?,
                        sizes(&x)
                    ),
                    sure,
                };
                if sure {
                    return Some(report);
                }
                unsure = unsure.or(Some(report));
            }
        }
        unsure
    }

    // ---- button.md rule 1: at most one main action in a view. Looks at everything inside a region.

    fn one_main_action(&self) -> Vec<Report> {
        let mut out = vec![];
        for view in self.ids().filter(|&id| id == 0 || self.is(id, |f| f.view)) {
            let mut found = self.main_actions(view, view);
            // The certain ones first, so that a report rests on them when it can.
            found.sort_by_key(|m| !m.sure);
            let place = self.tree.tag(view).map_or("this page".to_string(), |t| format!("one <{t}>"));
            let report = |m: &Main, sure, message| Report { rule: "one-main-action", source: "button.md, rule 1", at: self.tree.nodes[m.id].at, sure, message };
            match &found[..] {
                [_, second, ..] => {
                    let sure = second.sure;
                    let count = found.iter().filter(|m| m.sure == sure || m.sure).count();
                    out.push(report(second, sure, format!("{}{count} main actions in {place}. At most one: make the others quieter.", if sure { "" } else { "Up to " })));
                }
                [only] if only.repeated => out.push(report(only, only.sure, format!("A main action is drawn for each item of a list, in {place}. At most one in a view."))),
                _ => {}
            }
        }
        out
    }

    /// The main actions that can be on screen together, not counting views open over this one.
    fn main_actions(&self, id: Id, view: Id) -> Vec<Main> {
        if id != view && self.is(id, |f| f.view) {
            return vec![];
        }
        let mut found = vec![];
        if let Some(fact) = self.facts(id).and_then(|f| f.main_action.as_ref())
            && let Some(values) = self.values(id, &fact.option, &fact.default)
            && values.contains(&fact.value)
        {
            found.push(Main { id, sure: values.iter().all(|v| *v == fact.value), repeated: false });
        }
        let inside = |c: &Id| self.main_actions(*c, view);
        if matches!(self.tree.nodes[id].kind, Kind::OneOf) {
            found.extend(self.children(id).iter().map(inside).max_by_key(|f| (f.iter().filter(|m| m.sure).count(), f.len())).unwrap_or_default());
            return found;
        }
        let (one_at_a_time, rest): (Vec<Id>, Vec<Id>) = self.children(id).iter().partition(|&&c| self.is(c, |f| f.one_at_a_time));
        found.extend(rest.iter().flat_map(inside));
        found.extend(one_at_a_time.iter().map(inside).max_by_key(|f| f.len()).unwrap_or_default());
        if matches!(self.tree.nodes[id].kind, Kind::Repeat) && !self.children(id).iter().any(|&c| self.is(c, |f| f.one_at_a_time)) {
            found.iter_mut().for_each(|m| m.repeated = true);
        }
        found
    }

    // ---- input.md rules 1 and 2: every control has a name. Looks at what a control sits inside, and follows ids.

    fn controls_are_named(&self) -> Vec<Report> {
        let mut out = vec![];
        let report = |id: Id, source, message| Report { rule: "control-has-name", source, at: self.tree.nodes[id].at, message, sure: true };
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
                // What a control draws inside itself, such as a list's choices, is not where an id would be.
                let mut inside = self.below(id);
                inside.retain(|&n| !self.tree.above(n).take_while(|&p| p != id).any(|p| self.is(p, |f| f.needs_name)));
                let hidden = self.tree.is_open(id) || inside.iter().any(|&n| self.tree.is_open(n) || matches!(self.tree.nodes[n].kind, Kind::Hole(_)));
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
            index.hidden |= self.tree.is_open(id) || matches!(self.tree.nodes[id].kind, Kind::Hole(_));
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

    fn has_words(&self, id: Id, label: &LabelFact) -> bool {
        if label.text.is_empty() {
            return self.below(id).iter().any(|&n| matches!(self.tree.nodes[n].kind, Kind::Text(_) | Kind::Hole(_)));
        }
        match self.tree.prop(id, &label.text) {
            None | Some(Prop::Nothing) => self.tree.is_open(id),
            Some(Prop::Str(s)) => !s.trim().is_empty(),
            Some(_) => true,
        }
    }
}

struct Main {
    id: Id,
    sure: bool,
    repeated: bool,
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
    (!matches!(prop, Prop::Nothing | Prop::Function | Prop::Other | Prop::Elements | Prop::OneOf(_))).then(|| format!("{prop:?}"))
}

/// The same value for certain.
fn same(a: Option<&Prop>, b: Option<&Prop>) -> bool {
    a == b && a.and_then(key).is_some()
}
