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
    /// One of these; which one depends on something not known.
    OneOf(Vec<Prop>),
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
    Text(String),
    /// Exactly one of its `Branch`es is on screen.
    OneOf,
    Branch,
    /// What is inside is drawn once for each item of a list whose length is not known.
    Repeat,
    /// Something is drawn here, or may be, and the reader cannot tell what.
    Hole(&'static str),
}

#[derive(Debug, Serialize)]
pub struct Node {
    pub kind: Kind,
    pub parent: Id,
    pub children: Vec<Id>,
    pub at: At,
}

#[derive(Debug, Serialize)]
pub struct Tree {
    pub name: String,
    pub nodes: Vec<Node>,
}

impl Tree {
    pub fn new(name: String, at: At) -> Self {
        Tree { name, nodes: vec![Node { kind: Kind::Root, parent: 0, children: vec![], at }] }
    }

    pub fn add(&mut self, parent: Id, kind: Kind, at: At) -> Id {
        let id = self.nodes.len();
        self.nodes.push(Node { kind, parent, children: vec![], at });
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

    /// False when the two are on different branches of the same choice, so never on screen together.
    pub fn together(&self, a: Id, b: Id) -> bool {
        let over_a: Vec<Id> = self.above(a).collect();
        match self.above(b).find(|n| over_a.contains(n)) {
            Some(common) => !matches!(self.nodes[common].kind, Kind::OneOf),
            None => true,
        }
    }
}
