//! A block is a piece of a screen built from a recipe. It names itself on its outer element, and is then held to
//! its composition: which parts, inside which, how many, in what order. The composition is the block's own data
//! file; nothing about any one block is written here.
use super::{Check, Report};
use crate::table::Part;
use crate::tree::{Id, Kind, Prop};

const RULE: &str = "block-composition";
const SOURCE: &str = "the block's recipe, Composition";

/// What a composition belongs to, and how a report names it.
pub(super) struct Whole {
    pub rule: &'static str,
    pub source: String,
    /// At the start of a sentence: `The block "x"`, `<Shell>`.
    pub it: String,
    /// `In the block "x"`, `In <Shell>`.
    pub in_it: String,
    /// A part with parts of its own is named in their reports, as a component is. A block keeps its one name.
    pub by_part: bool,
}

impl Check<'_> {
    pub(super) fn blocks_are_composed(&self) -> Vec<Report> {
        let mut out = vec![];
        if self.table.block.is_empty() {
            return out;
        }
        for id in self.ids() {
            let Some(Prop::Str(name)) = self.tree.prop(id, &self.table.block) else { continue };
            match self.table.blocks.get(name) {
                Some(composition) => self.parts(
                    id,
                    &Whole { rule: RULE, source: SOURCE.to_string(), it: format!("The block \"{name}\""), in_it: format!("In the block \"{name}\""), by_part: false },
                    &composition.parts,
                    &mut out,
                ),
                None => out.push(self.report(RULE, SOURCE, id, true, format!("This says it is the block \"{name}\", and there is no block of that name."))),
            }
        }
        out
    }

    /// Every element inside `scope`, in the order written.
    pub(super) fn everything_in(&self, scope: Id) -> Vec<Id> {
        let mut out = vec![];
        let mut todo: Vec<Id> = self.children(scope).iter().rev().copied().collect();
        while let Some(id) = todo.pop() {
            out.push(id);
            todo.extend(self.children(id).iter().rev());
        }
        out
    }

    /// Whether this element is the part meant: the component, with the option values asked for.
    /// `None`: it may be, depending on a value the code does not settle.
    fn is_part(&self, id: Id, part: &Part) -> Option<bool> {
        if !matches!(&self.tree.nodes[id].kind, Kind::Element { tag, ours: true, .. } if *tag == part.part) {
            return Some(false);
        }
        let mut sure = true;
        for (option, wanted) in &part.with {
            let default = self.facts(id).and_then(|f| f.main_action.as_ref().filter(|m| m.option == *option)).map_or("", |m| m.default.as_str());
            match self.values(id, option, default) {
                Some(values) if values.iter().all(|(_, v)| v == wanted) => {}
                Some(values) if values.iter().all(|(_, v)| v != wanted) => return Some(false),
                _ => sure = false,
            }
        }
        sure.then_some(true)
    }

    /// Something between the scope and the element decides whether, or how often, it is drawn.
    fn settled(&self, id: Id, scope: Id) -> bool {
        !self.tree.above(id).take_while(|&n| n != scope).any(|n| matches!(self.tree.nodes[n].kind, Kind::Repeat | Kind::Branch(_) | Kind::OneOf))
    }

    pub(super) fn parts(&self, scope: Id, whole: &Whole, parts: &[Part], out: &mut Vec<Report>) {
        let (rule, source, it, in_it) = (whole.rule, whole.source.as_str(), &whole.it, &whole.in_it);
        let within = self.everything_in(scope);
        // The reader could not see everything in here, so a part that seems missing may be there.
        let hidden = within.iter().any(|&id| matches!(self.tree.nodes[id].kind, Kind::Hole(..)) || self.tree.is_open(id));
        let found = |part: &Part| -> Vec<(Id, bool)> { within.iter().filter_map(|&id| self.is_part(id, part).map_or(Some((id, false)), |is| is.then_some((id, true)))).collect() };
        for part in parts {
            let all = found(part);
            let what = if part.with.is_empty() {
                format!("<{}>", part.part)
            } else {
                let mut with: Vec<String> = part.with.iter().map(|(k, v)| format!("{k} \"{v}\"")).collect();
                with.sort();
                format!("<{}> with {}", part.part, with.join(" and "))
            };
            let certain: Vec<Id> = all.iter().filter(|(id, is)| *is && self.settled(*id, scope)).map(|(id, _)| *id).collect();
            let open = all.len() != certain.len();
            let wanted = part.count.as_str();
            let range = wanted.split_once(" to ").and_then(|(a, b)| Some((a.parse::<usize>().ok()?, b.parse::<usize>().ok()?)));
            let at_least_one = matches!(wanted, "one" | "one or more") || range.is_some_and(|(low, _)| low > 0);
            if all.is_empty() && at_least_one {
                out.push(self.report_as(rule, source, scope, !hidden, format!("{it} has no {what} here. Its composition asks for {wanted}.")));
            } else if wanted == "one" && certain.len() > 1 {
                // Two that can be on screen together.
                let both = certain
                    .iter()
                    .enumerate()
                    .flat_map(|(i, &a)| certain[..i].iter().map(move |&b| (b, a)))
                    .filter_map(|(a, b)| Some((b, self.tree.together(a, &[], b, &[])?)))
                    .max_by_key(|(_, sure)| *sure);
                if let Some((second, sure)) = both {
                    out.push(self.report_as(rule, source, second, sure, format!("{it} has {} {what} here. Its composition asks for one.", certain.len())));
                }
            } else if let Some((low, high)) = range
                && !open
                && !certain.is_empty()
                && (certain.len() < low || certain.len() > high)
            {
                out.push(self.report_as(rule, source, scope, true, format!("{it} has {} {what} here. Its composition asks for {wanted}.", certain.len())));
            }
            // It comes after another part of the same level.
            if let Some(before) = &part.after
                && let Some(other) = parts.iter().find(|p| p.part == *before)
            {
                let place = |id: Id| within.iter().position(|&n| n == id);
                let last = found(other).iter().filter_map(|(id, _)| place(*id)).max();
                for (id, is) in &all {
                    if let (Some(here), Some(last)) = (place(*id), last)
                        && here < last
                    {
                        out.push(self.report_as(rule, source, *id, *is, format!("{in_it}, {what} comes after <{before}>. Here it comes before it.")));
                    }
                }
            }
            // It is the last of its kind here.
            if part.last {
                let kind: Vec<Id> = within.iter().copied().filter(|&n| matches!(&self.tree.nodes[n].kind, Kind::Element { tag, ours: true, .. } if *tag == part.part)).collect();
                for (id, is) in &all {
                    if kind.last().is_some_and(|last| last != id) {
                        let sure = *is && !hidden && kind.iter().all(|&n| self.settled(n, scope));
                        out.push(self.report_as(rule, source, *id, sure, format!("{in_it}, {what} is the last <{}>. Here another comes after it.", part.part)));
                    }
                }
            }
            for (id, is) in &all {
                for option in &part.without {
                    // Only where it is this part for certain; whether a part that may be it has the option says nothing.
                    let sure = match self.tree.prop(*id, option) {
                        _ if !*is => continue,
                        None | Some(Prop::Nothing) => continue,
                        Some(Prop::Str(_) | Prop::Text(_) | Prop::Num(_) | Prop::Bool(_)) => true,
                        Some(_) => false,
                    };
                    out.push(self.report_as(rule, source, *id, sure, format!("{in_it}, {what} has no `{option}`. Here it is given one.")));
                }
            }
            for (id, is) in &all {
                for stranger in self.everything_in(*id) {
                    if let Kind::Element { tag, ours: true, .. } = &self.tree.nodes[stranger].kind
                        && part.never.contains(tag)
                    {
                        out.push(self.report_as(rule, source, stranger, *is, format!("{in_it}, a <{tag}> is never inside <{}>.", part.part)));
                    }
                }
                if whole.by_part && !part.inside.is_empty() {
                    let own = self.facts(*id).and_then(|f| f.sources.get(rule)).map_or(source, String::as_str).to_string();
                    let inner = Whole { rule, source: own, it: format!("<{}>", part.part), in_it: format!("In <{}>", part.part), by_part: true };
                    self.parts(*id, &inner, &part.inside, out);
                } else {
                    self.parts(*id, whole, &part.inside, out);
                }
            }
        }
    }
}
