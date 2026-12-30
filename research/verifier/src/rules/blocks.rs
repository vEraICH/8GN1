//! A block is a piece of a screen built from a recipe. It names itself on its outer element, and is then held to
//! its composition: which parts, inside which, how many, in what order. The composition is the block's own data
//! file; nothing about any one block is written here.
use super::{Check, Report};
use crate::table::{Never, Part};
use crate::tree::{Cond, Id, Is, Kind, Prop};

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
    /// What stands in it and is not counted with it, with everything inside: a menu of its own.
    pub not: Vec<Id>,
}

/// HTML elements that hold words. A part of a composition never stands in one, so a value there that only the running
/// app knows, such as `{record.name}` in a paragraph, hides no part.
const HOLDS_WORDS: [&str; 30] = [
    "p",
    "span",
    "li",
    "dt",
    "dd",
    "td",
    "th",
    "h1",
    "h2",
    "h3",
    "h4",
    "h5",
    "h6",
    "strong",
    "em",
    "b",
    "i",
    "small",
    "code",
    "label",
    "legend",
    "caption",
    "figcaption",
    "summary",
    "option",
    "button",
    "a",
    "time",
    "abbr",
    "pre",
];

impl Check<'_> {
    pub(super) fn blocks_are_composed(&self) -> Vec<Report> {
        let mut out = vec![];
        if self.table.block.is_empty() {
            return out;
        }
        for id in self.ids() {
            let Some(Prop::Str(name)) = self.tree.prop(id, &self.table.block) else { continue };
            match self.table.blocks.get(name) {
                Some(composition) => {
                    let whole = Whole { rule: RULE, source: SOURCE.to_string(), it: format!("The block \"{name}\""), in_it: format!("In the block \"{name}\""), not: vec![] };
                    // The name stands on a part inside the block: the block is the component around it.
                    let (on, holds) = (&composition.root.on, &composition.root.holds);
                    let scope = if holds.is_empty() {
                        Some(id)
                    } else if self.tree.tag(id) != Some(on) && !self.tree.is_unread(id) {
                        let here = self.tree.tag(id).map_or("an element of your own".to_string(), |tag| format!("a <{tag}>"));
                        out.push(self.report(
                            RULE,
                            SOURCE,
                            id,
                            true,
                            format!("The block \"{name}\" has its name on the <{on}> that opens its <{holds}>. Here the name stands on {here}."),
                        ));
                        None
                    } else {
                        let around = self.tree.above(id).find(|&up| matches!(&self.tree.nodes[up].kind, Kind::Element { tag, ours: true, .. } if tag == holds));
                        if around.is_none() {
                            // Certain only where the rest of the screen was read: a button that is a component of its own, or is
                            // handed to a component that was not read, may stand in one.
                            let part_of_more =
                                self.tree.page || self.tree.above(id).any(|up| matches!(self.tree.nodes[up].kind, Kind::Element { .. }) && !self.is(up, |f| f.draws_nothing));
                            let handed = self.tree.above(id).any(|up| self.tree.is_unread(up) || self.tree.passed_on(up));
                            out.push(self.report(
                                RULE,
                                SOURCE,
                                id,
                                part_of_more && !handed,
                                format!("The block \"{name}\" is a <{holds}>, opened by the <{on}> that has its name. Here no <{holds}> stands around that <{on}>."),
                            ));
                        }
                        around
                    };
                    if let Some(scope) = scope {
                        self.parts(scope, &whole, &composition.parts, &mut out);
                    }
                }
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
    pub(super) fn is_part(&self, id: Id, part: &Part) -> Option<bool> {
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
        !self.tree.above(id).take_while(|&n| n != scope).any(|n| matches!(self.tree.nodes[n].kind, Kind::Repeat | Kind::Branch(_) | Kind::OneOf) || self.tree.passed_on(n))
            && !self.apart(id, scope)
    }

    /// Between the scope and the element, something opens over the page: what is in it is no part of the scope.
    pub(super) fn apart(&self, id: Id, scope: Id) -> bool {
        self.tree.above(id).take_while(|&n| n != scope).any(|n| self.is(n, |f| f.view))
    }

    /// Between the scope and the element stands something that holds words and no part: one of these components of ours,
    /// or an HTML element for text.
    fn in_words(&self, id: Id, scope: Id, ours_too: &[String]) -> bool {
        self.tree
            .above(id)
            .take_while(|&n| n != scope)
            .any(|n| matches!(&self.tree.nodes[n].kind, Kind::Element { tag, ours, .. } if if *ours { ours_too.contains(tag) } else { HOLDS_WORDS.contains(&tag.as_str()) }))
    }

    /// How many of these can be on screen together, at most: one of a choice, not every one that is written.
    /// They are put in groups of which only one can be there, and the groups are counted.
    fn at_once(&self, ids: &[Id]) -> usize {
        // Each is asked about the others, so a list past this length is counted as it is written.
        if ids.len() > 200 {
            return ids.len();
        }
        let mut groups: Vec<Vec<Id>> = vec![];
        for &id in ids {
            match groups.iter_mut().find(|group| group.iter().all(|&other| self.tree.together(id, &[], other, &[]).is_none())) {
                Some(group) => group.push(id),
                None => groups.push(vec![id]),
            }
        }
        groups.len()
    }

    pub(super) fn parts(&self, scope: Id, whole: &Whole, parts: &[Part], out: &mut Vec<Report>) {
        let (rule, source, it, in_it) = (whole.rule, whole.source.as_str(), &whole.it, &whole.in_it);
        let within: Vec<Id> = self
            .everything_in(scope)
            .into_iter()
            .filter(|&n| !whole.not.iter().any(|&not| n == not || self.tree.above(n).take_while(|&up| up != scope).any(|up| up == not)))
            .collect();
        // The reader could not see everything in here, so a part that seems missing may be there.
        let blind = |id: Id, part: &Part| {
            (matches!(self.tree.nodes[id].kind, Kind::Hole(..)) || self.tree.is_open(id))
                && !self.tree.above(id).take_while(|&n| n != scope).any(|n| {
                    self.tree.tag(n) == Some(&part.part)
                        || matches!(self.tree.nodes[n].kind, Kind::Slot(_)) && matches!(self.tree.nodes[self.tree.nodes[n].parent].kind, Kind::Element { ours: true, .. })
                })
        };
        let found = |part: &Part| -> Vec<(Id, bool)> { within.iter().filter_map(|&id| self.is_part(id, part).map_or(Some((id, false)), |is| is.then_some((id, true)))).collect() };
        for part in parts {
            // What stands in something that opens over this, such as a menu inside the menu, is no part of this one.
            let all: Vec<(Id, bool)> = found(part).into_iter().filter(|(id, _)| !self.apart(*id, scope)).collect();
            let hidden = within.iter().any(|&id| blind(id, part));
            let what = if !part.called.is_empty() {
                part.called.clone()
            } else if part.with.is_empty() {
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
            // Something not read stands directly in it: a page from a router, or the client's own part. It has its place there.
            let filled = rule != RULE
                && within.iter().any(|&id| {
                    matches!(self.tree.nodes[id].kind, Kind::Hole(..))
                        && !self.tree.above(id).take_while(|&n| n != scope).any(|n| {
                            matches!(self.tree.nodes[n].kind, Kind::Slot(_))
                                || matches!(self.tree.nodes[n].kind, Kind::Element { ours: true, .. }) && !self.is(n, |f| f.draws_nothing)
                        })
                });
            // A part that may be left out, and is asked for when the whole has certain option values. Never certain: the
            // whole may be right without it. Silent where something not read may hold it: not a name in a title or a value
            // in a paragraph, and not what is in a view that opens over it.
            if let Some(asked) = &part.asked
                && all.is_empty()
                && !within.iter().any(|&id| blind(id, part) && !self.apart(id, scope) && !self.in_words(id, scope, &asked.never_in))
                && let Some(tag) = self.tree.tag(scope)
                && self.is_part(scope, &Part { part: tag.to_string(), with: asked.when.clone(), ..Part::default() }) == Some(true)
            {
                let mut when: Vec<String> = asked.when.iter().map(|(k, v)| format!("{k} \"{v}\"")).collect();
                when.sort();
                out.push(self.report_as(rule, source, scope, false, format!("<{tag}> with {} has no <{}>. {} {}", when.join(" and "), part.part, asked.because, asked.then)));
            }
            if all.is_empty() && at_least_one && filled {
            } else if all.is_empty() && at_least_one {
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
                && !certain.is_empty()
                && (!open && certain.len() < low || certain.len() > high)
            {
                let asks = if low == 0 { format!("at most {high}") } else { wanted.to_string() };
                out.push(self.report_as(rule, source, scope, true, format!("{it} has {} {what} here. Its composition asks for {asks}.", certain.len())));
            }
            // It comes after another part of the same level, and so after what that one comes after. Only two that can be on
            // screen together have an order.
            if part.after.is_some() {
                let place = |id: Id| within.iter().position(|&n| n == id);
                let mut before: Vec<&Part> = vec![];
                let mut next = part.after.as_ref();
                while let Some(other) = next.and_then(|name| parts.iter().find(|p| p.part == *name))
                    && !before.iter().any(|p| std::ptr::eq(*p, other))
                {
                    before.push(other);
                    next = other.after.as_ref();
                }
                let before: Vec<(&Part, Vec<(Option<usize>, Id, bool)>)> =
                    before.into_iter().map(|other| (other, found(other).into_iter().map(|(n, is)| (place(n), n, is)).collect())).collect();
                for (id, is) in &all {
                    let here = place(*id);
                    let wrong = before.iter().find_map(|(other, theirs)| {
                        let later = theirs.iter().filter(|(place, ..)| *place > here);
                        let sure = later.filter_map(|(_, n, theirs)| self.tree.together(*id, &[], *n, &[]).map(|sure| sure && *theirs)).max()?;
                        Some((&other.part, sure))
                    });
                    if let Some((other, sure)) = wrong {
                        out.push(self.report_as(rule, source, *id, *is && sure, format!("{in_it}, {what} comes after <{other}>. Here it comes before it.")));
                    }
                }
            }
            // It is the last of its kind here.
            if part.last {
                let place = |id: Id| within.iter().position(|&n| n == id);
                let kind: Vec<Id> = within
                    .iter()
                    .copied()
                    .filter(|&n| matches!(&self.tree.nodes[n].kind, Kind::Element { tag, ours: true, .. } if *tag == part.part) && !self.apart(n, scope))
                    .collect();
                for (id, _) in all.iter().filter(|(id, _)| !self.apart(*id, scope)) {
                    // What holds when it is this part.
                    let mut ways: Vec<Vec<Cond>> = vec![vec![]];
                    for (option, wanted) in &part.with {
                        let default = self.facts(*id).and_then(|f| f.main_action.as_ref().filter(|m| m.option == *option)).map_or("", |m| m.default.as_str());
                        if let Some(values) = self.values(*id, option, default) {
                            ways = ways.iter().flat_map(|w| values.iter().filter(|(_, v)| v == wanted).map(|(c, _)| [w.clone(), c.clone()].concat())).collect();
                        } else {
                            ways = vec![vec![Cond { about: 0, is: Is::Unsaid, each: false, once: false }]];
                        }
                    }
                    let after = kind
                        .iter()
                        .filter(|&&n| place(n) > place(*id))
                        .flat_map(|&n| {
                            ways.iter().filter_map(move |w| {
                                self.tree.together(*id, w, n, &[]).map(|sure| {
                                    sure && (w.is_empty() || !self.tree.above(n).take_while(|&up| up != scope).any(|up| matches!(self.tree.nodes[up].kind, Kind::Repeat)))
                                })
                            })
                        })
                        .max();
                    if let Some(sure) = after {
                        out.push(self.report_as(rule, source, *id, sure, format!("{in_it}, the {what} is the last <{}>. Here another comes after it.", part.part)));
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
                    out.push(self.report_as(rule, source, *id, sure, format!("{in_it}, the {what} has no `{option}`. Here it is given one.")));
                }
            }
            for (id, is) in &all {
                let inside = self.everything_in(*id);
                for &stranger in &inside {
                    let Kind::Element { tag, ours: true, .. } = &self.tree.nodes[stranger].kind else { continue };
                    for never in &part.never {
                        match never {
                            Never::Tag(never) if never == tag => {
                                out.push(self.report_as(rule, source, stranger, *is, format!("{in_it}, a <{tag}> is never inside <{}>.", part.part)));
                            }
                            // A kind of it: the component with these option values.
                            Never::Part(never) => {
                                let mut with: Vec<String> = never.with.iter().map(|(k, v)| format!("{k} \"{v}\"")).collect();
                                with.sort();
                                match self.is_part(stranger, never) {
                                    Some(false) => {}
                                    kind => out.push(self.report_as(
                                        rule,
                                        source,
                                        stranger,
                                        *is && kind == Some(true),
                                        format!("{in_it}, a <{tag}> with {} is never inside <{}>.", with.join(" and "), part.part),
                                    )),
                                }
                            }
                            Never::Tag(_) => {}
                        }
                    }
                }
                // A count across kinds: so many of these, together.
                if let Some(most) = &part.most {
                    let counted: Vec<Id> = inside
                        .iter()
                        .copied()
                        .filter(|&n| matches!(&self.tree.nodes[n].kind, Kind::Element { tag, ours: true, .. } if most.of.contains(tag)) && !self.apart(n, *id))
                        .collect();
                    let (certain, loose): (Vec<Id>, Vec<Id>) = counted.iter().partition(|&&n| self.settled(n, *id));
                    let certain = certain.len();
                    let may = if certain + loose.len() > most.count { certain + self.at_once(&loose) } else { 0 };
                    let called = if most.called.is_empty() { "of these" } else { most.called.as_str() };
                    if certain > most.count {
                        out.push(self.report_as(rule, source, *id, *is, format!("{in_it}, <{}> holds at most {} {called}. Here it holds {certain}.", part.part, most.count)));
                    } else if may > most.count {
                        out.push(self.report_as(rule, source, *id, false, format!("{in_it}, <{}> holds at most {} {called}. Here it may hold {may}.", part.part, most.count)));
                    }
                }
                self.parts(*id, whole, &part.inside, out);
            }
        }
    }
}
