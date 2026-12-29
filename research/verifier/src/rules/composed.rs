//! A component with parts is held to its composition, as a block is: which parts, how many, in what order.
//! The composition is a fact in the table, written once beside the component. Four smaller facts go with it:
//! one of it on a screen, an option it must be given, a heading that must not stand inside it, and what may
//! stand directly inside it. Nothing about any one component is written here.
use super::blocks::Whole;
use super::{Check, Report};
use crate::table::Part;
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
                self.parts(id, &Whole { rule: RULE, source, it: format!("<{tag}>"), in_it: format!("In <{tag}>"), not: self.its_own_also(id) }, &facts.composition, &mut out);
            }
            // One of it on a screen: a second one that can be there together with it.
            if facts.alone {
                // Compared with another on the same page: not with one in a view that opens over it, not with one in
                // another panel of the same tabs, and not with one handed to a component that was not read, such as a route.
                let view_of = |n: Id| self.tree.above(n).find(|&up| self.is(up, |f| f.view));
                let panel_of = |n: Id| self.tree.above(n).find(|&up| self.is(up, |f| f.one_at_a_time));
                let handed = |n: Id, other: Id| {
                    let over: Vec<Id> = self.tree.above(other).collect();
                    self.tree.above(n).take_while(|up| !over.contains(up)).any(|up| self.tree.passed_on(up))
                };
                let beside =
                    |n: Id| view_of(n) == view_of(id) && !(panel_of(n).is_some() && panel_of(id).is_some() && panel_of(n) != panel_of(id)) && !handed(n, id) && !handed(id, n);
                let earlier = (0..id).filter(|&n| self.tree.tag(n) == Some(tag) && self.facts(n).is_some_and(|f| f.alone) && beside(n));
                if let Some(sure) = earlier.filter_map(|n| self.tree.together(n, &[], id, &[])).max() {
                    out.push(self.report(RULE, SOURCE, id, sure, format!("This is a second <{tag}> on the screen. Keep one, and change what is inside it.")));
                } else if self.repeated(id, view_of(id).unwrap_or(0), &[]).is_some() && !std::iter::once(id).chain(self.tree.above(id)).any(|up| self.tree.passed_on(up)) {
                    // Written once, drawn once for every item of a list. How many items there are is not known.
                    out.push(self.report(RULE, SOURCE, id, false, format!("This <{tag}> is drawn once for every item of a list. A screen has one <{tag}>.")));
                }
            }
            for want in &facts.wants {
                if let Some(sure) = self.lacks(id, want) {
                    out.push(self.report(RULE, SOURCE, id, sure, format!("This <{tag}> has no `{}`. {}", want.option, want.because)));
                }
            }
            if let Some(level) = facts.no_heading {
                for n in self.everything_in(id) {
                    if self.level(n) == Some(level) {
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
                let own_also = self.its_own_also(id);
                for n in self.everything_in(id) {
                    let Kind::Element { tag: inner, .. } = &self.tree.nodes[n].kind else { continue };
                    // Directly inside: no other element stands between.
                    let direct = self.tree.above(n).find(|&up| matches!(self.tree.nodes[up].kind, Kind::Element { .. })) == Some(id);
                    if direct && !facts.holds_only.contains(inner) && !own_also.contains(&n) {
                        let allowed = facts.holds_only.iter().map(|t| format!("<{t}>")).collect::<Vec<_>>().join(" or ");
                        out.push(self.report_as(
                            RULE,
                            facts.sources.get(RULE).map_or(SOURCE, String::as_str),
                            n,
                            false,
                            if facts.holds_note.is_empty() {
                                format!("A <{inner}> stands directly inside <{tag}>. Only {allowed} is treated as its own there.")
                            } else {
                                format!("A <{inner}> stands directly inside <{tag}>. {}", facts.holds_note)
                            },
                        ));
                    }
                }
            }
        }
        out
    }

    /// What stands directly inside it and is its own there besides the usual: a menu opened by an icon-only button, say.
    /// What is in such a one is not counted with the rest.
    fn its_own_also(&self, id: Id) -> Vec<Id> {
        let Some(also) = self.facts(id).and_then(|f| f.holds_also.as_ref()) else { return vec![] };
        self.everything_in(id)
            .into_iter()
            .filter(|&n| {
                // Directly inside, and what it must hold is where it must be: the button in the menu's trigger, not anywhere in it.
                matches!(&self.tree.nodes[n].kind, Kind::Element { tag, ours: true, .. } if *tag == also.part)
                    && self.tree.above(n).find(|&up| matches!(self.tree.nodes[up].kind, Kind::Element { .. })) == Some(id)
                    && self.holds(n, &also.inside)
            })
            .collect()
    }

    fn holds(&self, id: Id, parts: &[Part]) -> bool {
        parts.iter().all(|part| self.everything_in(id).into_iter().any(|inner| self.is_part(inner, part) == Some(true) && self.holds(inner, &part.inside)))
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
        // With nothing of that kind around it in this file, as a navigation in a file of its own: it may be wanted.
        let Some(outer) = around(&place.part) else { return Some(false) };
        match self.values(outer, &place.option, &place.default) {
            Some(values) if values.iter().all(|(_, v)| *v == place.value) => Some(true),
            Some(values) if values.iter().all(|(_, v)| *v != place.value) => None,
            _ => Some(false),
        }
    }
}
