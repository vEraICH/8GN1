//! The tree of a screen. It knows nothing about where it came from: a reader of code builds it today, and a
//! reader of a drawn page could build the same one. It knows nothing about any component library either.
use serde::Serialize;

pub type Id = usize;

/// A place in a source file: which file, and how far into it.
#[derive(Clone, Copy, PartialEq, Eq, Hash, Debug, Serialize, PartialOrd, Ord)]
pub struct At {
    pub file: usize,
    pub offset: u32,
}

/// A plain value that something is compared with.
#[derive(Clone, PartialEq, Debug, Serialize)]
pub enum Lit {
    Nothing,
    Bool(bool),
    Num(f64),
    Str(String),
}

#[derive(Clone, PartialEq, Debug, Serialize)]
pub enum Is {
    True,
    False,
    Equals(Lit),
    Not(Lit),
    /// A number between these two; `true` where the end itself is left out.
    Between((f64, bool), (f64, bool)),
    /// Possible, but nothing says it happens: a value the code does not list, or an answer that differs from item to item.
    Unsaid,
    /// One of these sets of conditions holds, as in `a || b`.
    Any(Vec<Vec<Cond>>),
}

/// Something that holds in one branch of a choice: "value 12 is true".
#[derive(Clone, PartialEq, Debug, Serialize)]
pub struct Cond {
    /// The number of the unknown value it is about.
    pub about: u32,
    pub is: Is,
    /// It is about one item of a list: another item may answer differently.
    pub each: bool,
    /// It picks one item of a list by its place.
    pub once: bool,
}

impl Is {
    fn truth(&self) -> Option<bool> {
        match self {
            Is::True => Some(true),
            Is::False | Is::Equals(Lit::Nothing) => Some(false),
            Is::Equals(Lit::Bool(b)) => Some(*b),
            Is::Equals(Lit::Num(n)) => Some(*n != 0.0),
            Is::Equals(Lit::Str(s)) => Some(!s.is_empty()),
            Is::Between((low, low_out), (high, high_out)) => (*low > 0.0 || *high < 0.0 || (*low == 0.0 && *low_out) || (*high == 0.0 && *high_out)).then_some(true),
            Is::Not(_) | Is::Unsaid | Is::Any(_) => None,
        }
    }
    fn range(&self) -> Option<((f64, bool), (f64, bool))> {
        match self {
            Is::Equals(Lit::Num(n)) => Some(((*n, false), (*n, false))),
            Is::Between(low, high) => Some((*low, *high)),
            _ => None,
        }
    }
    /// Both cannot hold for the same value.
    fn clashes(&self, other: &Is) -> bool {
        if let (Some(a), Some(b)) = (self.truth(), other.truth())
            && a != b
        {
            return true;
        }
        if let (Some((low_a, high_a)), Some((low_b, high_b))) = (self.range(), other.range()) {
            let past = |low: (f64, bool), high: (f64, bool)| low.0 > high.0 || (low.0 == high.0 && (low.1 || high.1));
            return past(low_a, high_b) || past(low_b, high_a);
        }
        match (self, other) {
            (Is::Equals(a), Is::Equals(b)) => a != b,
            (Is::Equals(a), Is::Not(b)) | (Is::Not(b), Is::Equals(a)) => a == b,
            _ => false,
        }
    }
}

/// Whether two sets of conditions can never hold at the same time.
pub fn clash(a: &[Cond], b: &[Cond]) -> bool {
    let one = |x: &Cond, others: &[Cond]| match &x.is {
        Is::Any(ways) => ways.iter().all(|way| clash(way, others)),
        is => others.iter().any(|y| x.about == y.about && is.clashes(&y.is)),
    };
    a.iter().any(|x| one(x, b)) || b.iter().any(|y| matches!(y.is, Is::Any(_)) && one(y, a))
}

/// How many conditions one `Any` may carry before the reader stops telling them apart.
const MOST_CONDITIONS: usize = 1_000;

impl Cond {
    /// One of several sets of conditions holds.
    pub fn any(mut ways: Vec<Vec<Cond>>) -> Vec<Cond> {
        if ways.len() == 1 {
            return ways.remove(0);
        }
        if ways.iter().any(|w| w.is_empty()) {
            return vec![];
        }
        let each = ways.iter().flatten().any(|c| c.each);
        // A choice made on a choice made on a choice doubles at each step, and a file of sums with many of them took all
        // the memory there is (issue #436). Past this size it is only said that it is not known when.
        if ways.iter().flatten().map(Cond::size).sum::<usize>() > MOST_CONDITIONS {
            return vec![Cond { about: 0, is: Is::Unsaid, each, once: false }];
        }
        vec![Cond { about: 0, is: Is::Any(ways), each, once: false }]
    }
    /// How many conditions this is, with those inside it.
    fn size(&self) -> usize {
        match &self.is {
            Is::Any(ways) => 1 + ways.iter().flatten().map(Cond::size).sum::<usize>(),
            _ => 1,
        }
    }
    /// Somewhere in it, all that is known is that something was asked.
    fn unsaid(&self) -> bool {
        match &self.is {
            Is::Any(ways) => ways.iter().flatten().any(Cond::unsaid),
            is => *is == Is::Unsaid,
        }
    }
    fn subjects(&self, out: &mut Vec<u32>) {
        match &self.is {
            Is::Any(ways) => ways.iter().flatten().for_each(|c| c.subjects(out)),
            _ => out.push(self.about),
        }
    }
}

/// The value of an option, as far as it can be told.
#[derive(Clone, PartialEq, Debug, Serialize)]
pub enum Prop {
    /// Only known when the app runs. The number is its identity: the same number is the same value.
    Unknown(u32),
    /// `undefined` or `null`: as good as not given.
    Nothing,
    Bool(bool),
    Num(f64),
    Str(String),
    /// A text put together from parts, some of them not known.
    Text(Vec<Prop>),
    /// Not known, but known to be made from these, as `format(hours)` is made from `hours`.
    Made(u32, Vec<Prop>),
    /// One of these; which one depends on something not known. Each with what holds when it is that one.
    OneOf(Vec<(Vec<Cond>, Prop)>),
    List(Vec<Prop>),
    /// Elements. They are in the tree, inside a `Slot`.
    Elements,
    Function,
    Other,
}

#[derive(Debug, Serialize)]
pub enum Kind {
    Root,
    Element {
        /// As written: `div`, or the name a component has in its own library.
        tag: String,
        /// Whether `tag` is a component of the library in the table.
        ours: bool,
        props: Vec<(String, Prop)>,
        /// Options were passed on in a way that hides which: any option could be set.
        open: bool,
    },
    /// Elements handed over through an option, such as `action={<Button/>}`.
    Slot(String),
    Text(Prop),
    /// Exactly one of its `Branch`es is on screen.
    OneOf,
    /// With what holds when this branch is the one.
    Branch(Vec<Cond>),
    /// What is inside is drawn once for each item of a list whose length is not known.
    Repeat,
    /// Something is drawn here, or may be, and the reader cannot tell what. With the value, when it is one.
    Hole(&'static str, Option<Prop>),
}

#[derive(Debug, Serialize)]
pub struct Node {
    pub kind: Kind,
    pub parent: Id,
    pub children: Vec<Id>,
    pub at: At,
    /// Where it stands and how large it is. Only a drawn page knows.
    pub drawn: Option<Drawn>,
}

/// How something looks on a drawn page, in pixels from the page's top left corner.
#[derive(Clone, Debug, Serialize)]
pub struct Drawn {
    /// The same element has the same key in every look at one page through one camera.
    pub key: u32,
    /// How it is known across cameras: its role, its words and its number; for a table's cell its table, column and row.
    pub name: Option<String>,
    /// How many could be taken for it, in each way its name counts. A match by name is sure only where these are the same.
    pub of: Vec<u32>,
    pub x: f64,
    pub y: f64,
    pub w: f64,
    pub h: f64,
    /// A person can see it.
    pub seen: bool,
    /// What is in it can be scrolled sideways.
    pub scrolls: bool,
    /// For text: on how many lines it stands.
    pub lines: usize,
    /// What it is in, to find it by.
    pub path: String,
}

#[derive(Debug, Serialize)]
pub struct Tree {
    pub name: String,
    /// The whole page, from where the app is started. Otherwise it may be a part of one, such as a sample.
    pub page: bool,
    pub nodes: Vec<Node>,
}

impl Tree {
    pub fn new(name: String, at: At) -> Self {
        Tree { name, page: false, nodes: vec![Node { kind: Kind::Root, parent: 0, children: vec![], at, drawn: None }] }
    }

    pub fn add(&mut self, parent: Id, kind: Kind, at: At) -> Id {
        let id = self.nodes.len();
        self.nodes.push(Node { kind, parent, children: vec![], at, drawn: None });
        self.nodes[parent].children.push(id);
        id
    }

    /// Every node this one sits inside, nearest first.
    pub fn above(&self, id: Id) -> impl Iterator<Item = Id> + '_ {
        let mut at = id;
        std::iter::from_fn(move || {
            if at == 0 {
                return None;
            }
            at = self.nodes[at].parent;
            Some(at)
        })
    }

    pub fn tag(&self, id: Id) -> Option<&str> {
        match &self.nodes[id].kind {
            Kind::Element { tag, .. } => Some(tag),
            _ => None,
        }
    }

    pub fn prop(&self, id: Id, name: &str) -> Option<&Prop> {
        match &self.nodes[id].kind {
            Kind::Element { props, .. } => props.iter().rev().find(|(n, _)| n == name).map(|(_, v)| v),
            _ => None,
        }
    }

    pub fn is_open(&self, id: Id) -> bool {
        matches!(&self.nodes[id].kind, Kind::Element { open: true, .. })
    }

    /// What must hold for this node to be on screen, up to a node above it, starting from what must hold for the node
    /// itself. A condition about one item of a list says nothing about the other items, so once the list itself is left
    /// all that remains of it is that something was asked.
    pub fn conditions(&self, id: Id, more: &[Cond], upto: Id) -> Vec<Cond> {
        let mut out = more.to_vec();
        for n in std::iter::once(id).chain(self.above(id)).take_while(|&n| n != upto) {
            match &self.nodes[n].kind {
                Kind::Branch(conds) => out.extend(conds.iter().cloned()),
                Kind::Slot(_) if self.passed_on(n) => out.push(Cond { about: 0, is: Is::Unsaid, each: false, once: false }),
                Kind::Repeat => out.iter_mut().filter(|c| c.each).for_each(|c| *c = Cond { about: 0, is: Is::Unsaid, each: false, once: false }),
                _ => {}
            }
        }
        out
    }

    /// A component whose code was not read. The reader leaves a hole in it.
    pub fn is_unread(&self, id: Id) -> bool {
        matches!(self.nodes[id].kind, Kind::Element { ours: false, .. }) && self.nodes[id].children.iter().any(|&c| matches!(self.nodes[c].kind, Kind::Hole(_, None)))
    }

    /// Handed through an option to something whose code was not read: whether it is drawn, nothing says.
    pub fn passed_on(&self, id: Id) -> bool {
        matches!(self.nodes[id].kind, Kind::Slot(_)) && matches!(self.nodes[self.nodes[id].parent].kind, Kind::Element { ours: false, .. })
    }

    /// Whether two nodes can be on screen together, each with something more that must hold for it.
    /// `None`: never. `Some(false)`: they depend on different things, and nothing says those go together.
    pub fn together(&self, a: Id, more_a: &[Cond], b: Id, more_b: &[Cond]) -> Option<bool> {
        self.both(a, more_a, b, more_b, false)
    }

    /// The same, where a component that was not read is taken to show what is in it: a picture in one link and the name in
    /// the next are beside each other.
    pub fn beside(&self, a: Id, more_a: &[Cond], b: Id, more_b: &[Cond]) -> Option<bool> {
        self.both(a, more_a, b, more_b, true)
    }

    fn both(&self, a: Id, more_a: &[Cond], b: Id, more_b: &[Cond], trusting: bool) -> Option<bool> {
        let over_a: Vec<Id> = std::iter::once(a).chain(self.above(a)).collect();
        let common = std::iter::once(b).chain(self.above(b)).find(|n| over_a.contains(n)).unwrap_or(0);
        if matches!(self.nodes[common].kind, Kind::OneOf) {
            return None;
        }
        // Each inside another component that was not read, such as a route or "signed in" and "signed out": nothing says that
        // both show what is in them.
        let unread = |id: Id| std::iter::once(id).chain(self.above(id)).take_while(|&n| n != common).any(|n| self.is_unread(n));
        let both_unread = !trusting && unread(a) && unread(b);
        let (a, b) = (self.conditions(a, more_a, common), self.conditions(b, more_b, common));
        if clash(&a, &b) {
            return None;
        }
        let subjects = |conds: &[Cond]| {
            let mut out = vec![];
            conds.iter().for_each(|c| c.subjects(&mut out));
            out
        };
        let said = !a.iter().chain(&b).any(Cond::unsaid);
        let other = subjects(&b);
        Some(said && !both_unread && (a.is_empty() || b.is_empty() || subjects(&a).iter().any(|x| other.contains(x))))
    }
}
