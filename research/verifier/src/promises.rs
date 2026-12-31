//! The promises that hold in one frame, 1 to 8 of the design (docs/design/0.2.0-drawn-verifier.md, "The general promises").
//! They ask only what the page shows: boxes, what cuts off what, and what a screen reader reads. No component is known here.
//!
//! 1, 2, 5 and 6 are certain: no intention makes them right. The others are "may be", and a sample that breaks one of them on
//! purpose says so with the line-up mark. Where even a certain one cannot be told for sure, it is "may be".
use crate::drawn::{Read, State};

mod steps;
pub use steps::screen;

pub const NAMES: [&str; 14] = [
    "comes-to-rest",
    "inside-the-window",
    "no-text-cut",
    "nothing-on-another",
    "nothing-squeezed",
    "hidden-is-gone",
    "told-apart",
    "easy-to-press",
    "touches-its-opener",
    "opens-inside-the-window",
    "nothing-else-moves",
    "closes-as-it-was",
    "reached-at-both-widths",
    "parts-stay-put",
];

pub struct Found {
    /// The node it is about. `None`: the page as a whole.
    pub node: Option<usize>,
    pub promise: usize,
    pub sure: bool,
    pub message: String,
}

/// Rounding, and a border: less than this is not seen.
const HAIR: f64 = 1.0;
/// What a finger needs, and half a pixel of rounding.
const FINGER: f64 = 43.5;
/// Things farther apart than this are not beside each other.
const BESIDE: f64 = 48.0;

/// Left, top, right, bottom.
#[derive(Clone, Copy)]
struct Area {
    l: f64,
    t: f64,
    r: f64,
    b: f64,
}

impl Area {
    fn of([x, y, w, h]: [f64; 4]) -> Area {
        Area { l: x, t: y, r: x + w, b: y + h }
    }
    fn w(&self) -> f64 {
        (self.r - self.l).max(0.0)
    }
    fn h(&self) -> f64 {
        (self.b - self.t).max(0.0)
    }
    /// How much the two share, sideways and up and down.
    fn shared(&self, other: &Area) -> (f64, f64) {
        (self.r.min(other.r) - self.l.max(other.l), self.b.min(other.b) - self.t.max(other.t))
    }
    fn holds(&self, other: &Area) -> bool {
        other.l >= self.l - HAIR && other.t >= self.t - HAIR && other.r <= self.r + HAIR && other.b <= self.b + HAIR
    }
}

/// What can be seen of a box, and how much of it something cuts off for good, sideways and up and down.
struct Shown {
    area: Area,
    lost: (f64, f64),
}

struct Page<'a> {
    nodes: &'a [Read],
    children: Vec<Vec<usize>>,
    camera: &'a str,
    frame: &'a str,
    line_up: &'a str,
    sample: bool,
    /// The window: how wide and high, and where the page is scrolled to.
    window: (f64, f64),
    scrolled: (f64, f64),
}

fn prop<'a>(node: &'a Read, name: &str) -> Option<&'a str> {
    node.props.get(name).map(String::as_str)
}

fn even(words: &str) -> String {
    words.split_whitespace().collect::<Vec<_>>().join(" ")
}
fn short(words: &str) -> String {
    let words = even(words);
    if words.chars().count() > 40 { format!("{}…", words.chars().take(40).collect::<String>()) } else { words }
}

/// Elements that are what they show: a picture, a control. A box of no size shows none of it.
const ITSELF: [&str; 10] = ["img", "svg", "canvas", "video", "input", "select", "textarea", "button", "progress", "iframe"];
/// What a drawing keeps for others to use, and does not draw.
const STORES: [&str; 9] = ["defs", "symbol", "filter", "clippath", "mask", "pattern", "marker", "lineargradient", "radialgradient"];
/// What never has a box of its own.
const BOXLESS: [&str; 9] = ["option", "optgroup", "datalist", "col", "colgroup", "br", "wbr", "source", "track"];
/// The `display` classes of the theme, which may take over from `hidden` at another width or in another state.
const DISPLAYS: [&str; 21] = [
    "block",
    "inline-block",
    "inline",
    "flex",
    "inline-flex",
    "grid",
    "inline-grid",
    "contents",
    "table",
    "inline-table",
    "table-caption",
    "table-cell",
    "table-column",
    "table-column-group",
    "table-footer-group",
    "table-header-group",
    "table-row",
    "table-row-group",
    "flow-root",
    "list-item",
    "revert",
];

/// The last part of a class name, and what stands before it: its variants. A colon inside brackets parts nothing.
fn variants(class: &str) -> (Vec<&str>, &str) {
    let (mut parts, mut depth, mut from) = (vec![], 0i32, 0);
    for (i, c) in class.char_indices() {
        match c {
            '[' | '(' => depth += 1,
            ']' | ')' => depth -= 1,
            ':' if depth == 0 => {
                parts.push(&class[from..i]);
                from = i + 1;
            }
            _ => {}
        }
    }
    (parts, class[from..].trim_matches('!'))
}

/// Whether a variant that only asks for the window's width holds in this window. `None`: it asks something else.
fn at_width(variant: &str, width: f64) -> Option<bool> {
    let (below, name) = variant.strip_prefix("max-").map_or((false, variant), |n| (true, n));
    let from = match name {
        "sm" => 640.0,
        "md" => 768.0,
        "lg" => 1024.0,
        "xl" => 1280.0,
        "2xl" => 1536.0,
        _ => return None,
    };
    Some((width >= from) != below)
}

impl<'a> Page<'a> {
    fn new(state: &'a State, line_up: &'a str, sample: bool) -> Option<Page<'a>> {
        let nodes = &state.nodes[..];
        let body = nodes.first()?;
        let mut children = vec![vec![]; nodes.len()];
        for (i, node) in nodes.iter().enumerate() {
            if let Some(p) = node.parent {
                children[p].push(i);
            }
        }
        let [w, h, ..] = body.page?;
        Some(Page { nodes, children, camera: &state.camera, frame: &state.frame, line_up, sample, window: (w, h), scrolled: (state.window.x, state.window.y) })
    }

    fn up(&self, i: usize) -> impl Iterator<Item = usize> + '_ {
        std::iter::successors(self.nodes[i].parent, |&p| self.nodes[p].parent)
    }
    fn with_up(&self, i: usize) -> impl Iterator<Item = usize> + '_ {
        std::iter::once(i).chain(self.up(i))
    }
    fn below(&self, i: usize) -> Vec<usize> {
        let mut out = vec![];
        let mut left: Vec<usize> = self.children[i].iter().rev().copied().collect();
        while let Some(n) = left.pop() {
            out.push(n);
            left.extend(self.children[n].iter().rev());
        }
        out
    }
    fn element(&self, i: usize) -> bool {
        self.nodes[i].text.is_none()
    }
    /// The element of a text, or itself.
    fn holder(&self, i: usize) -> usize {
        if self.element(i) { i } else { self.nodes[i].parent.unwrap_or(i) }
    }
    fn role(&self, i: usize) -> &str {
        self.nodes[i].name.as_deref().and_then(|n| n.split(' ').next()).unwrap_or("")
    }
    fn says(&self, i: usize, name: &str, value: &str) -> bool {
        prop(&self.nodes[i], name) == Some(value)
    }
    fn lined_up(&self, i: usize) -> bool {
        self.sample && self.with_up(i).any(|n| self.nodes[n].props.contains_key(self.line_up))
    }
    /// Left out of what a screen reader reads, or closed to everything.
    fn put_away(&self, i: usize) -> bool {
        self.with_up(i).any(|n| self.says(n, "aria-hidden", "true") || self.nodes[n].props.contains_key("inert"))
    }
    /// The one pixel that holds words for a screen reader only, or what stands in it.
    fn for_readers_only(&self, i: usize) -> bool {
        self.with_up(i).any(|n| {
            let node = &self.nodes[n];
            self.element(n) && !node.contents && !node.gone && matches!(node.pos.as_str(), "absolute" | "fixed") && node.place[2] <= 1.5 && node.place[3] <= 1.5
        })
    }
    /// Closed by the page's own word: what it says is shut is not squeezed, it is away.
    fn shut(&self, i: usize) -> bool {
        self.with_up(i).any(|n| {
            let node = &self.nodes[n];
            self.says(n, "aria-hidden", "true")
                || node.props.contains_key("inert")
                || node.props.contains_key("hidden")
                || self.says(n, "data-state", "closed")
                || node.clear
                || prop(node, "id").is_some_and(|id| self.nodes.iter().any(|o| prop(o, "aria-expanded") == Some("false") && prop(o, "aria-controls") == Some(id)))
        })
    }

    /// What can be seen of `area` now: cut by what cuts off around it, and by what scrolls.
    fn seen_part(&self, i: usize, area: Area) -> Area {
        self.within(i, area, false).area
    }
    /// What of `area` can be brought into view. What scrolls cuts nothing off for good.
    fn shown(&self, i: usize, area: Area) -> Shown {
        self.within(i, area, true)
    }
    /// `area` belongs to `i`. What is placed by itself escapes what it is not placed in.
    fn within(&self, i: usize, mut area: Area, reach: bool) -> Shown {
        let mut lost: (f64, f64) = (0.0, 0.0);
        let mut free = self.nodes[i].pos.as_str();
        for p in self.up(i) {
            if p == 0 {
                break;
            }
            let node = &self.nodes[p];
            let holds = match free {
                "fixed" => node.pos == "moved",
                "absolute" => !node.pos.is_empty(),
                _ => true,
            };
            if !holds {
                continue;
            }
            free = node.pos.as_str();
            let Some(over) = &node.over else { continue };
            let within = Area::of(node.place);
            for (axis, how) in over.iter().enumerate() {
                let (from, to, low, high) = if axis == 0 { (&mut area.l, &mut area.r, within.l, within.r) } else { (&mut area.t, &mut area.b, within.t, within.b) };
                if how == "c" {
                    let cut = (low - *from).max(0.0) + (*to - high).max(0.0);
                    if axis == 0 {
                        lost.0 = lost.0.max(cut)
                    } else {
                        lost.1 = lost.1.max(cut)
                    }
                    *from = from.max(low).min(high);
                    *to = to.min(high).max(*from);
                } else if how == "s" && !reach {
                    *from = from.max(low).min(high);
                    *to = to.min(high).max(*from);
                } else if how == "s" {
                    let length = (*to - *from).min(high - low).max(0.0);
                    *from = from.max(low).min(high - length);
                    *to = *from + length;
                }
            }
        }
        Shown { area, lost }
    }

    /// The words of everything in it that is drawn or read out.
    fn words(&self, i: usize) -> String {
        if let Some(text) = &self.nodes[i].text {
            return text.clone();
        }
        self.below(i).iter().filter_map(|&n| self.nodes[n].text.as_deref()).collect::<Vec<_>>().join(" ")
    }

    /// What a person would call it.
    fn called(&self, i: usize) -> String {
        if let Some(text) = &self.nodes[i].text {
            return format!("the text \"{}\"", short(text));
        }
        let kind = match (self.role(i), self.nodes[i].tag.as_str()) {
            ("button", _) => "button",
            ("link", _) => "link",
            ("textbox" | "searchbox" | "spinbutton", _) => "field",
            ("checkbox", _) => "checkbox",
            ("combobox", _) => "choice",
            ("dialog" | "alertdialog", _) => "dialog",
            (_, "img") => "picture",
            (_, "svg") => "drawing",
            (_, "table") => "table",
            _ => "",
        };
        let mut name = self.read_as(i);
        if name.is_empty() {
            name = short(&self.words(i));
        }
        match (kind, name.is_empty()) {
            ("", true) => format!("a <{}>", self.nodes[i].tag),
            ("", false) => format!("the part with \"{}\"", short(&name)),
            (kind, true) => format!("a {kind} without words"),
            (kind, false) => format!("the {kind} \"{}\"", short(&name)),
        }
    }

    /// The text in it that a screen reader reads.
    fn content(&self, i: usize) -> String {
        let mut out = vec![];
        for &c in &self.children[i] {
            let node = &self.nodes[c];
            if let Some(text) = &node.text {
                if !self.nodes[i].gone {
                    out.push(text.clone());
                }
            } else if !self.says(c, "aria-hidden", "true") && !node.gone {
                let label = prop(node, "aria-label").map(String::from);
                out.push(label.or_else(|| (node.tag == "img").then(|| prop(node, "alt").unwrap_or("").to_string())).unwrap_or_else(|| self.content(c)));
            }
        }
        out.join(" ")
    }

    fn with_id(&self, id: &str) -> Option<usize> {
        self.nodes.iter().position(|n| prop(n, "id") == Some(id))
    }
    /// What the ids of `attribute` point at.
    fn pointed_at(&self, i: usize, attribute: &str) -> String {
        let ids = prop(&self.nodes[i], attribute).unwrap_or("");
        ids.split_whitespace().filter_map(|id| self.with_id(id)).map(|n| self.content(n)).collect::<Vec<_>>().join(" ")
    }
    fn labels(&self, i: usize) -> String {
        let id = prop(&self.nodes[i], "id");
        let tied = (0..self.nodes.len()).filter(|&n| self.nodes[n].tag == "label" && id.is_some() && prop(&self.nodes[n], "for") == id);
        let around = self.up(i).filter(|&n| self.nodes[n].tag == "label");
        tied.chain(around).map(|n| self.content(n)).collect::<Vec<_>>().join(" ")
    }

    /// Its name as a screen reader says it.
    fn read_as(&self, i: usize) -> String {
        let node = &self.nodes[i];
        let field = matches!(node.tag.as_str(), "input" | "select" | "textarea");
        let by_value = node.tag == "input" && matches!(prop(node, "type"), Some("button" | "submit" | "reset"));
        let holds_others = matches!(self.role(i), "navigation" | "region" | "table" | "search" | "form" | "complementary" | "group" | "radiogroup" | "dialog");
        let ways: [&dyn Fn() -> String; 6] = [
            &|| self.pointed_at(i, "aria-labelledby"),
            &|| prop(node, "aria-label").unwrap_or("").to_string(),
            &|| if field || node.area.is_some() { self.labels(i) } else { String::new() },
            &|| match node.tag.as_str() {
                "img" => prop(node, "alt").unwrap_or("").to_string(),
                "table" => self.children[i].iter().filter(|&&c| self.nodes[c].tag == "caption").map(|&c| self.content(c)).collect(),
                _ if by_value => prop(node, "value").unwrap_or("").to_string(),
                _ if field || holds_others => String::new(),
                _ => self.content(i),
            },
            &|| prop(node, "title").unwrap_or("").to_string(),
            &|| if field { prop(node, "placeholder").unwrap_or("").to_string() } else { String::new() },
        ];
        ways.iter().map(|way| even(&way())).find(|s| !s.is_empty()).unwrap_or_default()
    }

    /// How high one line of what it holds is.
    fn line(&self, i: usize) -> f64 {
        std::iter::once(i)
            .chain(self.below(i))
            .filter_map(|n| {
                let node = &self.nodes[n];
                (node.text.is_some() && node.lines > 0).then(|| node.place[3] / node.lines as f64)
            })
            .next()
            .unwrap_or(16.0)
    }

    // ---- 2. Nothing reaches outside the window, and the page does not scroll sideways.

    /// What a person loses when it is not there: words, pictures, controls.
    fn content_of_its_own(&self, i: usize) -> bool {
        let node = &self.nodes[i];
        node.text.is_some() || node.area.is_some() || ITSELF.contains(&node.tag.as_str())
    }

    /// A control with no fill of its own, with words or a picture in it: its box is only where a finger lands, and
    /// what a person can lose is what is drawn in it, which is asked for itself.
    fn only_a_place_to_press(&self, i: usize) -> bool {
        let node = &self.nodes[i];
        node.area.is_some()
            && !ITSELF.contains(&node.tag.as_str())
            && !node.fill
            && self.below(i).iter().any(|&n| self.nodes[n].seen && (self.nodes[n].text.is_some() || ITSELF.contains(&self.nodes[n].tag.as_str())))
    }

    fn inside_the_window(&self, out: &mut Vec<Found>) {
        let (width, height) = self.window;
        let body = &self.nodes[0];
        let [_, _, reaches, _] = body.page.unwrap_or_default();
        let [locked_x, locked_y] = body.locked.unwrap_or_default();
        let mut add = |node, sure, message| out.push(Found { node, promise: 2, sure, message });
        let drawn = |i: usize| self.nodes[i].seen && !self.for_readers_only(i) && !self.nodes[i].clear;
        if reaches - width > HAIR && !locked_x {
            // The outermost thing that sticks out: what is around it does not.
            let past = |i: usize| drawn(i) && self.shown(i, Area::of(self.nodes[i].place)).area.r > width + HAIR;
            let culprit = (1..self.nodes.len()).find(|&i| past(i) && !past(self.nodes[i].parent.unwrap_or(0)));
            let what = culprit.map_or_else(|| "something".into(), |i| self.called(i));
            add(
                culprit,
                true,
                format!(
                    "The page scrolls sideways: it is {:.0} pixels wider than the window, and {what} sticks out. Let it wrap or shrink, or let only the part around it scroll.",
                    reaches - width
                ),
            );
            return;
        }
        // What stands still in the window, and reaches past it, cannot be scrolled to.
        // Inside something that is moved, `fixed` stands still in that thing, and goes with the page.
        let fixed_root = |i: usize| self.with_up(i).filter(|&n| self.nodes[n].pos == "fixed").last().filter(|&n| !self.up(n).any(|p| self.nodes[p].pos == "moved"));
        let placed = |i: usize| self.with_up(i).any(|n| matches!(self.nodes[n].pos.as_str(), "absolute" | "moved"));
        let dialog = self.nodes.iter().any(|n| n.seen && matches!(prop(n, "role"), Some("dialog" | "alertdialog")) || n.seen && n.tag == "dialog");
        let mut said: Vec<usize> = vec![];
        // A page that is held still is one fault, not one for each row that is out of reach.
        let mut held = false;
        for i in 1..self.nodes.len() {
            let place = self.only_a_place_to_press(i);
            if !drawn(i) || !self.content_of_its_own(i) || place && self.nodes[i].edged.is_empty() {
                continue;
            }
            let Shown { mut area, lost } = self.shown(i, Area::of(self.nodes[i].place));
            // A line of text has a box higher than its letters. Lines set close stand out of theirs, and nothing of them is lost.
            if self.nodes[i].text.is_some() {
                let slack = self.nodes[i].place[3] / self.nodes[i].lines.max(1) as f64 / 4.0;
                (area.t, area.b) = (area.t + slack, area.b - slack);
            }
            // Cut away by something around it: that is not the window's doing.
            if area.w() <= 0.0 || area.h() <= 0.0 || lost.0 > area.w() || lost.1 > area.h() {
                continue;
            }
            let fixed = fixed_root(i);
            // Of such a box a side is lost with its own line, or with a line that runs across to it.
            let lost_of = |side: char, across: [char; 2], by: f64| if !place || self.nodes[i].edged.contains([side, across[0], across[1]]) { by } else { 0.0 };
            let past =
                |over, under, left, right| (lost_of('t', ['l', 'r'], over), lost_of('b', ['l', 'r'], under), lost_of('l', ['t', 'b'], left), lost_of('r', ['t', 'b'], right));
            let (mut over, mut under, mut left, mut right) = (-area.t, 0.0, -area.l, area.r - width);
            // What someone may have meant: a panel that peeks in and would fit, and what the page itself cuts off, as a box does.
            let meant;
            if let Some(root) = fixed {
                let whole = Area::of(self.nodes[root].place);
                let (x, y) = self.scrolled;
                // Parked outside the window altogether, as a drawer that is shut is: it is not there for anyone.
                if whole.r - x <= HAIR || whole.l - x >= width - HAIR || whole.b - y <= HAIR || whole.t - y >= height - HAIR {
                    continue;
                }
                (over, under, left, right) = past(y - area.t, area.b - y - height, x - area.l, area.r - x - width);
                if said.contains(&root) {
                    continue;
                }
                meant = (over.max(under) > HAIR && whole.h() <= height + HAIR && left.max(right) <= HAIR)
                    || (whole.w() <= width + HAIR && (area.r - x <= HAIR || area.l - x >= width - HAIR));
            } else {
                // Wholly outside is parked there on purpose, such as a link that shows when it has the focus.
                // A line of it may be left in view.
                let line = if placed(i) { 8.0 } else { HAIR };
                // What stands in the row and is pushed out of a page that is held still was not parked.
                let pushed = locked_x && !placed(i) && area.l >= width - line;
                if area.b <= line || area.r <= line || area.l >= width - line && !pushed {
                    continue;
                }
                // With the page held still, what is below the window at rest is never reached.
                if locked_y && self.frame == "rest" && !dialog {
                    // Placed below it, it waits there, as a sheet that is shut does.
                    if placed(i) && area.t >= height - HAIR {
                        continue;
                    }
                    under = area.b - height;
                }
                (over, under, left, right) = past(over, under, left, right);
                meant = locked_x && left.max(right) > HAIR && over.max(under) <= HAIR || under > HAIR && area.t >= height - HAIR;
                let by_the_page = under > HAIR || locked_x && right > HAIR;
                if by_the_page && held {
                    continue;
                }
                held |= by_the_page;
            }
            let worst = [(left, "left"), (right, "right"), (over, "top"), (under, "bottom")].into_iter().max_by(|a, b| a.0.total_cmp(&b.0)).unwrap();
            if worst.0 <= HAIR || self.up(i).any(|n| said.contains(&n)) {
                continue;
            }
            said.push(fixed.unwrap_or(i));
            // What says that it is not for reading may bleed off the edge on purpose.
            let decoration = self.nodes[i].area.is_none() && (self.put_away(i) || self.says(i, "alt", ""));
            add(
                Some(i),
                !decoration && !meant,
                format!(
                    "{} reaches {:.0} pixels past the {} of the window, and it cannot be scrolled to. Make it fit, or let what holds it scroll.",
                    capital(&self.called(i)),
                    worst.0,
                    worst.1
                ),
            );
        }
    }

    // ---- 3. No text is cut, and no word stands as one letter on a line.

    fn no_text_cut(&self, out: &mut Vec<Found>) {
        let mut add = |node, message| out.push(Found { node: Some(node), promise: 3, sure: false, message });
        let texts: Vec<usize> = (0..self.nodes.len()).filter(|&i| self.nodes[i].text.is_some() && self.nodes[i].seen && !self.for_readers_only(i)).collect();
        for &i in &texts {
            let node = &self.nodes[i];
            if self.lined_up(i) || self.put_away(i) {
                continue;
            }
            if let Some(word) = &node.broke {
                add(i, format!("The word \"{word}\" is broken so that one letter stands on a line. Give it more width."));
            }
            let Shown { area, lost } = self.shown(i, Area::of(node.place));
            let line = node.place[3] / node.lines.max(1) as f64;
            let cut = lost.0 > HAIR || lost.1 > line / 4.0;
            if !cut {
                continue;
            }
            // Gone altogether, it was put away, as a slide that waits its turn is. Unless it is below other text of the same box,
            // which is too low for what it holds.
            if area.w() <= HAIR || area.h() <= HAIR {
                let cutter = self.up(i).find(|&p| self.nodes[p].over.as_ref().is_some_and(|o| o[1] == "c"));
                let Some(cutter) = cutter else { continue };
                let within = Area::of(self.nodes[cutter].place);
                let below = node.place[1] >= within.b - HAIR && node.place[0] >= within.l - HAIR && node.place[0] < within.r;
                let others = self
                    .below(cutter)
                    .into_iter()
                    .any(|o| o != i && self.nodes[o].text.is_some() && self.nodes[o].seen && self.shown(o, Area::of(self.nodes[o].place)).area.h() > HAIR);
                if below && others && !self.shut(cutter) {
                    add(i, format!("The text \"{}\" lies below the edge of a box that cuts it off. Let the box grow, or scroll.", short(node.text.as_deref().unwrap_or(""))));
                }
                continue;
            }
            let dots = self.with_up(self.holder(i)).take(3).any(|n| self.nodes[n].ellipsis);
            let text = short(node.text.as_deref().unwrap_or(""));
            add(
                i,
                if dots {
                    format!("The text \"{text}\" ends in dots, and the rest of it cannot be read here. Give it room, let it wrap, or show the whole of it somewhere.")
                } else {
                    format!("The text \"{text}\" is cut off: part of it cannot be seen. Give it room, or let it wrap.")
                },
            );
        }
    }

    // ---- 4. Two things that are not inside one another do not lie on one another.

    /// What can be seen as a thing of its own, with the places its ink is in. A box that only holds others is not one.
    fn things(&self) -> Vec<(usize, Vec<Area>)> {
        let mut out = vec![];
        for (i, node) in self.nodes.iter().enumerate() {
            // Of what is turned only the box around it is known, and that is larger than the thing: two labels set aslant have
            // boxes that lie on each other while their words do not.
            if !node.seen || node.clear || self.for_readers_only(i) || self.lined_up(i) || self.with_up(i).any(|n| self.nodes[n].turned) {
                continue;
            }
            let places: Vec<[f64; 4]> = if node.text.is_some() {
                if node.rects.is_empty() { vec![node.place] } else { node.rects.clone() }
            } else if let Some(inner) = node.inner {
                vec![inner]
            } else {
                let small = node.place[2] <= 48.0 && node.place[3] <= 48.0;
                let picture = matches!(node.tag.as_str(), "img" | "video" | "iframe")
                    || matches!(node.tag.as_str(), "svg" | "canvas") && small && !self.below(i).iter().any(|&n| self.nodes[n].text.is_some());
                // A bar that stays covers with its whole painted box, not only with its words.
                let bar = matches!(node.pos.as_str(), "fixed" | "sticky") && node.fill && node.place[3] <= self.window.1 / 3.0;
                if picture || bar || node.area.is_some() && node.fill { vec![node.place] } else { continue }
            };
            // What is inside a drawing is the drawing's own business, except its words.
            if node.text.is_none() && self.up(i).any(|n| self.nodes[n].tag == "svg") {
                continue;
            }
            let areas: Vec<Area> = places.into_iter().map(|p| self.seen_part(i, Area::of(p))).filter(|a| a.w() > 0.0 && a.h() > 0.0).collect();
            if !areas.is_empty() {
                out.push((i, areas));
            }
        }
        out
    }

    /// A part that is meant to lie over the page.
    fn floats(&self, i: usize) -> bool {
        let node = &self.nodes[i];
        let role = prop(node, "role").unwrap_or("");
        node.tag == "dialog"
            || matches!(role, "dialog" | "alertdialog" | "menu" | "listbox" | "tooltip" | "status" | "alert")
            || node.props.contains_key("popover")
            || matches!(node.pos.as_str(), "fixed" | "sticky")
            // A panel of its own, painted, that holds several things.
            || node.pos == "absolute" && node.fill && self.below(i).iter().filter(|&&n| self.nodes[n].text.is_some() || self.nodes[n].area.is_some()).count() >= 2
    }
    /// The part that scrolls it, if one does.
    fn carried(&self, i: usize) -> Option<usize> {
        self.up(i).find(|&n| self.nodes[n].over.as_ref().is_some_and(|o| o.iter().any(|h| h == "s")))
    }
    /// What has been scrolled passes under what stays, and can be scrolled out again. At rest both are asked.
    fn passing(&self, a: usize, b: usize) -> bool {
        self.frame == "scrolled" && self.carried(a) != self.carried(b)
    }
    fn layer(&self, i: usize) -> Option<usize> {
        self.with_up(i).find(|&n| self.element(n) && self.floats(n))
    }

    /// A bar that stays, at the top or the bottom, with something under it that no scrolling brings out.
    fn bar_over(&self, bar: usize, under: &Area) -> bool {
        let node = &self.nodes[bar];
        let transient = self.with_up(bar).any(|n| {
            self.nodes[n].tag == "dialog"
                || self.nodes[n].props.contains_key("popover")
                || matches!(prop(&self.nodes[n], "role"), Some("dialog" | "alertdialog" | "menu" | "listbox" | "tooltip" | "status" | "alert" | "region"))
        });
        if !matches!(node.pos.as_str(), "fixed" | "sticky") || transient || node.place[3] > self.window.1 / 3.0 {
            return false;
        }
        let [_, _, _, long] = self.nodes[0].page.unwrap_or_default();
        let top = node.place[1] - self.scrolled.1;
        let at_start = self.scrolled.1 <= HAIR;
        let at_end = self.scrolled.1 >= long - self.window.1 - HAIR;
        let above = top <= HAIR;
        let below = top + node.place[3] >= self.window.1 - HAIR;
        under.h() > 0.0 && (above && at_start || below && at_end)
    }

    /// A small painted mark that is placed on something: a count on a bell, a dot on a face.
    fn badge(&self, mark: usize, on: usize, on_area: &Area) -> bool {
        let Some(badge) = self.with_up(mark).take(3).find(|&n| self.element(n) && self.nodes[n].pos == "absolute" && self.nodes[n].fill) else { return false };
        let node = &self.nodes[badge];
        if node.area.is_some() || node.place[3] > 24.0 || self.with_up(on).any(|n| n == badge) {
            return false;
        }
        // Over a picture or a control, or sticking out past the corner of what it marks.
        if self.nodes[on].text.is_none() {
            return true;
        }
        let Some(marked) = node.parent else { return false };
        !Area::of(self.nodes[marked].place).holds(&Area::of(node.place)) && self.with_up(on).any(|n| n == marked) && on_area.w() > 0.0
    }

    fn nothing_on_another(&self, out: &mut Vec<Found>) {
        let things = self.things();
        let mut said: Vec<usize> = vec![];
        for (k, (b, on_b)) in things.iter().enumerate() {
            for (a, on_a) in &things[..k] {
                let (a, b) = (*a, *b);
                if said.contains(&b) || self.with_up(b).any(|n| n == a) || self.with_up(a).any(|n| n == b) {
                    continue;
                }
                let lie = on_a.iter().any(|x| {
                    on_b.iter().any(|y| {
                        let (w, h) = x.shared(y);
                        w > 2.0 && h > 2.0_f64.max(0.3 * x.h().min(y.h()))
                    })
                });
                if !lie || self.passing(a, b) {
                    continue;
                }
                let (la, lb) = (self.layer(a), self.layer(b));
                if la != lb {
                    // One of them is meant to lie over the page. A fault only where what is under a bar can never come out.
                    let held = |bar: Option<usize>, other: Option<usize>, under: &Area| bar.is_some_and(|bar| other.is_none() && self.bar_over(bar, under));
                    if !held(la, lb, &on_b[0]) && !held(lb, la, &on_a[0]) {
                        continue;
                    }
                }
                if self.badge(a, b, &on_b[0]) || self.badge(b, a, &on_a[0]) {
                    continue;
                }
                // Words or a button on a large picture, wholly inside it, as a caption is.
                let caption = |picture: usize, pa: &[Area], other: &[Area]| {
                    matches!(self.nodes[picture].tag.as_str(), "img" | "video" | "canvas") && other.iter().all(|o| pa[0].holds(o) && pa[0].w() * pa[0].h() > 3.0 * o.w() * o.h())
                };
                if caption(a, on_a, on_b) || caption(b, on_b, on_a) {
                    continue;
                }
                // Pictures of one size set partly over each other: a row of faces.
                let face = |i: usize| self.nodes[i].text.is_none() && self.nodes[i].area.is_none() && self.nodes[i].inner.is_none();
                if face(a) && face(b) && (on_a[0].w() - on_b[0].w()).abs() <= HAIR && (on_a[0].h() - on_b[0].h()).abs() <= HAIR {
                    continue;
                }
                // A field's own name, resting inside it until something is typed.
                let rests = |words: usize, field: usize, wa: &[Area]| {
                    self.nodes[field].inner.is_some()
                        && self
                            .with_up(words)
                            .any(|n| self.nodes[n].tag == "label" && prop(&self.nodes[n], "for").is_some() && prop(&self.nodes[n], "for") == prop(&self.nodes[field], "id"))
                        && wa.iter().all(|w| Area::of(self.nodes[field].place).holds(w))
                };
                if rests(a, b, on_a) || rests(b, a, on_b) {
                    continue;
                }
                said.push(b);
                out.push(Found { node: Some(b), promise: 4, sure: false, message: format!("{} lies on {}. Give each its own room.", capital(&self.called(b)), self.called(a)) });
            }
        }
    }

    // ---- 5. What holds content is not squeezed to nothing.

    fn nothing_squeezed(&self, out: &mut Vec<Found>) {
        let mut said: Vec<usize> = vec![];
        for i in 1..self.nodes.len() {
            let node = &self.nodes[i];
            let tag = node.tag.as_str();
            if !self.element(i) || node.contents || node.gone || BOXLESS.contains(&tag) || self.up(i).any(|n| self.nodes[n].tag == "svg" || said.contains(&n)) {
                continue;
            }
            let [_, _, w, h] = node.place;
            let mut add = |said: &mut Vec<usize>, sure: bool, what: String| {
                said.push(i);
                out.push(Found { node: Some(i), promise: 5, sure, message: format!("{what} It should keep room for at least one line of what it holds.") });
            };
            if ITSELF.contains(&tag) {
                // A drawing that only keeps shapes for other drawings shows nothing by itself.
                let empty = tag == "svg"
                    && !self
                        .below(i)
                        .iter()
                        .any(|&n| !matches!(self.nodes[n].tag.as_str(), "" | "title" | "desc" | "style") && !self.with_up(n).any(|p| STORES.contains(&self.nodes[p].tag.as_str())));
                // A field, and a button with something in it, needs a few pixels. A slider's line may be thin, and so may an empty
                // button: a mark for a slide, a line that is dragged. A line is drawn from half a pixel.
                let filled = self.below(i).iter().any(|&n| self.content_of_its_own(n) && !self.for_readers_only(n));
                let field = matches!(tag, "input" | "select" | "textarea") && prop(node, "type") != Some("range");
                let least = if field || tag == "button" && filled { 8.0 } else { 0.5 };
                let out_of_flow = matches!(node.pos.as_str(), "absolute" | "fixed") && w <= 1.5 && h <= 1.5;
                if (w < least || h < least) && !empty && !out_of_flow && !self.for_readers_only(i) && !self.shut_but_drawing(i) {
                    // Squeezed, a thing loses one side. With neither side it may have been put away, or not have arrived yet.
                    add(&mut said, w >= 0.5 || h >= 0.5, format!("{} is drawn {w:.0} by {h:.0} pixels.", capital(&self.called(i))));
                    continue;
                }
            }
            if self.for_readers_only(i) {
                continue;
            }
            // What it holds: words and controls that are drawn, and not placed by themselves somewhere else.
            let placed = |n: usize| self.with_up(n).take_while(|&p| p != i).any(|p| matches!(self.nodes[p].pos.as_str(), "absolute" | "fixed"));
            let holds: Vec<usize> = self
                .below(i)
                .into_iter()
                .filter(|&n| {
                    self.content_of_its_own(n)
                        && !self.nodes[self.holder(n)].gone
                        && !self.nodes[self.holder(n)].clear
                        && !self.for_readers_only(n)
                        && !placed(n)
                        && !self.shut(self.holder(n))
                })
                .collect();
            if holds.is_empty() {
                continue;
            }
            let line = self.line(i);
            let over = node.over.clone().unwrap_or_default();
            let past = |axis: usize| {
                let within = Area::of(node.place);
                holds.iter().any(|&n| {
                    let it = Area::of(self.nodes[n].place);
                    if axis == 0 { it.w() > 0.0 && (it.r > within.r + HAIR || it.l < within.l - HAIR) } else { it.h() > 0.0 && (it.b > within.b + HAIR || it.t < within.t - HAIR) }
                })
            };
            for (axis, size, least, word) in [(1, h, line * 0.7, "high"), (0, w, line.min(16.0), "wide")] {
                if !over[axis].is_empty() && size < least && past(axis) {
                    // A part of a line is meant by no one. A box with no size at all, or no more than its border, may be one that was
                    // shut and does not say so. Where the focus can go to it, it was not.
                    // Where a font is much higher than its letters, more than half of its line may be the whole of the letters.
                    let sure = size > 4.0 && size < line / 2.0 || prop(node, "tabindex") == Some("0");
                    add(&mut said, sure, format!("{} is {size:.0} pixels {word}, too small to show what it holds.", capital(&self.called(i))));
                    break;
                }
                if over[axis].is_empty() && size < HAIR && node.pos != "absolute" && node.pos != "fixed" {
                    add(&mut said, false, format!("{} takes no room, 0 pixels {word}, so what it holds lies over what comes after.", capital(&self.called(i))));
                    break;
                }
            }
        }
    }

    /// A picture or a control that was put away. `aria-hidden` alone says nothing about a drawing: an icon has it too.
    fn shut_but_drawing(&self, i: usize) -> bool {
        self.with_up(i).any(|n| self.nodes[n].clear || self.nodes[n].props.contains_key("inert") || self.says(n, "data-state", "closed"))
            || self.up(i).any(|n| self.says(n, "aria-hidden", "true"))
            || self.nodes[i].area.is_some() && self.says(i, "aria-hidden", "true")
    }

    // ---- 6. What is marked hidden is not drawn.

    fn hidden_is_gone(&self, out: &mut Vec<Found>) {
        let mut said: Vec<usize> = vec![];
        for i in 0..self.nodes.len() {
            let node = &self.nodes[i];
            if !self.element(i) || self.up(i).any(|n| said.contains(&n)) {
                continue;
            }
            let classes: Vec<(Vec<&str>, &str)> = prop(node, "class").unwrap_or("").split_whitespace().map(variants).collect();
            let attribute = node.props.get("hidden").is_some_and(|v| v != "until-found");
            let class = classes.iter().any(|(v, c)| v.is_empty() && *c == "hidden");
            if !attribute && !class {
                continue;
            }
            // Another class may take over at this width or in this state: `hidden sm:block`. Then `hidden` marks nothing here.
            let taken_over = !attribute
                && classes.iter().any(|(v, c)| {
                    !v.is_empty()
                        && (DISPLAYS.contains(c) || c.starts_with("[display:"))
                        && v.iter().map(|v| at_width(v, self.window.0)).try_fold(true, |all, one| Some(all && one?)).unwrap_or(true)
                });
            let drawn = std::iter::once(i).chain(self.below(i)).any(|n| self.nodes[n].seen);
            if drawn && !taken_over {
                said.push(i);
                let mark = if attribute { "the attribute `hidden`" } else { "the class `hidden`" };
                out.push(Found {
                    node: Some(i),
                    promise: 6,
                    sure: true,
                    message: format!(
                        "{} has {mark} and is drawn all the same: another style wins over it. Take that style away while it is hidden, or do not draw it at all.",
                        capital(&self.called(i))
                    ),
                });
            }
        }
    }

    // ---- 7. Two different things beside each other do not read the same to a screen reader.

    /// What holds it and may tell it apart: a row, a list's item, a group, a part with a name.
    fn homes(&self, i: usize) -> Vec<usize> {
        self.up(i)
            .filter(|&n| {
                let node = &self.nodes[n];
                matches!(
                    node.tag.as_str(),
                    "li" | "tr" | "td" | "th" | "article" | "fieldset" | "dialog" | "section" | "nav" | "aside" | "header" | "footer" | "form" | "table" | "ul" | "ol"
                ) || matches!(
                    prop(node, "role"),
                    Some(
                        "row"
                            | "cell"
                            | "gridcell"
                            | "listitem"
                            | "group"
                            | "radiogroup"
                            | "article"
                            | "dialog"
                            | "alertdialog"
                            | "tabpanel"
                            | "region"
                            | "navigation"
                            | "menu"
                            | "listbox"
                            | "toolbar"
                    )
                )
            })
            .collect()
    }

    fn told_apart(&self, out: &mut Vec<Found>) {
        const ROLES: [&str; 18] = [
            "link",
            "button",
            "textbox",
            "searchbox",
            "spinbutton",
            "checkbox",
            "radio",
            "switch",
            "combobox",
            "listbox",
            "slider",
            "tab",
            "menuitem",
            "img",
            "navigation",
            "region",
            "table",
            "summary",
        ];
        let things: Vec<(usize, &str, String)> = (0..self.nodes.len())
            .filter(|&i| {
                let node = &self.nodes[i];
                self.element(i) && ROLES.contains(&self.role(i)) && node.seen && !node.gone && !self.put_away(i) && !self.lined_up(i)
            })
            .map(|i| (i, self.role(i), self.read_as(i).to_lowercase()))
            .collect();
        let mut said: Vec<(&str, &str)> = vec![];
        for (k, (b, role, name)) in things.iter().enumerate() {
            for (a, other, its) in &things[..k] {
                let (a, b) = (*a, *b);
                if role != other || name != its || said.contains(&(role, name)) || self.up(b).any(|n| n == a) || self.up(a).any(|n| n == b) {
                    continue;
                }
                let (x, y) = (Area::of(self.nodes[a].place), Area::of(self.nodes[b].place));
                let (w, h) = x.shared(&y);
                if -w > BESIDE || -h > BESIDE {
                    continue;
                }
                // The same thing twice: two links to one place, the same picture.
                let same = |attribute: &str| prop(&self.nodes[a], attribute).is_some() && prop(&self.nodes[a], attribute) == prop(&self.nodes[b], attribute);
                if *role == "link" && same("href") || *role == "img" && same("src") {
                    continue;
                }
                if self.pointed_at(a, "aria-describedby") != self.pointed_at(b, "aria-describedby") {
                    continue;
                }
                // Each in a row or a group of its own that says something else: where one is tells which it is.
                let (of_a, of_b) = (self.homes(a), self.homes(b));
                let own = |mine: &[usize], theirs: &[usize]| {
                    mine.iter()
                        .filter(|n| !theirs.contains(n))
                        .map(|&n| format!("{} {}", prop(&self.nodes[n], "aria-label").unwrap_or(""), self.content(n)))
                        .map(|s| even(&s).to_lowercase())
                        .collect::<Vec<_>>()
                };
                if own(&of_a, &of_b) != own(&of_b, &of_a) {
                    continue;
                }
                said.push((role, name));
                out.push(Found {
                    node: Some(b),
                    promise: 7,
                    sure: false,
                    message: if name.is_empty() {
                        format!("Two things beside each other are both read as \"{role}\" and nothing more. Give each a name of its own.")
                    } else {
                        format!("Two things beside each other are both read as {role} \"{}\". Say in each name what it is for.", short(name))
                    },
                });
            }
        }
    }

    // ---- 8. A thing to press is at least 44 pixels on a phone, or has that much room.

    fn easy_to_press(&self, out: &mut Vec<Found>) {
        if self.camera != "phone" {
            return;
        }
        let inside_a_line = |i: usize| {
            // A link in the middle of a sentence is as large as its words. A dot or a line between links makes no sentence.
            self.nodes[i].tag == "a"
                && self.nodes[i]
                    .parent
                    .is_some_and(|p| self.children[p].iter().any(|&c| self.nodes[c].text.as_ref().is_some_and(|t| t.chars().filter(|c| c.is_alphanumeric()).count() > 1)))
        };
        let things: Vec<(usize, Area)> = (0..self.nodes.len())
            .filter(|&i| {
                let node = &self.nodes[i];
                node.area.is_some()
                    && node.seen
                    && !node.off
                    && !node.clear
                    && !node.disabled
                    && !self.says(i, "aria-disabled", "true")
                    && !self.put_away(i)
                    && !self.for_readers_only(i)
                    && !inside_a_line(i)
                    // Parked above the page or beside it, as a link that shows when it has the focus is.
                    && node.place[0] + node.place[2] > 0.0
                    && node.place[1] + node.place[3] > 0.0
                    // A control inside another is one place to press.
                    && !self.up(i).any(|n| self.nodes[n].area.is_some())
            })
            .filter_map(|i| {
                // What cuts off around the control cuts off its area too.
                let shown = self.shown(i, Area::of(self.nodes[i].area?)).area;
                Some((i, shown))
            })
            .collect();
        for &(i, area) in &things {
            let mut add = |message| out.push(Found { node: Some(i), promise: 8, sure: false, message });
            let (w, h) = (area.w(), area.h());
            if w < FINGER || h < FINGER {
                add(format!(
                    "On a phone {} takes a press on {w:.0} by {h:.0} pixels, and a finger needs 44 by 44. Make it larger, or give {} the theme's `touch-area`.",
                    self.called(i),
                    // Nothing can be drawn around a field, so the class does nothing there.
                    if self.nodes[i].inner.is_some() { "a label that stands against it" } else { "it" }
                ));
                continue;
            }
            // The room is there only if a neighbour does not take it. It matters where the control itself is the smaller part.
            let drawn = Area::of(self.nodes[i].place);
            if drawn.w() >= FINGER && drawn.h() >= FINGER {
                continue;
            }
            // What is placed lies over what is not, and of two that are placed the later one lies over.
            let above = |o: usize| !self.nodes[o].pos.is_empty() && (o > i || self.nodes[i].pos.is_empty());
            let crowd = things.iter().find(|(o, other)| {
                let beside = Area::of(self.nodes[*o].place);
                let (bw, bh) = drawn.shared(&beside);
                // In a row whose areas lie under it, a control takes what its box covers. Of two areas the later lies on top, and
                // neither takes a part of the other control itself.
                let row = self.nodes[i].under && self.nodes[*o].parent == self.nodes[i].parent;
                let (sw, sh) = if row {
                    let t = if *o > i { *other } else { beside };
                    let left = |t: &Area| if beside.l >= drawn.r { area.r - t.l.max(drawn.r) } else { t.r.min(drawn.l) - area.l };
                    let up = |t: &Area| if beside.t >= drawn.b { area.b - t.t.max(drawn.b) } else { t.b.min(drawn.t) - area.t };
                    let (w, h) = area.shared(&t);
                    if bh > 0.0 { (left(&t), h) } else { (w, up(&t)) }
                } else {
                    area.shared(other)
                };
                *o != i
                    && (row || above(*o))
                    && self.layer(*o) == self.layer(i)
                    && !self.passing(*o, i)
                    && sw > 0.0
                    && sh > 0.0
                    && (bh > 0.0 && bw <= 0.0 && w - sw < FINGER || bw > 0.0 && bh <= 0.0 && h - sh < FINGER)
            });
            // The line-up mark silences only this: lining things up makes no control larger.
            if let Some(&(o, _)) = crowd
                && !self.lined_up(i)
            {
                add(format!("On a phone {} stands so near {} that the other takes a part of its 44 pixels. Put more room between them.", self.called(i), self.called(o)));
            }
        }
    }
}

fn capital(words: &str) -> String {
    let mut chars = words.chars();
    chars.next().map_or_else(String::new, |c| c.to_uppercase().chain(chars).collect())
}

// ---- 1. The page comes to rest.

fn comes_to_rest(state: &State, out: &mut Vec<Found>) {
    let what = if state.changing.is_empty() { String::new() } else { format!(" What changes: {}.", state.changing.join(", ")) };
    let mut add = |sure, message: String| out.push(Found { node: None, promise: 1, sure, message: message + &what });
    // What still changed was watched for longer. Quiet at the end of that, it was only slow: an upload, a message that leaves.
    let goes_on = state.later.is_none_or(|steps| steps >= 2);
    if let Some(changes) = state.changes {
        let what = if changes == 0 { "things still move".to_string() } else { format!("it changed {changes} times") };
        add(goes_on, format!("The page does not come to rest: {what} in the 2 seconds after the step. Stop what runs by itself, or let it end."));
        return;
    }
    // The long look: a moment is a run of tenths with changes in them. One change and then quiet is rest.
    let last_second = state.long.len().saturating_sub(10);
    if state.long[last_second..].iter().all(|&c| c == 0) {
        return;
    }
    let moments = state.long.iter().enumerate().filter(|&(i, &c)| c > 0 && (i == 0 || state.long[i - 1] == 0)).count();
    let to_the_end = state.long.iter().rev().take_while(|&&c| c > 0).count();
    if moments < 2 && to_the_end < 5 {
        return;
    }
    let total: u32 = state.long.iter().sum();
    add(
        goes_on && (moments >= 3 || to_the_end >= 5 || state.later.is_some()),
        format!(
            "The page does not come to rest: left alone for 3 seconds it changed {total} times, at {moments} moments, and it still did in the last second. Stop what runs by itself, or let it end."
        ),
    );
}

/// Every promise of one frame, asked of one look at a page.
pub fn frame(state: &State, line_up: &str, sample: bool) -> Vec<Found> {
    let mut out = vec![];
    comes_to_rest(state, &mut out);
    let Some(page) = Page::new(state, line_up, sample) else { return out };
    let from = out.len();
    page.inside_the_window(&mut out);
    page.no_text_cut(&mut out);
    page.nothing_on_another(&mut out);
    page.nothing_squeezed(&mut out);
    page.hidden_is_gone(&mut out);
    page.told_apart(&mut out);
    page.easy_to_press(&mut out);
    // On a page that was still moving, where things stood is not where they stay.
    if state.changes.is_some() {
        out[from..].iter_mut().for_each(|f| f.sure = false);
    }
    out
}
