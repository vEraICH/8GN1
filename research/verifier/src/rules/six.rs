//! Six rules written from the instruction files alone, before any answer or screen about them was read (issue #213).
use super::{Check, Main, Name, Report, key, plain, same};
use crate::tree::{Id, Kind, Prop};

/// Stands for a piece of text that is only known when the app runs.
const UNKNOWN: char = '\u{1}';
/// How many wordings of one text are looked at.
const WAYS: usize = 24;

impl Check<'_> {
    // ---- What the rules below share

    /// Every wording a value may have, with a mark for each piece that is not known.
    fn wordings(prop: &Prop) -> Vec<String> {
        let mut out = match prop {
            Prop::Nothing | Prop::Bool(_) => vec![String::new()],
            Prop::Str(s) => vec![s.clone()],
            Prop::Num(n) => vec![n.to_string()],
            Prop::Text(parts) => parts.iter().fold(vec![String::new()], |so_far, part| {
                let next = Self::wordings(part);
                so_far.iter().flat_map(|a| next.iter().map(move |b| format!("{a}{b}"))).take(WAYS).collect()
            }),
            Prop::OneOf(options) => options.iter().flat_map(|(_, p)| Self::wordings(p)).collect(),
            _ => vec![UNKNOWN.to_string()],
        };
        out.truncate(WAYS);
        out
    }

    /// Every wording of what is shown inside a node. Words made only for a screen reader are not shown.
    fn shows(&self, id: Id) -> Vec<String> {
        self.shows_but(id, &|_| false)
    }

    /// The same, without what `not` names and what is inside it.
    fn shows_but(&self, id: Id, not: &dyn Fn(Id) -> bool) -> Vec<String> {
        if not(id) {
            return vec![String::new()];
        }
        let mut out: Vec<String> = match &self.tree.nodes[id].kind {
            Kind::Text(p) | Kind::Hole(_, Some(p)) => Self::wordings(p),
            Kind::Hole(_, None) => vec![UNKNOWN.to_string()],
            Kind::Element { .. } if self.classes(id).0.iter().any(|w| w == "sr-only") => vec![String::new()],
            Kind::Slot(_) => vec![String::new()],
            Kind::OneOf => self.children(id).iter().flat_map(|&c| self.shows_but(c, not)).collect(),
            _ => self.children(id).iter().fold(vec![String::new()], |so_far, &c| {
                let next = self.shows_but(c, not);
                // Pieces of a text stand together; an element stands apart from what is next to it.
                let gap = if matches!(self.tree.nodes[c].kind, Kind::Element { .. }) { " " } else { "" };
                so_far.iter().flat_map(|a| next.iter().map(move |b| format!("{a}{gap}{b}{gap}"))).take(WAYS).collect()
            }),
        };
        out.truncate(WAYS);
        out
    }

    /// The nodes inside this one, not counting what opens over it.
    fn inside(&self, id: Id) -> Vec<Id> {
        let mut out = vec![];
        for &c in self.children(id) {
            if !self.is(c, |f| f.view) {
                out.push(c);
                out.extend(self.inside(c));
            }
        }
        out
    }

    fn in_a_list(&self, id: Id, upto: Id) -> bool {
        self.tree.above(id).take_while(|&n| n != upto).any(|n| matches!(self.tree.nodes[n].kind, Kind::Repeat))
    }

    // ---- input.md rule 5: a `Select` is for a short, fixed list. Counts what is drawn inside it.

    pub(super) fn choices_are_few(&self) -> (Vec<Report>, usize) {
        let (mut out, mut asked) = (vec![], 0);
        for id in self.ids() {
            let Some(fact) = self.facts(id).and_then(|f| f.choices.as_ref()) else { continue };
            asked += 1;
            let tag = self.tree.tag(id).unwrap_or_default();
            let mut report = |sure, message| out.push(self.report("short-fixed-list", "input.md, rule 5", id, sure, message));
            let (least, most) = self.count(id, &fact.element);
            let choices: Vec<Id> = self.below(id).into_iter().filter(|&n| self.tree.tag(n) == Some(&fact.element)).collect();
            let times = choices.iter().filter(|&&c| self.shows(c).iter().all(|w| is_time(w))).count();
            if times >= 3 && times + 1 >= choices.len() {
                report(true, format!("The choices of this <{tag}> are times of the day. That is not a list: use an input for a time."));
            } else if least > fact.most {
                report(true, format!("This <{tag}> has {least} choices. It is for a short list, up to about {}.", fact.most));
            } else if let Some(most) = most.filter(|&m| m > fact.most) {
                report(false, format!("This <{tag}> may have {most} choices. It is for a short list, up to about {}.", fact.most));
            } else if most.is_none() {
                report(false, format!("The choices of this <{tag}> come from data, so nothing says that the list is short, or that it stays the same."));
            }
        }
        (out, asked)
    }

    /// The fewest and the most elements of one kind that are drawn inside a node. No most: a list of unknown length.
    fn count(&self, id: Id, tag: &str) -> (usize, Option<usize>) {
        let own = usize::from(self.tree.tag(id) == Some(tag));
        let inside: Vec<(usize, Option<usize>)> = self.children(id).iter().map(|&c| self.count(c, tag)).collect();
        match &self.tree.nodes[id].kind {
            Kind::OneOf => (inside.iter().map(|c| c.0).min().unwrap_or(0), inside.iter().map(|c| c.1).try_fold(0, |a, b| Some(a.max(b?)))),
            Kind::Repeat => (0, inside.iter().all(|c| c.1 == Some(0)).then_some(0)),
            // Something that draws a whole list by itself is not known to be one.
            _ => (own + inside.iter().map(|c| c.0).sum::<usize>(), inside.iter().map(|c| c.1).try_fold(own, |a, b| Some(a + b?))),
        }
    }

    // ---- dialog.md rule 2: the main action is last in the footer, Cancel before it, and Cancel is quiet. Looks at the order.

    pub(super) fn main_action_is_last(&self) -> (Vec<Report>, usize) {
        const SOURCE: &str = "dialog.md, rule 2";
        const RULE: &str = "main-action-last";
        let (mut out, mut asked) = (vec![], 0);
        for footer in self.ids().filter(|&id| self.is(id, |f| f.main_last)) {
            let actions: Vec<Id> = self.inside(footer).into_iter().filter(|&n| self.is(n, |f| f.main_action.is_some())).collect();
            if actions.is_empty() {
                continue;
            }
            asked += 1;
            // Without a primary action, a destructive one is the main one.
            let mut main = self.main_actions(footer, footer);
            if main.is_empty() {
                main = actions.iter().flat_map(|&a| self.with_variant(a, |fact, v| fact.strong.iter().any(|s| s == v))).collect();
            }
            // Drawn from right to left, the first one in the code stands last.
            let turned = self.classes(footer).0.iter().any(|w| w == "flex-row-reverse");
            let late = main.iter().find_map(|m| {
                let after = actions.iter().filter(|&&a| if turned { a < m.id } else { a > m.id }).filter(|&&a| !main.iter().any(|other| other.id == a));
                after.filter_map(|&a| Some((m.id, a, self.tree.together(m.id, &m.conds, a, &[])?))).max_by_key(|found| found.2)
            });
            if let Some((id, after, sure)) = late {
                let words = plain(&self.words(after));
                out.push(self.report(RULE, SOURCE, id, sure, format!("\"{words}\" comes after the main action. The main action is last, with Cancel before it.")));
            }
            for &a in actions.iter().filter(|&&a| !main.iter().any(|m| m.id == a)) {
                let words = plain(&self.words(a));
                let is_cancel = self.table.cancel_words.contains(&words);
                let closes = self.tree.above(a).take_while(|&n| n != footer).any(|n| self.is(n, |f| f.closes));
                let loud = self.with_variant(a, |fact, v| v != fact.quiet);
                if !loud.is_empty() && (is_cancel || (closes && !main.is_empty())) {
                    let sure = is_cancel && loud.iter().any(|l| l.conds.is_empty());
                    let quiet = &self.facts(a).and_then(|f| f.main_action.as_ref()).unwrap().quiet;
                    out.push(self.report(RULE, SOURCE, a, sure, format!("\"{words}\" closes the dialog without the main action, and is not \"{quiet}\".")));
                }
            }
            // A single button that only closes, such as "Done" on a record that was read, has nothing to cancel.
            // One that also does something, such as "Delete", does more than close.
            let only_closes =
                |a: Id| matches!(self.tree.prop(a, "onClick"), None | Some(Prop::Nothing)) && self.tree.above(a).take_while(|&n| n != footer).any(|n| self.is(n, |f| f.closes));
            if let ([only], [_]) = (&actions[..], &main[..])
                && !only_closes(*only)
            {
                out.push(self.report(RULE, SOURCE, *only, false, "The main action stands alone: there is no Cancel before it.".into()));
            }
        }
        for view in self.ids().filter(|&id| self.is(id, |f| f.view && f.has_main_last)) {
            let inside = self.inside(view);
            let footers: Vec<Id> = inside.iter().copied().filter(|&n| self.is(n, |f| f.main_last)).collect();
            let main = self.main_actions(view, view);
            let in_footer = |id: Id| self.tree.above(id).any(|n| footers.contains(&n));
            if main.is_empty() || main.iter().any(|m| in_footer(m.id)) {
                continue;
            }
            asked += usize::from(footers.is_empty());
            let sure = main[0].conds.is_empty() && !self.in_a_list(main[0].id, view) && !self.opens_something(main[0].id, view);
            let tag = self.tree.tag(view).unwrap_or_default();
            out.push(self.report(RULE, SOURCE, main[0].id, sure, format!("The main action of this <{tag}> is not in the footer.")));
        }
        (out, asked)
    }

    /// The same button for each of its looks that passes the test, with what holds then.
    fn with_variant(&self, id: Id, test: impl Fn(&crate::table::OptionFact, &str) -> bool) -> Vec<Main> {
        let Some(fact) = self.facts(id).and_then(|f| f.main_action.as_ref()) else { return vec![] };
        let values = self.values(id, &fact.option, &fact.default).unwrap_or_default();
        let all = values.iter().all(|(_, v)| test(fact, v));
        let found = values.into_iter().filter(|(_, v)| test(fact, v));
        found.map(|(conds, _)| Main { id, conds: if all { vec![] } else { conds }, repeated: None }).take(if all { 1 } else { WAYS }).collect()
    }

    fn opens_something(&self, id: Id, upto: Id) -> bool {
        self.tree.above(id).take_while(|&n| n != upto).any(|n| self.is(n, |f| f.opens_choices))
    }

    // ---- segmented.md rule 3: labels of one or two words. Counts the words a choice shows.

    pub(super) fn labels_are_short(&self) -> (Vec<Report>, usize) {
        let (mut out, mut asked) = (vec![], 0);
        for id in self.ids() {
            let Some(most) = self.facts(id).and_then(|f| f.label_words) else { continue };
            // What stands beside the label, such as a count in a Badge, is not the label.
            let shown = self.shows_but(id, &|n| n != id && self.is(n, |f| f.beside_label));
            // A label that is not known at all cannot be judged.
            if shown.iter().all(|w| count_words(w).0 == 0) {
                continue;
            }
            asked += 1;
            let tag = self.tree.tag(id).unwrap_or_default();
            let longest = shown.iter().max_by_key(|w| (count_words(w).0, count_words(w).1)).unwrap();
            let (words, unknown) = count_words(longest);
            if words > most || (words == most && unknown) {
                let label = longest.split_whitespace().collect::<Vec<_>>().join(" ").replace(UNKNOWN, "…");
                // Where people's names stand, a long one may be a name somebody has, and nobody chose it.
                let a_name = self.tree.above(id).any(|n| self.is(n, |f| f.holds_names));
                out.push(self.report(
                    "short-labels",
                    "segmented.md, rule 3",
                    id,
                    words > most && !a_name,
                    format!("The label \"{label}\" of this <{tag}> is longer than {most} words."),
                ));
            }
        }
        (out, asked)
    }

    // ---- input.md rule 9 (the horizontal field): the value is named with the row's label and the value. Compares the name with both.

    pub(super) fn values_say_their_label(&self) -> (Vec<Report>, usize) {
        let (mut out, mut asked) = (vec![], 0);
        for row in self.ids() {
            if !self.is(row, |f| f.names_value) {
                continue;
            }
            let Some(caption) = self.caption(row).and_then(|c| self.tree.prop(row, c)) else { continue };
            // What the row's label points at by its id is named by that label already.
            let tied = self.facts(row).and_then(|f| f.label.as_ref()).and_then(|l| self.tree.prop(row, &l.target)).filter(|t| !matches!(t, Prop::Nothing));
            let labels: Vec<String> = Self::wordings(caption).iter().map(|l| plain(l)).collect();
            let inside = self.inside(row);
            let is_control = |id: Id| self.is(id, |f| f.value || f.needs_name || f.main_action.is_some());
            let controls: Vec<Id> = inside.iter().copied().filter(|&n| is_control(n) && !self.tree.above(n).take_while(|&p| p != row).any(is_control)).collect();
            let apart = |n: Id| !std::iter::once(n).chain(self.tree.above(n)).take_while(|&p| p != row).any(is_control);
            let has_text = inside.iter().any(|&n| matches!(self.tree.nodes[n].kind, Kind::Text(_) | Kind::Hole(_, Some(_))) && apart(n));
            for id in controls {
                if tied.is_some() && same(tied, self.tree.prop(id, "id")) {
                    continue;
                }
                // A button that opens nothing, beside a value in plain text, does something to the value: it is not the value.
                let is_value = self.shows_value(id) || self.is(id, |f| f.needs_name) || self.opens_something(id, row);
                if self.tree.is_open(id) || (!is_value && has_text) {
                    continue;
                }
                asked += 1;
                let tag = self.tree.tag(id).unwrap_or_default();
                // A native control says its own value; what is pressed says only its name.
                let says_value = self.is(id, |f| f.needs_name) || self.is(id, |f| f.says_value);
                let mut report = |sure, message: String| out.push(self.report("value-has-label", "input.md, rule 9", id, sure && is_value, message));
                let option = self.facts(id).map(|f| f.named_by.as_str()).filter(|n| !n.is_empty()).unwrap_or("aria-label");
                let row_label = labels[0].replace(UNKNOWN, "…");
                let name = match self.tree.prop(id, option) {
                    None | Some(Prop::Nothing) if self.tree.prop(id, "aria-labelledby").is_some() => continue,
                    None | Some(Prop::Nothing) => {
                        report(true, format!("<{tag}> has no name of its own. The label \"{row_label}\" is not tied to it: give it an {option} with the label and the value."));
                        continue;
                    }
                    Some(name) => name,
                };
                if same(Some(name), Some(caption)) {
                    report(!says_value, format!("<{tag}> is named only by the label \"{row_label}\". The name must include the value too."));
                    continue;
                }
                let values: Vec<String> = self.shows(id).iter().map(|v| plain(v)).collect();
                let names: Vec<String> = Self::wordings(name).iter().map(|n| plain(n)).collect();
                let wrong: Vec<(bool, String)> = names.iter().filter_map(|n| wrong_name(n, &labels, &values, says_value)).collect();
                if let Some((sure, why)) = wrong.iter().max_by_key(|w| w.0) {
                    report(*sure && wrong.len() == names.len(), format!("<{tag}> {why}"));
                }
            }
        }
        (out, asked)
    }

    // ---- avatar.md rule 3: next to a visible name it is hidden, alone it has a name. Looks for the name in the text around it.

    pub(super) fn pictures_are_read_once(&self) -> (Vec<Report>, usize) {
        let (mut out, mut asked) = (vec![], 0);
        for id in self.ids() {
            let Some(fact) = self.facts(id).and_then(|f| f.picture.as_ref()) else { continue };
            if self.tree.is_open(id) {
                continue;
            }
            asked += 1;
            let tag = self.tree.tag(id).unwrap_or_default();
            let mut report = |sure, message| out.push(self.report("read-once", "avatar.md, rule 3", id, sure, message));
            let given = |n: Id, option: &str| match self.tree.prop(n, option) {
                None | Some(Prop::Nothing | Prop::Bool(false)) => Some(false),
                Some(Prop::Str(s)) if s.trim().is_empty() || s == "false" => Some(false),
                Some(Prop::OneOf(ways)) if ways.iter().any(|(_, w)| matches!(w, Prop::Nothing | Prop::Bool(false))) => None,
                Some(Prop::Unknown(_)) if option == "aria-hidden" => None,
                Some(_) => Some(true),
            };
            // Hidden by itself, by something around it, or by the part that draws it as its icon.
            let by_part = |n: Id| match &self.tree.nodes[n].kind {
                Kind::Slot(option) => self.tree.above(n).next().is_some_and(|owner| self.is(owner, |f| f.hides.contains(option))),
                _ => false,
            };
            let hidden: Vec<Option<bool>> = std::iter::once(id).chain(self.tree.above(id)).map(|n| if by_part(n) { Some(true) } else { given(n, "aria-hidden") }).collect();
            if !hidden.contains(&Some(true)) && hidden.contains(&None) {
                continue;
            }
            let hidden = hidden.contains(&Some(true));
            // The letters come from a name, or are the first letters of one.
            let mut names: Vec<&Prop> = vec![];
            for option in [&fact.letters, &fact.text, "aria-label"] {
                match self.tree.prop(id, option) {
                    Some(Prop::Made(_, from)) => names.extend(from),
                    Some(p) => names.push(p),
                    None => {}
                }
            }
            let visible = self.name_beside(id, &names);
            // A thing that is pressed and has a name of its own is read as that name, and nothing inside it is.
            let covered = self.tree.above(id).any(|n| self.is(n, |f| f.value || f.main_action.is_some()) && given(n, "aria-label") == Some(true));
            let has_picture = given(id, &fact.source) != Some(false);
            let named = given(id, "aria-label") == Some(true) || given(id, "aria-labelledby") == Some(true) || (has_picture && given(id, &fact.text) == Some(true));
            match (visible, hidden, named) {
                (Beside::Name(sure), false, _) => {
                    report(sure && !covered, format!("The name beside this <{tag}> is on screen, so it is read twice. Hide the <{tag}> with aria-hidden."))
                }
                (_, false, false) if !covered => report(true, format!("This <{tag}> is not hidden, and it has no name: only its letters are read.")),
                (Beside::Nothing, true, _) if !covered => report(false, format!("This <{tag}> is hidden, and no name stands beside it, so nobody is told who it is.")),
                (Beside::Name(false), true, _) if !covered => {
                    report(false, format!("This <{tag}> is hidden, and the name beside it is not always on screen with it. Then nobody is told who it is."))
                }
                _ => {}
            }
        }
        (out, asked)
    }

    /// Whatever is chosen inside a node, words that are read stand there whenever the picture is on screen.
    fn always_says(&self, at: Id, picture: Id, muted: &dyn Fn(Id) -> bool, has_words: &dyn Fn(&Prop) -> bool) -> bool {
        let says = |c: Id| self.always_says(c, picture, muted, has_words);
        match &self.tree.nodes[at].kind {
            Kind::Text(text) | Kind::Hole(_, Some(text)) => has_words(text),
            Kind::Slot(option) if option != "children" => false,
            Kind::Repeat => false,
            Kind::OneOf => self.children(at).iter().filter(|&&c| self.tree.together(picture, &[], c, &[]).is_some()).all(|&c| says(c)),
            _ => !muted(at) && self.children(at).iter().any(|&c| says(c)),
        }
    }

    /// Looks further and further out for text that says one of these names, as far as the item, row or block it is in.
    /// From an option that a part draws beside its own words, it looks in that part and no further: a
    /// neighbour's words are not this part's name.
    fn name_beside(&self, id: Id, names: &[&Prop]) -> Beside {
        let mut found = Beside::Nothing;
        let judge = |text: &Prop, found: &mut Beside| {
            if names.iter().any(|name| is_name(text, name)) {
                return true;
            }
            if Self::wordings(text).iter().any(|w| w.chars().any(|c| c.is_alphabetic() || c == UNKNOWN)) {
                *found = Beside::Unsure;
            }
            false
        };
        // Words that a screen reader is not given say nothing to the one who needs them.
        let muted = |p: Id| match self.tree.prop(p, "aria-hidden") {
            Some(Prop::Bool(hidden)) => *hidden,
            Some(Prop::Str(said)) => said != "false",
            _ => false,
        };
        let unread = |n: Id, upto: Id| self.tree.above(n).take_while(|&p| p != upto).any(muted);
        let has_words = |text: &Prop| Self::wordings(text).iter().all(|w| w.chars().any(|c| c.is_alphabetic() || c == UNKNOWN));
        for up in self.tree.above(id) {
            for n in self.inside(up) {
                let (Kind::Text(text) | Kind::Hole(_, Some(text))) = &self.tree.nodes[n].kind else { continue };
                let Some(sure) = self.tree.beside(id, &[], n, &[]) else { continue };
                if unread(n, up) {
                    continue;
                }
                if judge(text, &mut found) {
                    return Beside::Name(sure);
                }
            }
            if let Kind::Slot(option) = &self.tree.nodes[up].kind {
                let owner = self.tree.above(up).next().filter(|&owner| self.is(owner, |f| f.draws_beside.contains(option)));
                let Some(owner) = owner else { break };
                // The part's own words: what is inside it, and the words it shows from an option of its own.
                // Words in another option of the part, such as a count in its badge, are not its name.
                let elsewhere = |n: Id| self.tree.above(n).take_while(|&p| p != owner).any(|p| matches!(&self.tree.nodes[p].kind, Kind::Slot(other) if other != "children"));
                for n in self.inside(owner) {
                    let (Kind::Text(text) | Kind::Hole(_, Some(text))) = &self.tree.nodes[n].kind else { continue };
                    let Some(sure) = self.tree.beside(id, &[], n, &[]) else { continue };
                    if elsewhere(n) || unread(n, owner) {
                        continue;
                    }
                    if judge(text, &mut found) {
                        // When the name is not there, other words may stand in its place.
                        let instead = self.inside(owner).into_iter().any(|m| {
                            let (Kind::Text(text) | Kind::Hole(_, Some(text))) = &self.tree.nodes[m].kind else { return false };
                            // Another branch of the same choice is not enough: a third one may be empty.
                            let one_choice = || self.tree.above(n).filter(|&up| matches!(self.tree.nodes[up].kind, Kind::OneOf)).any(|up| self.tree.above(m).any(|o| o == up));
                            m != n
                                && has_words(text)
                                && !elsewhere(m)
                                && !unread(m, owner)
                                && (self.always_with(m, id) || (self.tree.together(n, &[], m, &[]).is_none() && !one_choice()))
                        }) || self.always_says(owner, id, &|n| muted(n), &has_words);
                        return Beside::Name(sure && (instead || self.always_with(n, id)));
                    }
                }
                // A name given to the part itself is what is read for all of it.
                let shown = self.facts(owner).map(|f| [f.named_by.as_str(), f.caption.as_str(), "aria-label"]).unwrap_or_default();
                for option in shown.into_iter().filter(|o| !o.is_empty()) {
                    // Each way the option may be given, and only where the picture is on screen with it.
                    let ways = match self.tree.prop(owner, option) {
                        Some(Prop::OneOf(ways)) => ways.clone(),
                        Some(text) => vec![(vec![], text.clone())],
                        None => continue,
                    };
                    let of_picture = self.tree.conditions(id, &[], owner);
                    for (when, text) in &ways {
                        let Some(sure) = self.tree.together(id, &[], owner, when) else { continue };
                        if judge(text, &mut found) {
                            // The name is there whenever the picture is, or only in some cases.
                            let bare = ways.iter().any(|(when, text)| !has_words(text) && self.tree.together(id, &[], owner, when).is_some());
                            return Beside::Name(sure && (!bare || when.iter().all(|c| of_picture.contains(c))));
                        }
                    }
                }
                // Options handed on as a whole, `{...brand}`, may hold the name.
                if self.tree.is_open(owner) && matches!(found, Beside::Nothing) {
                    found = Beside::Unsure;
                }
                break;
            }
            // A list of pictures given as one option is still that option.
            if matches!(self.tree.nodes[up].kind, Kind::Repeat) && self.tree.above(up).next().is_some_and(|p| matches!(self.tree.nodes[p].kind, Kind::Slot(_))) {
                continue;
            }
            // A caption says what it is around.
            if let Some(text) = self.caption(up).and_then(|c| self.tree.prop(up, c)) {
                let ways = match text {
                    Prop::OneOf(ways) => ways.clone(),
                    text => vec![(vec![], text.clone())],
                };
                let of_picture = self.tree.conditions(id, &[], up);
                for (when, text) in &ways {
                    let Some(sure) = self.tree.together(id, &[], up, when) else { continue };
                    // Words that are known and are not the name, such as "Owner", do not say who it is. A sentence with a name
                    // for the letters in it, such as "Mara Lindholm is away", may.
                    let mut unknown = Beside::Nothing;
                    let is_name = judge(text, &mut unknown);
                    if Self::wordings(text).iter().any(|w| w.contains(UNKNOWN) || names.iter().any(|name| holds_letters(w, name))) && matches!(found, Beside::Nothing) {
                        found = unknown;
                    }
                    if is_name {
                        let bare = ways.iter().any(|(when, text)| !has_words(text) && self.tree.together(id, &[], up, when).is_some());
                        return Beside::Name(sure && (!bare || when.iter().all(|c| of_picture.contains(c))));
                    }
                }
            }
            // Past this, what is found belongs to something else.
            if matches!(self.tree.nodes[up].kind, Kind::Repeat) || (self.is(up, |f| f.view || f.has_actions_place || f.row) || self.caption(up).is_some()) {
                break;
            }
        }
        found
    }

    // ---- progress.md rule 1: every bar has a name. Looks at the bar's options, and for a number beside a drawn one.

    pub(super) fn bars_are_named(&self) -> (Vec<Report>, usize) {
        let (mut out, mut asked) = (vec![], 0);
        let bars: Vec<Id> = self.ids().filter(|&id| self.is(id, |f| f.bar.is_some()) && !self.tree.is_open(id)).collect();
        if bars.is_empty() {
            return (out, asked);
        }
        let index = self.index();
        for id in bars {
            asked += 1;
            let fact = self.facts(id).and_then(|f| f.bar.as_ref()).unwrap();
            let tag = self.tree.tag(id).unwrap_or_default();
            let mut report = |sure, message| out.push(self.report("bar-has-name", "progress.md, rule 1", id, sure, message));
            // It has words of its own, unless it is given empty ones.
            if fact.has_default {
                if matches!(self.tree.prop(id, &fact.name), Some(Prop::Str(s)) if s.trim().is_empty()) {
                    report(true, format!("The {} of this <{tag}> is empty.", fact.name));
                }
                continue;
            }
            let sometimes = matches!(self.tree.prop(id, &fact.name), Some(Prop::OneOf(ways)) if ways.iter().any(|(_, w)| matches!(w, Prop::Nothing)));
            let named = !matches!(self.name_of(id, &index), Name::None | Name::PointsAtNothing(_));
            let role = self.tree.prop(id, "role").and_then(key);
            if named && (!fact.needs_role || role.is_some()) {
                if sometimes {
                    report(false, format!("This <{tag}> has no name in some cases."));
                }
                continue;
            }
            if fact.number_beside && self.number_beside(id) {
                continue;
            }
            let hidden = std::iter::once(id).chain(self.tree.above(id)).any(|n| matches!(self.tree.prop(n, "aria-hidden"), Some(Prop::Bool(true) | Prop::Str(_))));
            let message = match (named, fact.number_beside) {
                (true, _) => format!("This <{tag}> has an {} and no role, so the name is not read. Give it role=\"img\".", fact.name),
                (_, true) => format!("This <{tag}> is only a drawing. Give it role=\"img\" and an {}, or show the number beside it.", fact.name),
                _ => format!("This <{tag}> has no name. Give it an {}.", fact.name),
            };
            report(!hidden, message);
        }
        (out, asked)
    }

    /// A number, or a text not known, in what the bar stands in: its own element, or the one around that when it is alone there.
    fn number_beside(&self, id: Id) -> bool {
        for up in self.tree.above(id) {
            let texts: Vec<String> = self
                .inside(up)
                .iter()
                .filter_map(|&n| match &self.tree.nodes[n].kind {
                    Kind::Text(p) | Kind::Hole(_, Some(p)) => Some(Self::wordings(p)),
                    _ => None,
                })
                .flatten()
                .collect();
            if texts.iter().any(|t| t.contains(UNKNOWN) || t.chars().any(|c| c.is_ascii_digit())) {
                return true;
            }
            if matches!(self.tree.nodes[up].kind, Kind::Repeat | Kind::Slot(_)) || self.is(up, |f| f.view || f.has_actions_place || f.row) {
                return false;
            }
            // Words with no number: this is the group the bar belongs to.
            if texts.iter().any(|t| !t.trim().is_empty()) {
                return false;
            }
        }
        false
    }
}

enum Beside {
    /// The name is on screen beside it; `false` when it only may be.
    Name(bool),
    /// There are words beside it, and nothing says whether they are the name.
    Unsure,
    Nothing,
}

/// `9:30`, `09:30`, `9:30 am`, or an hour with its half.
fn is_time(words: &str) -> bool {
    let words = words.trim().to_lowercase();
    let clock = words.trim_end_matches("am").trim_end_matches("pm").trim();
    let Some((hour, minute)) = clock.split_once(':') else { return false };
    let number = |s: &str, most: usize| s == UNKNOWN.to_string() || (s.len() <= 2 && s.parse::<usize>().is_ok_and(|n| n <= most));
    number(hour, 24) && minute.len() == 2 && number(minute, 59)
}

/// How many words a label has, and whether part of it is not known. A count at the end, as in "Open 12" or "Open (12)", is not a word.
fn count_words(label: &str) -> (usize, bool) {
    let mut words: Vec<&str> = label.split_whitespace().filter(|w| w.chars().any(|c| c.is_alphanumeric() || c == UNKNOWN)).collect();
    if words.len() > 1 && words.last().is_some_and(|w| !w.chars().any(char::is_alphabetic)) {
        words.pop();
    }
    let known = words.iter().filter(|w| w.chars().any(char::is_alphanumeric)).count();
    (known, known < words.len())
}

/// What is wrong with a name in a row, if anything, and whether that is certain. All words are in small letters.
fn wrong_name(name: &str, labels: &[String], values: &[String], says_value: bool) -> Option<(bool, String)> {
    let shown = name.replace(UNKNOWN, "…");
    let words = |s: &str| s.split(|c: char| !c.is_alphanumeric() && c != UNKNOWN).filter(|w| !w.is_empty()).map(String::from).collect::<Vec<_>>();
    let all = words(name);
    if all.is_empty() {
        return Some((true, "has an empty name.".into()));
    }
    let unknown = name.contains(UNKNOWN);
    // One word of the label is enough: "Due: 12 March" in the row "Due date".
    let label = labels.iter().find(|l| words(l).iter().any(|w| all.contains(w)));
    let Some(label) = label else {
        // What is not known may be the label.
        let sure = !unknown && !labels.iter().any(|l| l.contains(UNKNOWN));
        return (all.iter().any(|w| w.chars().any(char::is_alphanumeric)))
            .then(|| (sure, format!("is named \"{shown}\", without the row's label \"{}\".", labels[0].replace(UNKNOWN, "…"))));
    };
    let of_label = words(label);
    let rest: Vec<&String> = all.iter().filter(|w| !of_label.contains(w)).collect();
    if unknown {
        return None;
    }
    if rest.is_empty() && !values.iter().any(|v| !v.is_empty() && name.contains(v.as_str())) {
        return Some((!says_value, format!("is named \"{shown}\": the label without the value.")));
    }
    let known: Vec<&String> = values.iter().filter(|v| !v.is_empty() && !v.contains(UNKNOWN)).collect();
    let said = known.iter().any(|v| words(v).iter().all(|w| all.contains(w)));
    (!known.is_empty() && known.len() == values.len() && !said).then(|| (false, format!("is named \"{shown}\", which does not say the value it shows, \"{}\".", known[0])))
}

/// Whether a text on screen says a name: the same words, the same value, or a name with these first letters.
/// Whether words that stand together in a sentence begin with these letters.
fn holds_letters(words: &str, name: &Prop) -> bool {
    let Prop::Str(name) = name else { return false };
    let first: String = words.split_whitespace().filter_map(|w| w.chars().next()).collect();
    name.len() <= 3 && name.len() > 1 && name.chars().all(char::is_uppercase) && first.contains(name.as_str())
}

fn is_name(text: &Prop, name: &Prop) -> bool {
    if same(Some(text), Some(name)) {
        return true;
    }
    match (text, name) {
        (Prop::Text(parts), _) => parts.iter().any(|p| is_name(p, name)),
        (Prop::OneOf(ways), _) => ways.iter().any(|(_, p)| is_name(p, name)),
        (_, Prop::OneOf(ways)) => ways.iter().any(|(_, p)| is_name(text, p)),
        (Prop::Str(text), Prop::Str(name)) => {
            let first: String = text.split_whitespace().filter_map(|w| w.chars().next()).collect();
            let letters = name.len() <= 3 && name.len() > 1 && name.chars().all(char::is_uppercase);
            let parts = text.split_whitespace().count();
            (name.len() > 3 && text.to_lowercase().contains(&name.to_lowercase())) || (letters && parts <= 4 && first == *name)
        }
        _ => false,
    }
}
