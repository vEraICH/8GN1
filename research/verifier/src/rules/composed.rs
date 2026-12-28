//! A component with parts is held to its composition, as a block is: which parts, how many, in what order.
//! The composition is a fact in the table, written once beside the component. Four smaller facts go with it:
//! one of it on a screen, an option it must be given, a heading that must not stand inside it, and what may
//! stand directly inside it. Nothing about any one component is written here.
use super::blocks::Whole;
use super::{Check, Report};
use crate::tree::{Id, Kind, Prop};

const RULE: &str = "component-composition";
const SOURCE: &str = "the component's instruction file, Composition";

impl Check<'_> {
    pub(super) fn components_are_composed(&self) -> Vec<Report> {
        let mut out = vec![];
        for id in self.ids() {
            let Some(facts) = self.facts(id) else { continue };
            let tag = self.tree.tag(id).unwrap_or_default();
            if !facts.composition.is_empty() {
                let source = facts.sources.get(RULE).map_or(SOURCE, String::as_str).to_string();
                self.parts(id, &Whole { rule: RULE, source, it: format!("<{tag}>"), in_it: format!("In <{tag}>"), by_part: true }, &facts.composition, &mut out);
            }
            // One of it on a screen: a second one that can be there together with it.
            if facts.alone {
                let earlier = (0..id).filter(|&n| self.tree.tag(n) == Some(tag) && self.facts(n).is_some_and(|f| f.alone));
                if let Some(sure) = earlier.filter_map(|n| self.tree.together(n, &[], id, &[])).max() {
                    out.push(self.report(RULE, SOURCE, id, sure, format!("This is a second <{tag}> on the screen. There is one.")));
                }
            }
            for want in &facts.wants {
                if let Some(sure) = self.lacks(id, want) {
                    out.push(self.report(RULE, SOURCE, id, sure, format!("This <{tag}> has no `{}`. {}", want.option, want.because)));
                }
            }
            if let Some(level) = facts.no_heading {
                for n in self.everything_in(id) {
                    if self.level_of(n) == Some(level) {
                        let sure = self.tree.together(id, &[], n, &[]).unwrap_or(false);
                        out.push(self.report_as(
                            RULE,
                            facts.sources.get(RULE).map_or(SOURCE, String::as_str),
                            n,
                            sure,
                            format!("A heading of level {level} stands inside <{tag}>. There is none in it."),
                        ));
                    }
                }
            }
            if !facts.holds_only.is_empty() {
                for n in self.everything_in(id) {
                    let Kind::Element { tag: inner, .. } = &self.tree.nodes[n].kind else { continue };
                    // Directly inside: no other element stands between.
                    let direct = self.tree.above(n).find(|&up| matches!(self.tree.nodes[up].kind, Kind::Element { .. })) == Some(id);
                    if direct && !facts.holds_only.contains(inner) {
                        let allowed = facts.holds_only.iter().map(|t| format!("<{t}>")).collect::<Vec<_>>().join(" or ");
                        out.push(self.report_as(
                            RULE,
                            facts.sources.get(RULE).map_or(SOURCE, String::as_str),
                            n,
                            false,
                            format!("A <{inner}> stands directly inside <{tag}>. Only {allowed} is treated as its own there."),
                        ));
                    }
                }
            }
        }
        out
    }

    /// Whether the option is missing where it is wanted. `Some(false)`: it may be.
    fn lacks(&self, id: Id, want: &crate::table::Want) -> Option<bool> {
        match self.tree.prop(id, &want.option) {
            None if self.tree.is_open(id) => return None,
            None | Some(Prop::Nothing) => {}
            Some(Prop::OneOf(ways)) if ways.iter().any(|(_, w)| matches!(w, Prop::Nothing)) => return self.wanted_here(id, want).map(|_| false),
            Some(_) => return None,
        }
        self.wanted_here(id, want)
    }

    fn wanted_here(&self, id: Id, want: &crate::table::Want) -> Option<bool> {
        let around = |name: &str| self.tree.above(id).find(|&up| self.tree.tag(up) == Some(name) && matches!(self.tree.nodes[up].kind, Kind::Element { ours: true, .. }));
        if want.not_inside.iter().any(|name| around(name).is_some()) {
            return None;
        }
        let Some(place) = &want.inside else { return Some(true) };
        let outer = around(&place.part)?;
        match self.values(outer, &place.option, &place.default) {
            Some(values) if values.iter().all(|(_, v)| *v == place.value) => Some(true),
            Some(values) if values.iter().all(|(_, v)| *v != place.value) => None,
            _ => Some(false),
        }
    }

    /// The level of a heading, written as an element or drawn by a component.
    fn level_of(&self, id: Id) -> Option<u8> {
        if let Kind::Element { tag, ours: false, .. } = &self.tree.nodes[id].kind {
            if let Some(level) = tag.strip_prefix('h').and_then(|n| n.parse::<u8>().ok()).filter(|n| (1..=6).contains(n)) {
                return Some(level);
            }
        }
        self.level(id)
    }
}
