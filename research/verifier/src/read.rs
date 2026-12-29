//! Builds the tree from code. Two steps, as in React:
//!
//! 1. `eval` works out what an expression is worth without running the app. What cannot be told is `Unknown`,
//!    with a number, so that two uses of the same unknown value are known to be equal.
//! 2. `mount` turns elements into tree nodes. An element of a component written in the project is opened up:
//!    its function is evaluated with the options it was given, and what it returns takes its place.
use crate::table::Table;
use crate::tree::{At, Cond, Id, Is, Kind, Lit, Prop, Tree, clash};
use oxc_allocator::Allocator;
use oxc_ast::{StaticPropertyName, ast::*};
use oxc_ast_visit::{Visit, walk};
use oxc_parser::Parser;
use oxc_span::{GetSpan, SourceType};
use std::cell::{Cell, RefCell};
use std::collections::{HashMap, HashSet};
use std::path::{Component, Path, PathBuf};
use std::rc::Rc;

/// How deep functions may call each other, and how large one tree may grow, before the reader gives up on a part.
const MAX_DEPTH: usize = 40;
const MAX_NODES: usize = 2_000_000;
/// The name the reader gives a whole library taken under one name, as in `import * as UI`. No export has it.
const WHOLE: &str = "*";
/// How many times one function may be inside itself. A function that calls itself on each branch, as one that
/// walks a tree of children does, would otherwise be followed down every branch to the full depth: two branches and
/// forty levels is more calls than there is memory for.
const MAX_INSIDE_ITSELF: usize = 3;
/// Functions that call each other multiply their limits. After this many calls for one screen, a function that is
/// inside itself is not followed any more.
const MAX_CALLS: usize = 2_000;
/// The same for a component that draws itself in several places, counted in the nodes of the tree so far.
const MAX_ITSELF_NODES: usize = 20_000;

/// How many times a loop is followed before the reader settles for "many".
const MAX_ROUNDS: usize = 1000;

/// React's own parts that draw nothing themselves, and the name they all get here.
const PASSES: [&str; 5] = ["Fragment", "StrictMode", "Suspense", "Profiler", "Activity"];
const PASS: &str = "(draws nothing)";

#[derive(Clone)]
enum Value<'a> {
    Unknown(u32),
    Nothing,
    Bool(bool),
    Num(f64),
    Str(Rc<str>),
    /// A text with parts, some of them unknown.
    Text(Rc<Vec<Value<'a>>>),
    Array(Rc<Vec<Value<'a>>>),
    Object(Rc<Object<'a>>),
    Func(Func<'a>, Rc<Scope<'a>>),
    /// Something the library in the table exports, by its exported name.
    Library(Rc<str>),
    Element(Rc<Element<'a>>),
    /// Yes or no, not known which, but known what each answer would mean.
    Test(Rc<Test>),
    /// One of these, each with what holds when it is that one.
    OneOf(Rc<Vec<(Vec<Cond>, Value<'a>)>>),
    /// A list of unknown length whose items all look like this one.
    Repeat(Rc<Value<'a>>),
}

/// A part of the code that runs only under some conditions, or many times.
#[derive(Clone)]
struct Level {
    yes: Vec<Cond>,
    no: Vec<Cond>,
    /// A loop that runs an unknown number of times.
    many: bool,
}

#[derive(Clone, Copy, PartialEq)]
enum Flow {
    On,
    Break,
    Continue,
}

struct Test {
    yes: Vec<Cond>,
    no: Vec<Cond>,
}

#[derive(Clone, Default)]
struct Object<'a> {
    fields: Vec<(Rc<str>, Value<'a>)>,
    /// Something unknown was spread into it: a field not listed may still be there.
    open: Option<u32>,
}

#[derive(Clone, Copy)]
enum Func<'a> {
    Arrow(&'a ArrowFunctionExpression<'a>),
    Function(&'a Function<'a>),
}

enum Tag<'a> {
    Fragment,
    Html(Rc<str>),
    Library(Rc<str>),
    Local(Value<'a>),
    /// From another package, or not found.
    Foreign(Rc<str>),
}

struct Element<'a> {
    tag: Tag<'a>,
    props: Object<'a>,
    at: At,
}

struct Scope<'a> {
    file: usize,
    /// How many choices and loops the reader was inside when this scope began.
    level: usize,
    vars: RefCell<HashMap<&'a str, Value<'a>>>,
    parent: Option<Rc<Scope<'a>>>,
}

impl<'a> Scope<'a> {
    fn set(&self, name: &'a str, value: Value<'a>) {
        self.vars.borrow_mut().insert(name, value);
    }
    fn get(&self, name: &str) -> Option<Value<'a>> {
        let own = self.vars.borrow().get(name).cloned();
        own.or_else(|| self.parent.as_ref()?.get(name))
    }
    /// The scope a variable lives in.
    fn holder(self: &Rc<Self>, name: &str) -> Option<Rc<Self>> {
        if self.vars.borrow().contains_key(name) { Some(self.clone()) } else { self.parent.as_ref()?.holder(name) }
    }
    /// The variable is given a new value somewhere we do not follow.
    fn forget(&self, name: &'a str, fresh: Value<'a>) {
        if self.vars.borrow().contains_key(name) || self.parent.is_none() {
            self.set(name, fresh);
        } else if let Some(parent) = &self.parent {
            parent.forget(name, fresh);
        }
    }
}

pub struct File<'a> {
    pub path: PathBuf,
    pub text: &'a str,
    program: &'a Program<'a>,
    pub errors: usize,
}

impl File<'_> {
    /// Where each comment starts and ends, with its slashes and stars.
    pub fn comments(&self) -> impl Iterator<Item = (u32, u32)> {
        self.program.comments.iter().map(|c| (c.span.start, c.span.end))
    }
}

pub fn parse<'a>(allocator: &'a Allocator, path: PathBuf, text: &str) -> File<'a> {
    let text: &'a str = allocator.alloc_str(text);
    let kind = SourceType::from_path(&path).unwrap_or_else(|_| SourceType::tsx());
    let parsed = Parser::new(allocator, text, kind).parse();
    let errors = parsed.diagnostics.len();
    File { path, text, program: allocator.alloc(parsed.program), errors }
}

/// `a/b/../c` as `a/c`, without asking the disk.
pub fn tidy(path: &Path) -> PathBuf {
    let mut out = PathBuf::new();
    for part in path.components() {
        match part {
            Component::ParentDir => {
                out.pop();
            }
            Component::CurDir => {}
            other => out.push(other),
        }
    }
    out
}

pub struct Reader<'a> {
    files: &'a [File<'a>],
    table: &'a Table,
    /// Path without its extension → file.
    index: HashMap<PathBuf, usize>,
    modules: RefCell<HashMap<usize, Rc<Scope<'a>>>>,
    /// Exported name → local name, or a name in another file.
    exports: RefCell<HashMap<usize, Rc<HashMap<&'a str, Export<'a>>>>>,
    next: Cell<u32>,
    /// The number of a value worked out from an unknown one: the same question gives the same number.
    derived: RefCell<HashMap<(u32, String), u32>>,
    /// What an unknown value was made from.
    made: RefCell<HashMap<u32, Vec<Value<'a>>>>,
    /// Unknown values that belong to one item of a list, and those that are its place in the list.
    each: RefCell<HashSet<u32>>,
    places: RefCell<HashSet<u32>>,
    /// Unknown values that are a count, so never below zero.
    counts: RefCell<HashSet<u32>>,
    /// Inside how many lists of unknown length the reader is now.
    in_items: Cell<usize>,
    /// The choices and loops the reader is inside now.
    levels: RefCell<Vec<Level>>,
    flow: Cell<Flow>,
    depth: Cell<usize>,
    /// The functions being run now, by where they start, the same one as many times as it is inside itself.
    running: RefCell<Vec<At>>,
    /// The same for the components being drawn, and how many calls this screen has taken.
    drawing: RefCell<Vec<At>>,
    calls: Cell<usize>,
    /// Functions called or opened up by another one: they are not screens of their own.
    used: RefCell<HashSet<At>>,
    /// With this off, a component of the project is a closed box, as it is for a tool that looks only at what is written.
    pub open_local: bool,
}

#[derive(Clone)]
enum Export<'a> {
    Local(&'a str),
    From(&'a str, &'a str),
    Default(&'a ExportDefaultDeclarationKind<'a>),
}

impl<'a> Reader<'a> {
    pub fn new(files: &'a [File<'a>], table: &'a Table) -> Self {
        let index = files.iter().enumerate().map(|(i, f)| (f.path.with_extension(""), i)).collect();
        Reader {
            files,
            table,
            index,
            modules: RefCell::default(),
            exports: RefCell::default(),
            next: Cell::new(0),
            derived: RefCell::default(),
            made: RefCell::default(),
            each: RefCell::default(),
            places: RefCell::default(),
            counts: RefCell::default(),
            in_items: Cell::new(0),
            levels: RefCell::default(),
            flow: Cell::new(Flow::On),
            depth: Cell::new(0),
            running: RefCell::new(vec![]),
            drawing: RefCell::new(vec![]),
            calls: Cell::new(0),
            used: RefCell::default(),
            open_local: true,
        }
    }

    // ---- Unknown values

    fn number(&self) -> u32 {
        self.next.set(self.next.get() + 1);
        self.next.get()
    }
    fn unknown(&self) -> Value<'a> {
        let n = self.number();
        if self.in_items.get() > 0 {
            self.each.borrow_mut().insert(n);
        }
        Value::Unknown(n)
    }
    fn derive(&self, from: u32, what: &str) -> Value<'a> {
        let key = (from, what.to_string());
        if let Some(n) = self.derived.borrow().get(&key) {
            return Value::Unknown(*n);
        }
        let n = self.number();
        self.derived.borrow_mut().insert(key, n);
        if self.each.borrow().contains(&from) {
            self.each.borrow_mut().insert(n);
        }
        if matches!(what, "length" | "size") {
            self.counts.borrow_mut().insert(n);
        }
        Value::Unknown(n)
    }
    /// One item of a list that is not known, and its place. The same list gives the same item each time it is gone through.
    fn item(&self, list: u32) -> (Value<'a>, Value<'a>) {
        let of = |what| {
            let Value::Unknown(n) = self.derive(list, what) else { unreachable!() };
            self.each.borrow_mut().insert(n);
            n
        };
        let place = of("[place]");
        self.places.borrow_mut().insert(place);
        (Value::Unknown(of("[item]")), Value::Unknown(place))
    }
    /// The result of something done with these values, in a function that was not read.
    fn made(&self, value: Value<'a>, from: Vec<Value<'a>>) -> Value<'a> {
        if let Value::Unknown(n) = value
            && !from.is_empty()
        {
            if from.iter().any(|v| matches!(v, Value::Unknown(m) if self.each.borrow().contains(m))) {
                self.each.borrow_mut().insert(n);
            }
            self.made.borrow_mut().entry(n).or_insert(from);
        }
        value
    }

    // ---- Code that runs under a condition, or many times

    fn inside(&self, scope: &Rc<Scope<'a>>) -> Rc<Scope<'a>> {
        Rc::new(Scope { file: scope.file, level: self.levels.borrow().len(), vars: RefCell::default(), parent: Some(scope.clone()) })
    }

    fn under<T>(&self, level: Level, run: impl FnOnce() -> T) -> T {
        self.levels.borrow_mut().push(level);
        let out = run();
        self.levels.borrow_mut().pop();
        out
    }

    /// Something in a loop that runs an unknown number of times.
    fn many<T>(&self, run: impl FnOnce() -> T) -> T {
        self.in_items.set(self.in_items.get() + 1);
        let out = self.under(Level { yes: vec![], no: vec![], many: true }, run);
        self.in_items.set(self.in_items.get() - 1);
        out
    }

    /// What must hold for the code that runs now to run at all, counted from where a scope began; what holds when it
    /// does not; and whether it runs many times.
    fn since(&self, scope: &Scope<'a>) -> Level {
        let levels = self.levels.borrow();
        let levels = &levels[scope.level.min(levels.len())..];
        let asked: Vec<&Level> = levels.iter().filter(|l| !l.many).collect();
        Level {
            yes: asked.iter().flat_map(|l| l.yes.iter().cloned()).collect(),
            no: if asked.is_empty() { vec![] } else { Cond::any(asked.iter().map(|l| l.no.clone()).collect()) },
            many: levels.iter().any(|l| l.many),
        }
    }

    fn assign(&self, name: &'a str, new: Value<'a>, scope: &Rc<Scope<'a>>) {
        let Some(holder) = scope.holder(name) else { return };
        let old = holder.get(name).unwrap_or(Value::Nothing);
        let level = self.since(&holder);
        // A variable of the file, changed from inside a function: how often that function has run is not known.
        let elsewhere = holder.parent.is_none() && self.depth.get() > 0;
        let value = match level {
            _ if elsewhere => self.unknown(),
            Level { many: true, .. } => self.unknown(),
            Level { yes, .. } if yes.is_empty() && self.levels.borrow().len() <= holder.level => new,
            Level { yes, no, .. } => one_of(vec![(yes, new), (no, old)]),
        };
        holder.set(name, value);
    }

    /// `list.push(…)`.
    fn push(&self, name: &'a str, first: bool, new: Vec<Value<'a>>, scope: &Rc<Scope<'a>>) {
        let Some(holder) = scope.holder(name) else { return };
        let Some(Value::Array(items)) = holder.get(name) else { return };
        if holder.parent.is_none() && self.depth.get() > 0 {
            return holder.set(name, self.unknown());
        }
        let level = self.since(&holder);
        let asked = self.levels.borrow()[holder.level.min(self.levels.borrow().len())..].iter().any(|l| !l.many);
        let new = new.into_iter().map(|v| {
            let v = if asked { one_of(vec![(level.yes.clone(), v), (level.no.clone(), Value::Nothing)]) } else { v };
            if level.many { Value::Repeat(Rc::new(v)) } else { v }
        });
        let old = items.iter().cloned();
        let all: Vec<Value<'a>> = if first { new.chain(old).collect() } else { old.chain(new).collect() };
        holder.set(name, Value::Array(Rc::new(all)));
    }

    // ---- Conditions

    fn cond(&self, about: u32, is: Is) -> Cond {
        let once = matches!(is, Is::Equals(_)) && self.places.borrow().contains(&about);
        Cond { each: self.each.borrow().contains(&about), about, is, once }
    }

    /// What holds when a value counts as true, or as false. `None` when it never does.
    fn when(&self, value: &Value<'a>, want: bool) -> Option<Vec<Cond>> {
        match value {
            Value::Unknown(n) if self.counts.borrow().contains(n) => {
                let is = if want { Is::Between((0.0, true), (f64::INFINITY, false)) } else { Is::Equals(Lit::Num(0.0)) };
                Some(vec![self.cond(*n, is)])
            }
            Value::Unknown(n) => Some(vec![self.cond(*n, if want { Is::True } else { Is::False })]),
            Value::Test(t) => Some(if want { t.yes.clone() } else { t.no.clone() }),
            Value::OneOf(_) => {
                let ways: Vec<Vec<Cond>> = self.narrow(value, want).into_iter().map(|(conds, _)| conds).collect();
                (!ways.is_empty()).then(|| Cond::any(ways))
            }
            _ => (truth(value) != Some(!want)).then(Vec::new),
        }
    }

    /// The ways a value can count as true, or as false, each with what holds then.
    fn narrow(&self, value: &Value<'a>, want: bool) -> Vec<(Vec<Cond>, Value<'a>)> {
        match value {
            Value::OneOf(options) => options
                .iter()
                .filter_map(|(conds, v)| {
                    let more = self.when(v, want)?;
                    (!clash(conds, &more)).then(|| (both(conds, &more), v.clone()))
                })
                .collect(),
            _ => self.when(value, want).map(|conds| (conds, value.clone())).into_iter().collect(),
        }
    }

    fn test(&self, yes: Vec<Cond>, no: Vec<Cond>) -> Value<'a> {
        Value::Test(Rc::new(Test { yes, no }))
    }

    /// `left op right`, where that can be told or at least remembered.
    fn compare(&self, op: &str, left: &Value<'a>, right: &Value<'a>) -> Value<'a> {
        if let Value::OneOf(options) = left {
            return one_of(options.iter().map(|(c, v)| (c.clone(), self.compare(op, v, right))).collect());
        }
        if let Value::OneOf(options) = right {
            return one_of(options.iter().map(|(c, v)| (c.clone(), self.compare(op, left, v))).collect());
        }
        let equal = matches!(op, "===" | "==");
        let turned = match op {
            "<" => ">",
            ">" => "<",
            "<=" => ">=",
            ">=" => "<=",
            other => other,
        };
        match (left, right, literal(left), literal(right)) {
            (_, _, Some(a), Some(b)) => match (op, &a, &b) {
                ("===" | "==" | "!==" | "!=", ..) => Value::Bool((a == b) == equal),
                ("<", Lit::Num(a), Lit::Num(b)) => Value::Bool(a < b),
                (">", Lit::Num(a), Lit::Num(b)) => Value::Bool(a > b),
                ("<=", Lit::Num(a), Lit::Num(b)) => Value::Bool(a <= b),
                (">=", Lit::Num(a), Lit::Num(b)) => Value::Bool(a >= b),
                _ => self.unknown(),
            },
            (_, Value::Unknown(_), Some(_), _) => self.compare(turned, right, left),
            (Value::Unknown(n), _, _, Some(with)) => {
                let count = self.counts.borrow().contains(n);
                let (low, high) = (if count { (0.0, false) } else { (f64::NEG_INFINITY, false) }, (f64::INFINITY, false));
                let (yes, no) = match (op, &with) {
                    ("===" | "==" | "!==" | "!=", _) => {
                        let zero = count && with == Lit::Num(0.0);
                        let not = if zero { Is::Between((0.0, true), high) } else { Is::Not(with.clone()) };
                        let is = Is::Equals(with);
                        if equal { (is, not) } else { (not, is) }
                    }
                    (">", Lit::Num(x)) => (Is::Between((*x, true), high), Is::Between(low, (*x, false))),
                    (">=", Lit::Num(x)) => (Is::Between((*x, false), high), Is::Between(low, (*x, true))),
                    ("<", Lit::Num(x)) => (Is::Between(low, (*x, true)), Is::Between((*x, false), high)),
                    ("<=", Lit::Num(x)) => (Is::Between(low, (*x, false)), Is::Between((*x, true), high)),
                    _ => return self.unknown(),
                };
                self.test(vec![self.cond(*n, yes)], vec![self.cond(*n, no)])
            }
            // Two unknown values: the question itself gets a number.
            (Value::Unknown(a), Value::Unknown(b), ..) => {
                let (a, b, op) = if a <= b { (a, b, op) } else { (b, a, turned) };
                let (question, yes) = match op {
                    "===" | "==" => ("is", true),
                    "!==" | "!=" => ("is", false),
                    ">" => ("above", true),
                    "<=" => ("above", false),
                    "<" => ("below", true),
                    ">=" => ("below", false),
                    _ => return self.unknown(),
                };
                let Value::Unknown(n) = self.derive(*a, &format!("{question} {b}")) else { return self.unknown() };
                if self.each.borrow().contains(b) {
                    self.each.borrow_mut().insert(n);
                }
                let (t, f) = (vec![self.cond(n, Is::True)], vec![self.cond(n, Is::False)]);
                if yes { self.test(t, f) } else { self.test(f, t) }
            }
            _ => self.unknown(),
        }
    }

    // ---- Files

    fn exports(&self, file: usize) -> Rc<HashMap<&'a str, Export<'a>>> {
        if let Some(found) = self.exports.borrow().get(&file) {
            return found.clone();
        }
        let mut out = HashMap::new();
        for statement in &self.files[file].program.body {
            match statement {
                Statement::ExportDeclaration(e) => match &e.declaration {
                    Declaration::FunctionDeclaration(f) => {
                        if let Some(id) = &f.id {
                            out.insert(id.name.as_str(), Export::Local(id.name.as_str()));
                        }
                    }
                    Declaration::VariableDeclaration(v) => {
                        for d in &v.declarations {
                            if let BindingPattern::BindingIdentifier(id) = &d.id {
                                out.insert(id.name.as_str(), Export::Local(id.name.as_str()));
                            }
                        }
                    }
                    _ => {}
                },
                Statement::ExportNamedDeclaration(e) => {
                    for s in &e.specifiers {
                        out.insert(export_name(&s.exported), Export::Local(export_name(&s.local)));
                    }
                }
                Statement::ExportFromDeclaration(e) => {
                    for s in &e.specifiers {
                        out.insert(export_name(&s.exported), Export::From(js(&e.source), export_name(&s.local)));
                    }
                }
                Statement::ExportDefaultDeclaration(e) => {
                    out.insert("default", Export::Default(&e.declaration));
                }
                _ => {}
            }
        }
        let out = Rc::new(out);
        self.exports.borrow_mut().insert(file, out.clone());
        out
    }

    /// What `import { name } from "source"` gives, in a file.
    fn import(&self, from: usize, source: &str, name: &str) -> Value<'a> {
        if self.table.packages.iter().any(|p| source == p || source.strip_prefix(p.as_str()).is_some_and(|r| r.starts_with('/'))) {
            return Value::Library(name.into());
        }
        if source == "react" && PASSES.contains(&name) {
            return Value::Library(PASS.into());
        }
        if source.starts_with('.') {
            let folder = self.files[from].path.parent().unwrap_or(Path::new(""));
            let path = tidy(&folder.join(source));
            let near = [path.clone(), path.with_extension(""), path.join("index")];
            if let Some(&file) = near.iter().find_map(|p| self.index.get(p)) {
                return match self.exports(file).get(name) {
                    Some(Export::Local(local)) => self.module(file).get(local).unwrap_or_else(|| self.unknown()),
                    Some(Export::From(source, name)) => self.import(file, source, name),
                    Some(Export::Default(kind)) => match kind {
                        ExportDefaultDeclarationKind::FunctionDeclaration(f) => Value::Func(Func::Function(f), self.module(file)),
                        other => other.as_expression().map_or_else(|| self.unknown(), |e| self.eval(e, &self.module(file))),
                    },
                    None => self.unknown(),
                };
            }
            let text = path.to_string_lossy().replace('\\', "/");
            if self.table.source_folders.iter().any(|f| text.contains(f.as_str())) {
                return Value::Library(name.into());
            }
        }
        self.unknown()
    }

    /// The top level of a file, with every import followed.
    fn module(&self, file: usize) -> Rc<Scope<'a>> {
        if let Some(found) = self.modules.borrow().get(&file) {
            return found.clone();
        }
        let scope = Rc::new(Scope { file, level: 0, vars: RefCell::default(), parent: None });
        self.modules.borrow_mut().insert(file, scope.clone());
        let body = &self.files[file].program.body;
        self.hoist(body, &scope);
        for statement in body {
            let Statement::ImportDeclaration(import) = statement else { continue };
            for s in import.specifiers.iter().flatten() {
                let (local, value) = match s {
                    ImportDeclarationSpecifier::ImportSpecifier(s) => (s.local.name.as_str(), self.import(file, js(&import.source), export_name(&s.imported))),
                    ImportDeclarationSpecifier::ImportDefaultSpecifier(s) => (s.local.name.as_str(), self.import(file, js(&import.source), "default")),
                    // `import * as UI`: the whole library under one name, so `UI.Button` is its Button.
                    ImportDeclarationSpecifier::ImportNamespaceSpecifier(s) => (
                        s.local.name.as_str(),
                        match self.import(file, js(&import.source), WHOLE) {
                            whole @ Value::Library(_) => whole,
                            _ => self.unknown(),
                        },
                    ),
                };
                scope.set(local, value);
            }
        }
        // A file runs once, by itself, wherever the reader was when it first needed something from it.
        let (depth, items, levels, flow) = (self.depth.replace(0), self.in_items.replace(0), self.levels.take(), self.flow.replace(Flow::On));
        for statement in body {
            match statement {
                Statement::VariableDeclaration(v) => self.declare(v, &scope),
                Statement::ExportDeclaration(e) => {
                    if let Declaration::VariableDeclaration(v) = &e.declaration {
                        self.declare(v, &scope);
                    }
                }
                Statement::ForStatement(_) | Statement::ForOfStatement(_) | Statement::ForInStatement(_) | Statement::WhileStatement(_) | Statement::IfStatement(_) => {
                    self.run(std::slice::from_ref(statement), &scope);
                }
                Statement::ExpressionStatement(e) => self.effect(&e.expression, &scope),
                _ => {}
            }
        }
        self.depth.set(depth);
        self.in_items.set(items);
        self.levels.replace(levels);
        self.flow.set(flow);
        scope
    }

    // ---- Statements

    /// Functions can be used above the line they are written on.
    fn hoist(&self, body: &'a [Statement<'a>], scope: &Rc<Scope<'a>>) {
        for statement in body {
            let function = match statement {
                Statement::FunctionDeclaration(f) => f,
                Statement::ExportDeclaration(e) => match &e.declaration {
                    Declaration::FunctionDeclaration(f) => f,
                    _ => continue,
                },
                Statement::ExportDefaultDeclaration(e) => match &e.declaration {
                    ExportDefaultDeclarationKind::FunctionDeclaration(f) => f,
                    _ => continue,
                },
                _ => continue,
            };
            if let Some(id) = &function.id {
                scope.set(id.name.as_str(), Value::Func(Func::Function(function), scope.clone()));
            }
        }
    }

    /// `const [days] = useState(week)`: nobody takes the function that sets it, so it stays what it was at the start.
    fn never_set(&self, e: &'a Expression<'a>, scope: &Rc<Scope<'a>>) -> Option<Value<'a>> {
        let Expression::CallExpression(c) = e.get_inner_expression() else { return None };
        let name = match c.callee.get_inner_expression() {
            Expression::Identifier(id) => id.name.as_str(),
            Expression::StaticMemberExpression(m) => m.property.name.as_str(),
            _ => return None,
        };
        let first = c.arguments.first().and_then(|a| a.as_expression()).filter(|_| name == "useState")?;
        let start = match self.eval(first, scope) {
            f @ Value::Func(..) => self.call(&f, vec![]),
            value => value,
        };
        Some(Value::Array(Rc::new(vec![start])))
    }

    fn declare(&self, declaration: &'a VariableDeclaration<'a>, scope: &Rc<Scope<'a>>) {
        for d in &declaration.declarations {
            let value = match (&d.id, &d.init) {
                (BindingPattern::ArrayPattern(p), Some(e)) if p.rest.is_none() && matches!(&p.elements[..], [only] if only.as_binding_pattern().is_some()) => {
                    self.never_set(e, scope).unwrap_or_else(|| self.eval(e, scope))
                }
                (_, Some(e)) => self.eval(e, scope),
                (_, None) => self.unknown(),
            };
            self.bind(&d.id, value, scope);
        }
    }

    fn bind(&self, pattern: &'a BindingPattern<'a>, value: Value<'a>, scope: &Rc<Scope<'a>>) {
        match pattern {
            BindingPattern::BindingIdentifier(id) => scope.set(id.name.as_str(), value),
            BindingPattern::AssignmentPattern(p) => {
                let value = if matches!(value, Value::Nothing) { self.eval(&p.right, scope) } else { value };
                self.bind(&p.left, value, scope);
            }
            BindingPattern::ObjectPattern(p) => {
                let mut taken = vec![];
                for property in &p.properties {
                    let name = property.key.static_name().and_then(key);
                    let field = name.as_ref().map_or_else(|| self.unknown(), |n| self.member(&value, n));
                    taken.extend(name);
                    self.bind(&property.value, field, scope);
                }
                if let Some(rest) = &p.rest {
                    let left = match &value {
                        Value::Object(o) => {
                            Value::Object(Rc::new(Object { fields: o.fields.iter().filter(|(n, _)| !taken.iter().any(|t| **t == **n)).cloned().collect(), open: o.open }))
                        }
                        _ => self.unknown(),
                    };
                    self.bind(&rest.argument, left, scope);
                }
            }
            BindingPattern::ArrayPattern(p) => {
                for (i, element) in p.elements.iter().enumerate() {
                    if let Some(pattern) = element.as_binding_pattern() {
                        self.bind(pattern, self.member(&value, &i.to_string()), scope);
                    }
                }
                if let Some(rest) = &p.rest {
                    self.bind(&rest.argument, self.unknown(), scope);
                }
            }
        }
    }

    /// What a function's body returns. `None` when it runs to the end without returning.
    fn run(&self, body: &'a [Statement<'a>], scope: &Rc<Scope<'a>>) -> Option<Value<'a>> {
        self.hoist(body, scope);
        for (i, statement) in body.iter().enumerate() {
            if self.flow.get() != Flow::On {
                return None;
            }
            let rest = &body[i + 1..];
            let either = |yes: Vec<Cond>, a: Value<'a>, no: Vec<Cond>| Some(one_of(vec![(yes, a), (no, self.run(rest, scope).unwrap_or(Value::Nothing))]));
            match statement {
                Statement::ReturnStatement(r) => return Some(r.argument.as_ref().map_or(Value::Nothing, |e| self.eval(e, scope))),
                Statement::VariableDeclaration(v) => self.declare(v, scope),
                Statement::ExpressionStatement(e) => self.effect(&e.expression, scope),
                Statement::BreakStatement(_) => self.leave(Flow::Break),
                Statement::ContinueStatement(_) => self.leave(Flow::Continue),
                Statement::BlockStatement(b) => {
                    if let Some(v) = self.run(&b.body, &self.inside(scope)) {
                        return Some(v);
                    }
                }
                Statement::IfStatement(s) => {
                    let test = self.eval(&s.test, scope);
                    let known = truth(&test);
                    let when = |want| self.when(&test, want).unwrap_or_default();
                    let branch = |s: &'a Statement<'a>| self.run(std::slice::from_ref(s), &self.inside(scope));
                    match known {
                        Some(true) => {
                            if let Some(v) = branch(&s.consequent) {
                                return Some(v);
                            }
                        }
                        Some(false) => {
                            if let Some(v) = s.alternate.as_ref().and_then(branch) {
                                return Some(v);
                            }
                        }
                        None => match (
                            self.under(Level { yes: when(true), no: when(false), many: false }, || branch(&s.consequent)),
                            self.under(Level { yes: when(false), no: when(true), many: false }, || s.alternate.as_ref().and_then(branch)),
                        ) {
                            (Some(a), Some(b)) => return Some(one_of(vec![(when(true), a), (when(false), b)])),
                            (Some(a), None) => return either(when(true), a, when(false)),
                            (None, Some(b)) => return either(when(false), b, when(true)),
                            (None, None) => {}
                        },
                    }
                }
                Statement::SwitchStatement(s) => {
                    let on = self.eval(&s.discriminant, scope);
                    let mut found = vec![];
                    // Labels that share the code below them, as in `case "a": case "b": return …`.
                    let mut labels: Vec<Value<'a>> = vec![];
                    let mut rest_of: Vec<Cond> = vec![];
                    let mut default = false;
                    for c in &s.cases {
                        match &c.test {
                            Some(test) => labels.push(self.compare("===", &on, &self.eval(test, scope))),
                            None => default = true,
                        }
                        if c.consequent.is_empty() {
                            continue;
                        }
                        let here = std::mem::take(&mut labels);
                        let can: Vec<Vec<Cond>> = here.iter().filter_map(|l| self.when(l, true)).collect();
                        let not: Vec<Cond> = here.iter().filter_map(|l| self.when(l, false)).flatten().collect();
                        let (certain, never) = (here.iter().any(|l| truth(l) == Some(true)), can.is_empty() && c.test.is_some());
                        if never {
                            continue;
                        }
                        let run = || self.run(&c.consequent, &self.inside(scope));
                        let answer = if certain {
                            run()
                        } else if c.test.is_none() {
                            self.under(Level { yes: rest_of.clone(), no: vec![], many: false }, run)
                        } else {
                            self.under(Level { yes: Cond::any(can.clone()), no: not.clone(), many: false }, run)
                        };
                        // A `break` here leaves the switch, not the loop around it.
                        if self.flow.get() == Flow::Break {
                            self.flow.set(Flow::On);
                        }
                        rest_of.extend(not);
                        if certain {
                            if answer.is_some() {
                                return answer;
                            }
                            break;
                        }
                        let Some(answer) = answer else { continue };
                        match (&can[..], c.test.is_none()) {
                            (_, true) => found.push((None, answer)),
                            ([], _) => {}
                            ([one], _) => found.push((Some(one.clone()), answer)),
                            _ => found.push((Some(Cond::any(can.clone())), answer)),
                        }
                    }
                    if !found.is_empty() {
                        let mut found: Vec<_> = found.into_iter().map(|(conds, v)| (conds.unwrap_or_else(|| rest_of.clone()), v)).collect();
                        if !default {
                            found.push((rest_of, self.run(rest, scope).unwrap_or(Value::Nothing)));
                        }
                        return Some(one_of(found));
                    }
                }
                Statement::TryStatement(s) => {
                    if let Some(v) = self.run(&s.block.body, &self.inside(scope)) {
                        return Some(v);
                    }
                }
                Statement::ForStatement(s) => {
                    let scope = self.inside(scope);
                    match &s.init {
                        Some(ForStatementInit::VariableDeclaration(v)) => self.declare(v, &scope),
                        Some(other) => {
                            if let Some(e) = other.as_expression() {
                                self.effect(e, &scope);
                            }
                        }
                        None => {}
                    }
                    let test = |scope: &Rc<Scope<'a>>| s.test.as_ref().and_then(|t| truth(&self.eval(t, scope)));
                    if let Some(v) = self.rounds(&test, &s.body, s.update.as_ref(), &scope) {
                        return either(vec![], v, vec![]);
                    }
                }
                Statement::WhileStatement(s) => {
                    let test = |scope: &Rc<Scope<'a>>| truth(&self.eval(&s.test, scope));
                    if let Some(v) = self.rounds(&test, &s.body, None, scope) {
                        return either(vec![], v, vec![]);
                    }
                }
                Statement::ForOfStatement(s) => {
                    let round = |item: Value<'a>| {
                        let scope = self.inside(scope);
                        if let ForStatementLeft::VariableDeclaration(v) = &s.left
                            && let Some(d) = v.declarations.first()
                        {
                            self.bind(&d.id, item, &scope);
                        }
                        let out = self.run(std::slice::from_ref(&s.body), &scope);
                        let left = self.flow.replace(Flow::On) == Flow::Break;
                        (out, left)
                    };
                    let list = self.eval(&s.right, scope);
                    let items = match &list {
                        Value::Array(items) => items.to_vec(),
                        Value::Unknown(n) => vec![Value::Repeat(Rc::new(self.item(*n).0))],
                        Value::Repeat(_) => vec![list.clone()],
                        _ => vec![Value::Repeat(Rc::new(self.unknown()))],
                    };
                    for item in items.into_iter().take(MAX_ROUNDS) {
                        let (out, left) = match item {
                            Value::Repeat(item) => self.many(|| round((*item).clone())),
                            item => round(item),
                        };
                        if let Some(v) = out {
                            return either(vec![], v, vec![]);
                        }
                        if left {
                            break;
                        }
                    }
                }
                Statement::ForInStatement(s) => {
                    if let Some(v) = self.many(|| self.run(std::slice::from_ref(&s.body), &self.inside(scope))) {
                        return either(vec![], v, vec![]);
                    }
                    self.flow.set(Flow::On);
                }
                _ => {}
            }
        }
        None
    }

    /// `break` and `continue`, when it is certain that they are reached.
    fn leave(&self, how: Flow) {
        if self.levels.borrow().last().is_none_or(|l| l.many) {
            self.flow.set(how);
        }
    }

    /// Goes round a loop for as long as it is certain that it goes on. After that, once more for "many times".
    fn rounds(&self, test: &dyn Fn(&Rc<Scope<'a>>) -> Option<bool>, body: &'a Statement<'a>, step: Option<&'a Expression<'a>>, scope: &Rc<Scope<'a>>) -> Option<Value<'a>> {
        // Inside another part that may not run, or in a loop of unknown length, `i++` cannot be followed.
        for round in 0.. {
            match test(scope) {
                Some(false) => return None,
                Some(true) if round < MAX_ROUNDS => {}
                _ => break,
            }
            let out = self.run(std::slice::from_ref(body), &self.inside(scope));
            if out.is_some() || self.flow.replace(Flow::On) == Flow::Break {
                return out;
            }
            step.into_iter().for_each(|e| self.effect(e, scope));
        }
        self.many(|| {
            step.into_iter().for_each(|e| self.effect(e, scope));
            let out = self.run(std::slice::from_ref(body), &self.inside(scope));
            self.flow.set(Flow::On);
            out
        })
    }

    /// A line that changes something.
    fn effect(&self, e: &'a Expression<'a>, scope: &Rc<Scope<'a>>) {
        fn root<'a>(e: &'a Expression<'a>) -> Option<&'a str> {
            match e.get_inner_expression() {
                Expression::Identifier(id) => Some(id.name.as_str()),
                Expression::StaticMemberExpression(m) => root(&m.object),
                Expression::ComputedMemberExpression(m) => root(&m.object),
                _ => None,
            }
        }
        match e.get_inner_expression() {
            Expression::AssignmentExpression(a) => match &a.left {
                AssignmentTarget::AssignmentTargetIdentifier(id) => {
                    let (name, new) = (id.name.as_str(), self.eval(&a.right, scope));
                    let old = scope.get(name).unwrap_or(Value::Nothing);
                    let new = match a.operator.as_str() {
                        "=" => new,
                        op => self.arithmetic(op.trim_end_matches('='), old, new),
                    };
                    self.assign(name, new, scope);
                }
                // A part of something is changed: what the whole is now is not known.
                AssignmentTarget::StaticMemberExpression(m) => root(&m.object).into_iter().for_each(|n| scope.forget(n, self.unknown())),
                AssignmentTarget::ComputedMemberExpression(m) => root(&m.object).into_iter().for_each(|n| scope.forget(n, self.unknown())),
                _ => {}
            },
            Expression::UpdateExpression(u) => {
                if let SimpleAssignmentTarget::AssignmentTargetIdentifier(id) = &u.argument {
                    let old = scope.get(id.name.as_str()).unwrap_or(Value::Nothing);
                    let new = self.arithmetic(if u.operator.as_str() == "++" { "+" } else { "-" }, old, Value::Num(1.0));
                    self.assign(id.name.as_str(), new, scope);
                }
            }
            Expression::CallExpression(c) => {
                self.call_expression(c, scope);
                // A method that may change what it is called on.
                if let Expression::StaticMemberExpression(m) = &c.callee
                    && let Expression::Identifier(id) = &m.object
                    && !matches!(m.property.name.as_str(), "push" | "unshift" | "forEach" | "sort" | "reverse")
                    && matches!(scope.get(id.name.as_str()), Some(Value::Array(_) | Value::Object(_)))
                {
                    scope.forget(id.name.as_str(), self.unknown());
                }
            }
            _ => {}
        }
    }

    // ---- Expressions

    fn at(&self, scope: &Scope<'a>, offset: u32) -> At {
        At { file: scope.file, offset }
    }

    fn eval(&self, e: &'a Expression<'a>, scope: &Rc<Scope<'a>>) -> Value<'a> {
        match e.get_inner_expression() {
            Expression::BooleanLiteral(b) => Value::Bool(b.value),
            Expression::NullLiteral(_) => Value::Nothing,
            Expression::NumericLiteral(n) => Value::Num(n.value),
            Expression::StringLiteral(s) => Value::Str(js(s).into()),
            Expression::TemplateLiteral(t) => {
                let mut parts = vec![];
                for (i, quasi) in t.quasis.iter().enumerate() {
                    if !quasi.value.raw.as_str().is_empty() {
                        parts.push(Value::Str(quasi.value.raw.as_str().into()));
                    }
                    if let Some(e) = t.expressions.get(i) {
                        parts.push(self.eval(e, scope));
                    }
                }
                join(parts)
            }
            Expression::Identifier(id) if id.name.as_str() == "undefined" => Value::Nothing,
            Expression::Identifier(id) => scope.get(id.name.as_str()).unwrap_or_else(|| self.unknown()),
            Expression::ArrayExpression(a) => {
                let mut items = vec![];
                for element in &a.elements {
                    match element {
                        ArrayExpressionElement::SpreadElement(s) => match self.eval(&s.argument, scope) {
                            Value::Array(more) => items.extend(more.iter().cloned()),
                            // How long the list is now is not known, but what is written in it is there.
                            Value::Repeat(item) => items.push(Value::Repeat(item)),
                            Value::Unknown(n) => items.push(Value::Repeat(Rc::new(self.item(n).0))),
                            _ => return self.unknown(),
                        },
                        ArrayExpressionElement::Elision(_) => items.push(Value::Nothing),
                        other => items.push(self.eval(other.to_expression(), scope)),
                    }
                }
                Value::Array(Rc::new(items))
            }
            Expression::ObjectExpression(o) => {
                let mut out = Object::default();
                for property in &o.properties {
                    match property {
                        ObjectPropertyKind::ObjectProperty(p) => match p.key.static_name().and_then(key) {
                            Some(name) => out.fields.push((name.into(), self.eval(&p.value, scope))),
                            None => out.open = Some(self.number()),
                        },
                        ObjectPropertyKind::MethodProperty(p) => {
                            if let Some(name) = p.key.static_name().and_then(key) {
                                out.fields.push((name.into(), Value::Func(Func::Function(&p.value), scope.clone())));
                            }
                        }
                        ObjectPropertyKind::SpreadProperty(s) => self.spread(&mut out, self.eval(&s.argument, scope)),
                    }
                }
                Value::Object(Rc::new(out))
            }
            Expression::ArrowFunctionExpression(f) => Value::Func(Func::Arrow(f), scope.clone()),
            Expression::FunctionExpression(f) => Value::Func(Func::Function(f), scope.clone()),
            Expression::ConditionalExpression(c) => {
                let test = self.eval(&c.test, scope);
                match (self.when(&test, true), self.when(&test, false)) {
                    (Some(_), None) => self.eval(&c.consequent, scope),
                    (None, _) => self.eval(&c.alternate, scope),
                    (Some(yes), Some(no)) => one_of(vec![(yes, self.eval(&c.consequent, scope)), (no, self.eval(&c.alternate, scope))]),
                }
            }
            Expression::LogicalExpression(l) => {
                let left = self.eval(&l.left, scope);
                let right = || self.eval(&l.right, scope);
                match l.operator.as_str() {
                    "&&" => match (self.when(&left, true), self.when(&left, false)) {
                        (Some(_), None) => right(),
                        (None, _) => left,
                        (Some(yes), Some(no)) => one_of(vec![(yes, right()), (no, Value::Nothing)]),
                    },
                    "||" => match self.when(&left, false) {
                        None => left,
                        Some(no) => {
                            let mut options = self.narrow(&left, true);
                            options.push((no, right()));
                            one_of(options)
                        }
                    },
                    _ => {
                        let given = |v: &Value<'a>| match v {
                            Value::Nothing => (None, Some(vec![])),
                            Value::Unknown(n) => (Some(vec![self.cond(*n, Is::Not(Lit::Nothing))]), Some(vec![self.cond(*n, Is::Equals(Lit::Nothing))])),
                            _ => (Some(vec![]), None),
                        };
                        let options = match &left {
                            Value::OneOf(options) => options.iter().cloned().collect(),
                            one => vec![(vec![], one.clone())],
                        };
                        let mut out = vec![];
                        for (conds, v) in options {
                            let (there, missing) = given(&v);
                            out.extend(there.map(|c| (both(&conds, &c), v)));
                            out.extend(missing.map(|c| (both(&conds, &c), right())));
                        }
                        one_of(out)
                    }
                }
            }
            Expression::UnaryExpression(u) if u.operator.as_str() == "!" => {
                let value = self.eval(&u.argument, scope);
                match (self.when(&value, true), self.when(&value, false)) {
                    (Some(_), None) => Value::Bool(false),
                    (None, _) => Value::Bool(true),
                    (Some(yes), Some(no)) => self.test(no, yes),
                }
            }
            Expression::UnaryExpression(u) if u.operator.as_str() == "-" => match self.eval(&u.argument, scope) {
                Value::Num(n) => Value::Num(-n),
                _ => self.unknown(),
            },
            Expression::BinaryExpression(b) => {
                let (left, right) = (self.eval(&b.left, scope), self.eval(&b.right, scope));
                match b.operator.as_str() {
                    op @ ("===" | "==" | "!==" | "!=" | "<" | ">" | "<=" | ">=") => self.compare(op, &left, &right),
                    op => self.arithmetic(op, left, right),
                }
            }
            Expression::NewExpression(n) => match (&n.callee, n.arguments.first().and_then(|a| a.as_expression())) {
                (Expression::Identifier(id), Some(e)) if id.name.as_str() == "Array" => self.blanks(&self.eval(e, scope)),
                _ => self.unknown(),
            },
            Expression::StaticMemberExpression(m) => self.member(&self.eval(&m.object, scope), m.property.name.as_str()),
            Expression::ComputedMemberExpression(m) => {
                let object = self.eval(&m.object, scope);
                let which = self.eval(&m.expression, scope);
                match &which {
                    Value::OneOf(options) => one_of(options.iter().map(|(c, v)| (c.clone(), self.pick(&object, v))).collect()),
                    one => self.pick(&object, one),
                }
            }
            Expression::ChainExpression(c) => match &c.expression {
                ChainElement::CallExpression(call) => self.call_expression(call, scope),
                ChainElement::StaticMemberExpression(m) => self.member(&self.eval(&m.object, scope), m.property.name.as_str()),
                _ => self.unknown(),
            },
            Expression::CallExpression(c) => self.call_expression(c, scope),
            Expression::JSXElement(e) => self.element(e, scope),
            Expression::JSXFragment(f) => self.fragment(f, scope),
            _ => self.unknown(),
        }
    }

    fn arithmetic(&self, op: &str, left: Value<'a>, right: Value<'a>) -> Value<'a> {
        match (op, &left, &right) {
            ("+", Value::Num(a), Value::Num(b)) => Value::Num(a + b),
            ("-", Value::Num(a), Value::Num(b)) => Value::Num(a - b),
            ("*", Value::Num(a), Value::Num(b)) => Value::Num(a * b),
            ("/", Value::Num(a), Value::Num(b)) if *b != 0.0 => Value::Num(a / b),
            ("%", Value::Num(a), Value::Num(b)) if *b != 0.0 => Value::Num(a % b),
            ("+", Value::Str(_) | Value::Text(_), _) | ("+", _, Value::Str(_) | Value::Text(_)) => join(vec![left, right]),
            // The same figure in another unit, or a step of rounding it. With two unknown values it is a new figure.
            (_, Value::Unknown(_), Value::Num(_)) => self.made(self.unknown(), vec![left]),
            (_, Value::Num(_), Value::Unknown(_)) => self.made(self.unknown(), vec![right]),
            _ => self.unknown(),
        }
    }

    /// `Array(20)`: a list of that length with nothing in it.
    fn blanks(&self, length: &Value<'a>) -> Value<'a> {
        match length {
            Value::Num(n) if *n >= 0.0 && *n <= MAX_ROUNDS as f64 => Value::Array(Rc::new(vec![Value::Nothing; *n as usize])),
            _ => Value::Repeat(Rc::new(Value::Nothing)),
        }
    }

    /// Functions every program has, called on values that are known. `None` when the answer is not.
    fn built_in(&self, object: &str, name: &str, arguments: &[Value<'a>]) -> Option<Value<'a>> {
        let list = |v: Vec<Value<'a>>| Some(Value::Array(Rc::new(v)));
        match (object, name, arguments) {
            ("Array", "from", [from, rest @ ..]) => {
                let items = match from {
                    Value::Array(_) | Value::Repeat(_) => from.clone(),
                    Value::Object(o) if o.open.is_none() => self.blanks(&self.member(from, "length")),
                    Value::Unknown(n) => Value::Repeat(Rc::new(self.item(*n).0)),
                    _ => Value::Repeat(Rc::new(self.unknown())),
                };
                Some(if let Some(f @ Value::Func(..)) = rest.first() { self.map(&items, f) } else { items })
            }
            ("", "Array", [length]) => Some(self.blanks(length)),
            ("Object", "keys", [Value::Object(o)]) if o.open.is_none() => list(o.fields.iter().map(|(n, _)| Value::Str(n.clone())).collect()),
            ("Object", "values", [Value::Object(o)]) if o.open.is_none() => list(o.fields.iter().map(|(_, v)| v.clone()).collect()),
            ("Object", "entries", [Value::Object(o)]) if o.open.is_none() => {
                list(o.fields.iter().map(|(n, v)| Value::Array(Rc::new(vec![Value::Str(n.clone()), v.clone()]))).collect())
            }
            ("Math", _, [Value::Num(n)]) => Some(Value::Num(match name {
                "floor" => n.floor(),
                "ceil" => n.ceil(),
                "round" => (n + 0.5).floor(),
                "trunc" => n.trunc(),
                "abs" => n.abs(),
                _ => return None,
            })),
            ("Math", "max" | "min", all) if !all.is_empty() => {
                let all = all.iter().map(|v| if let Value::Num(n) = v { Some(*n) } else { None }).collect::<Option<Vec<f64>>>()?;
                Some(Value::Num(all.into_iter().reduce(if name == "max" { f64::max } else { f64::min })?))
            }
            ("", "String", [v @ (Value::Num(_) | Value::Str(_) | Value::Text(_))]) => Some(join(vec![v.clone()])),
            ("", "Number", [v @ Value::Num(_)]) => Some(v.clone()),
            ("", "Boolean", [v]) => Some(match (self.when(v, true), self.when(v, false)) {
                (Some(yes), Some(no)) => self.test(yes, no),
                (yes, _) => Value::Bool(yes.is_some()),
            }),
            _ => None,
        }
    }

    /// A method of a text or a number that is known.
    fn of_text(&self, text: &Value<'a>, name: &str, arguments: &[Value<'a>]) -> Option<Value<'a>> {
        let s = match text {
            Value::Str(s) => s.to_string(),
            Value::Num(n) if matches!(name, "toString" | "toFixed") => match (name, arguments) {
                ("toString", []) => n.to_string(),
                ("toFixed", [Value::Num(d)]) => format!("{n:.*}", *d as usize),
                ("toFixed", []) => format!("{n:.0}"),
                _ => return None,
            },
            _ => return None,
        };
        Some(Value::Str(match (name, arguments) {
            ("toString" | "toFixed", _) => s.into(),
            ("trim", _) => s.trim().into(),
            ("toUpperCase" | "toLocaleUpperCase", _) => s.to_uppercase().into(),
            ("toLowerCase" | "toLocaleLowerCase", _) => s.to_lowercase().into(),
            ("padStart", [Value::Num(n), Value::Str(with)]) if with.chars().count() == 1 => (with.repeat((*n as usize).min(100).saturating_sub(s.chars().count())) + &s).into(),
            ("split", [Value::Str(by)]) if !by.is_empty() => return Some(Value::Array(Rc::new(s.split(&**by).map(|p| Value::Str(p.into())).collect()))),
            _ => return None,
        }))
    }

    /// The items for which a test holds, tried in turn: `find`. With `or`, only whether there is one: `some`.
    fn search(&self, items: &[Value<'a>], f: &Value<'a>, find: bool) -> Value<'a> {
        let mut ways = vec![];
        let mut before: Vec<Cond> = vec![];
        for (i, item) in items.iter().enumerate() {
            let answer = self.call(f, vec![item.clone(), Value::Num(i as f64)]);
            let hit = if find { item.clone() } else { Value::Bool(true) };
            if let Some(yes) = self.when(&answer, true).filter(|yes| !clash(&before, yes)) {
                ways.push((both(&before, &yes), hit));
            }
            match self.when(&answer, false) {
                Some(no) => before = both(&before, &no),
                None => return one_of(ways),
            }
        }
        ways.push((before, if find { Value::Nothing } else { Value::Bool(false) }));
        one_of(ways)
    }

    /// `object[which]`.
    fn pick(&self, object: &Value<'a>, which: &Value<'a>) -> Value<'a> {
        let named = |fields: Vec<(Lit, Value<'a>)>| {
            // Which one is not known, but it is one of these.
            let about = if let Value::Unknown(n) = which { *n } else { self.number() };
            let mut other: Vec<Cond> = fields.iter().map(|(name, _)| self.cond(about, Is::Not(name.clone()))).collect();
            other.push(self.cond(about, Is::Unsaid));
            let mut options: Vec<_> = fields.into_iter().map(|(name, v)| (vec![self.cond(about, Is::Equals(name))], v)).collect();
            options.push((other, Value::Nothing));
            one_of(options)
        };
        match (which, object) {
            (Value::Str(s), _) => self.member(object, s),
            (Value::Num(n), _) => self.member(object, &n.to_string()),
            (_, Value::Object(o)) if o.open.is_none() && !o.fields.is_empty() => named(o.fields.iter().map(|(n, v)| (Lit::Str(n.to_string()), v.clone())).collect()),
            (_, Value::Array(items)) if !items.is_empty() => named(items.iter().enumerate().map(|(i, v)| (Lit::Num(i as f64), v.clone())).collect()),
            _ => self.unknown(),
        }
    }

    fn spread(&self, out: &mut Object<'a>, value: Value<'a>) {
        match value {
            Value::Object(o) => {
                out.fields.extend(o.fields.iter().cloned());
                out.open = o.open.or(out.open);
            }
            Value::Nothing | Value::Bool(_) => {}
            Value::Unknown(n) => out.open = Some(n),
            _ => out.open = Some(self.number()),
        }
    }

    fn member(&self, value: &Value<'a>, name: &str) -> Value<'a> {
        match value {
            Value::Library(whole) if &**whole == WHOLE => Value::Library(name.into()),
            Value::Object(o) => match (o.fields.iter().rev().find(|(n, _)| &**n == name), o.open) {
                (Some((_, v)), _) => v.clone(),
                (None, Some(open)) => self.derive(open, name),
                (None, None) => Value::Nothing,
            },
            // Every item of a list of unknown length may be missing.
            Value::Array(items) if items.iter().any(|i| matches!(i, Value::Repeat(_)) || (name == "length" && matches!(i, Value::OneOf(_)))) => self.unknown(),
            Value::Array(items) => match (name, name.parse::<usize>()) {
                ("length", _) => Value::Num(items.len() as f64),
                (_, Ok(i)) => items.get(i).cloned().unwrap_or(Value::Nothing),
                _ => self.unknown(),
            },
            Value::Unknown(n) => self.derive(*n, name),
            Value::OneOf(options) => one_of(options.iter().map(|(c, o)| (c.clone(), self.member(o, name))).collect()),
            _ => self.unknown(),
        }
    }

    fn call_expression(&self, c: &'a CallExpression<'a>, scope: &Rc<Scope<'a>>) -> Value<'a> {
        let arguments = || -> Vec<Value<'a>> { c.arguments.iter().map(|a| a.as_expression().map_or_else(|| self.unknown(), |e| self.eval(e, scope))).collect() };
        let method = match c.callee.get_inner_expression() {
            Expression::StaticMemberExpression(m) => Some((&m.object, m.property.name.as_str())),
            Expression::Identifier(id) => {
                let name = id.name.as_str();
                // These hand back the component they are given.
                if matches!(name, "forwardRef" | "memo") {
                    return arguments().into_iter().next().unwrap_or(Value::Nothing);
                }
                None
            }
            _ => None,
        };
        if let Some((object, name)) = method {
            if matches!(name, "forwardRef" | "memo") {
                return arguments().into_iter().next().unwrap_or(Value::Nothing);
            }
            if let Expression::Identifier(id) = object
                && matches!(id.name.as_str(), "Array" | "Object" | "Math")
                && scope.get(id.name.as_str()).is_none()
            {
                let from = arguments();
                return self.built_in(id.name.as_str(), name, &from).unwrap_or_else(|| self.made(self.unknown(), from));
            }
            let list = self.eval(object, scope);
            if name.starts_with("use") {
                return self.unknown();
            }
            if let Value::Str(_) | Value::Num(_) = &list
                && let Some(value) = self.of_text(&list, name, &arguments())
            {
                return value;
            }
            match (name, &list) {
                ("push" | "unshift", _) => {
                    if let Expression::Identifier(id) = object {
                        self.push(id.name.as_str(), name == "unshift", arguments(), scope);
                    }
                    return self.unknown();
                }
                ("map" | "flatMap" | "forEach", _) => {
                    let Some(f @ Value::Func(..)) = arguments().into_iter().next() else { return self.unknown() };
                    return match self.map(&list, &f) {
                        Value::Array(items) if name == "flatMap" => flat(&items),
                        out => out,
                    };
                }
                ("flat", Value::Array(items)) => return flat(items),
                ("fill", Value::Array(items)) => {
                    let with = arguments().into_iter().next().unwrap_or(Value::Nothing);
                    return Value::Array(Rc::new(vec![with; items.len()]));
                }
                ("keys", Value::Array(items)) => return Value::Array(Rc::new((0..items.len()).map(|i| Value::Num(i as f64)).collect())),
                ("concat", Value::Array(items)) => {
                    let mut all = items.to_vec();
                    for more in arguments() {
                        match more {
                            Value::Array(more) => all.extend(more.iter().cloned()),
                            Value::Unknown(n) => all.push(Value::Repeat(Rc::new(self.item(n).0))),
                            one => all.push(one),
                        }
                    }
                    return Value::Array(Rc::new(all));
                }
                ("find" | "some", Value::Array(items)) if !items.iter().any(|i| matches!(i, Value::Repeat(_))) => {
                    let Some(f @ Value::Func(..)) = arguments().into_iter().next() else { return self.unknown() };
                    return self.search(items, &f, name == "find");
                }
                ("slice", Value::Array(items)) => {
                    let whole = |v: Option<&Value<'a>>, or: usize| match v {
                        None => Some(or),
                        Some(Value::Num(n)) if *n >= 0.0 => Some((*n as usize).min(items.len())),
                        _ => None,
                    };
                    let a = arguments();
                    if let (Some(from), Some(to)) = (whole(a.first(), 0), whole(a.get(1), items.len())) {
                        return Value::Array(Rc::new(items[from.min(to)..to].to_vec()));
                    }
                    return self.unknown();
                }
                // The same items, in another order.
                ("sort" | "toSorted" | "reverse" | "toReversed", Value::Array(_) | Value::Repeat(_)) => return list,
                ("sort" | "toSorted" | "reverse" | "toReversed" | "filter" | "slice", Value::Unknown(n)) => return Value::Repeat(Rc::new(self.item(*n).0)),
                ("filter" | "slice", Value::Repeat(_)) => return list,
                ("filter", Value::Array(items)) => {
                    let Some(f @ Value::Func(..)) = arguments().into_iter().next() else { return self.unknown() };
                    let kept: Option<Vec<Value<'a>>> = items
                        .iter()
                        .enumerate()
                        .filter_map(|(i, v)| match truth(&self.call(&f, vec![v.clone(), Value::Num(i as f64)])) {
                            Some(true) => Some(Some(v.clone())),
                            Some(false) => None,
                            None => Some(None),
                        })
                        .collect();
                    return match kept {
                        Some(kept) => Value::Array(Rc::new(kept)),
                        None => Value::Repeat(Rc::new(one_of(items.iter().map(|v| (vec![], v.clone())).collect()))),
                    };
                }
                // `["a", "b"].includes(status)`: it equals one of them.
                ("includes", Value::Array(items)) => {
                    let Some(asked) = arguments().into_iter().next() else { return self.unknown() };
                    return items.iter().fold(Value::Bool(false), |found, item| {
                        let same = self.compare("===", &asked, item);
                        match (self.when(&found, false), &found) {
                            (None, _) => found,
                            (Some(_), Value::Bool(_)) => same,
                            (Some(no), _) => one_of([self.narrow(&found, true), vec![(no, same)]].concat()),
                        }
                    });
                }
                ("join", Value::Array(items)) => {
                    let between = arguments().into_iter().next().unwrap_or(Value::Str(",".into()));
                    return join(items.iter().enumerate().flat_map(|(i, v)| (i > 0).then(|| between.clone()).into_iter().chain([v.clone()])).collect());
                }
                ("join", Value::Repeat(item)) => return Value::Text(Rc::new(vec![(**item).clone(), self.unknown()])),
                (_, Value::Object(_)) => {
                    let f = self.member(&list, name);
                    return if matches!(f, Value::Func(..)) { self.call(&f, arguments()) } else { self.unknown() };
                }
                ("reduce" | "reduceRight", _) => return self.unknown(),
                // A method of something not known: the same question gives the same answer, and it is made from what went in.
                (_, Value::Unknown(n)) => {
                    let mut from = arguments();
                    let value = match from.iter().map(|v| self.key(v)).collect::<Option<Vec<String>>>() {
                        Some(keys) => self.derive(*n, &format!("{name}({})", keys.join(", "))),
                        None => self.unknown(),
                    };
                    from.push(list);
                    return self.made(value, from);
                }
                // Such as `(1250).toLocaleString()`.
                (_, Value::Num(_) | Value::Str(_) | Value::Text(_)) => return self.made(self.unknown(), vec![list]),
                _ => return self.unknown(),
            }
        }
        match self.eval(&c.callee, scope) {
            f @ Value::Func(..) => self.call(&f, arguments()),
            Value::Library(name) if self.table.joins_classes.iter().any(|n| **n == *name) => {
                let mut parts = vec![];
                arguments().iter().for_each(|v| self.classes(v, &mut parts));
                join(parts)
            }
            callee => {
                let hook = matches!(c.callee.get_inner_expression(), Expression::Identifier(id) if id.name.starts_with("use"));
                if hook {
                    return self.unknown();
                }
                let from = arguments();
                if let Expression::Identifier(id) = c.callee.get_inner_expression()
                    && scope.get(id.name.as_str()).is_none()
                    && let Some(value) = self.built_in("", id.name.as_str(), &from)
                {
                    return value;
                }
                let keys = from.iter().map(|v| self.key(v)).collect::<Option<Vec<String>>>();
                let value = match (&callee, keys) {
                    // Without a changing argument it may be a different answer each time, as `next()` is.
                    (Value::Unknown(n), Some(keys)) if from.iter().any(|v| literal(v).is_none()) => self.derive(*n, &format!("({})", keys.join(", "))),
                    _ => self.unknown(),
                };
                self.made(value, from)
            }
        }
    }

    /// What tells a value apart from another one. `None` when that cannot be said.
    fn key(&self, value: &Value<'a>) -> Option<String> {
        match value {
            Value::Unknown(n) => Some(format!("#{n}")),
            Value::Text(parts) => Some(format!("[{}]", parts.iter().map(|p| self.key(p)).collect::<Option<Vec<_>>>()?.join("+"))),
            _ => literal(value).map(|l| format!("{l:?}")),
        }
    }

    /// Class names handed to a function such as `cn`, one after another.
    fn classes(&self, value: &Value<'a>, out: &mut Vec<Value<'a>>) {
        match value {
            Value::Nothing | Value::Bool(_) | Value::Test(_) => {}
            Value::Array(items) => items.iter().for_each(|v| self.classes(v, out)),
            Value::Object(o) => {
                for (name, on) in &o.fields {
                    let word = Value::Str(name.clone());
                    match (self.when(on, true), self.when(on, false)) {
                        (None, _) => {}
                        (Some(_), None) => self.classes(&word, out),
                        (Some(yes), Some(no)) => self.classes(&one_of(vec![(yes, word), (no, Value::Nothing)]), out),
                    }
                }
            }
            other => out.extend([Value::Str(" ".into()), other.clone()]),
        }
    }

    fn map(&self, list: &Value<'a>, f: &Value<'a>) -> Value<'a> {
        let of_one = |item: Value<'a>, place: Value<'a>| Value::Repeat(Rc::new(self.many(|| self.call(f, vec![item, place]))));
        let place = || {
            let Value::Unknown(n) = self.unknown() else { unreachable!() };
            self.each.borrow_mut().insert(n);
            self.places.borrow_mut().insert(n);
            Value::Unknown(n)
        };
        match list {
            Value::Array(items) => Value::Array(Rc::new(
                items
                    .iter()
                    .enumerate()
                    .map(|(i, item)| match item {
                        Value::Repeat(item) => of_one((**item).clone(), place()),
                        item => self.call(f, vec![item.clone(), Value::Num(i as f64)]),
                    })
                    .collect(),
            )),
            Value::OneOf(options) => one_of(options.iter().map(|(c, o)| (c.clone(), self.map(o, f))).collect()),
            Value::Nothing => Value::Nothing,
            Value::Repeat(item) => of_one((**item).clone(), place()),
            Value::Unknown(n) => {
                let (item, place) = self.item(*n);
                of_one(item, place)
            }
            _ => of_one(self.unknown(), place()),
        }
    }

    fn call(&self, function: &Value<'a>, arguments: Vec<Value<'a>>) -> Value<'a> {
        let Value::Func(f, scope) = function else { return self.unknown() };
        if self.depth.get() > MAX_DEPTH {
            return self.unknown();
        }
        let (params, start, is_async) = match f {
            Func::Arrow(f) => (&f.params, f.span.start, f.r#async),
            Func::Function(f) => (&f.params, f.span.start, f.r#async || f.generator),
        };
        if is_async {
            return self.unknown();
        }
        let here = At { file: scope.file, offset: start };
        self.calls.set(self.calls.get() + 1);
        let inside_itself = self.running.borrow().iter().filter(|at| **at == here).count();
        // Over a value that is written out in the code, such as a menu of four levels, a walk ends by itself.
        let ends = || !arguments.is_empty() && arguments.iter().all(settled);
        if (inside_itself >= MAX_INSIDE_ITSELF && !ends()) || (inside_itself > 0 && self.calls.get() > MAX_CALLS) {
            self.forget_what_it_sets(f, scope);
            return self.unknown();
        }
        self.used.borrow_mut().insert(At { file: scope.file, offset: start });
        let inner = self.inside(scope);
        let mut arguments = arguments.into_iter();
        for p in &params.items {
            let mut value = arguments.next().unwrap_or(Value::Nothing);
            if let (Value::Nothing, Some(default)) = (&value, &p.initializer) {
                value = self.eval(default, &inner);
            }
            self.bind(&p.pattern, value, &inner);
        }
        if let Some(rest) = &params.rest {
            self.bind(&rest.rest.argument, Value::Array(Rc::new(arguments.collect())), &inner);
        }
        self.running.borrow_mut().push(here);
        self.depth.set(self.depth.get() + 1);
        let flow = self.flow.replace(Flow::On);
        let out = match f {
            Func::Arrow(f) => match &f.body {
                ArrowFunctionBody::FunctionBody(b) => self.run(&b.statements, &inner).unwrap_or(Value::Nothing),
                other => self.eval(other.to_expression(), &inner),
            },
            Func::Function(f) => f.body.as_ref().and_then(|b| self.run(&b.statements, &inner)).unwrap_or(Value::Nothing),
        };
        self.flow.set(flow);
        self.depth.set(self.depth.get() - 1);
        self.running.borrow_mut().pop();
        out
    }

    /// A function that is not followed any further may still have changed what stands outside it, such as the list a walk
    /// through a tree fills. What that is now is not known.
    fn forget_what_it_sets(&self, f: &Func<'a>, scope: &Rc<Scope<'a>>) {
        /// The names it sets, and the names of the functions it calls.
        #[derive(Default)]
        struct Sets<'a>(Vec<&'a str>, Vec<&'a str>);
        impl<'a> Sets<'a> {
            fn root(&mut self, e: &Expression<'a>) {
                match e.get_inner_expression() {
                    Expression::Identifier(id) => self.0.push(id.name.as_str()),
                    Expression::StaticMemberExpression(m) => self.root(&m.object),
                    Expression::ComputedMemberExpression(m) => self.root(&m.object),
                    _ => {}
                }
            }
        }
        impl<'a> Visit<'a> for Sets<'a> {
            fn visit_simple_assignment_target(&mut self, target: &SimpleAssignmentTarget<'a>) {
                match target {
                    SimpleAssignmentTarget::AssignmentTargetIdentifier(id) => self.0.push(id.name.as_str()),
                    SimpleAssignmentTarget::StaticMemberExpression(m) => self.root(&m.object),
                    SimpleAssignmentTarget::ComputedMemberExpression(m) => self.root(&m.object),
                    _ => {}
                }
                walk::walk_simple_assignment_target(self, target);
            }
            fn visit_call_expression(&mut self, c: &CallExpression<'a>) {
                match &c.callee {
                    Expression::Identifier(id) => self.1.push(id.name.as_str()),
                    Expression::StaticMemberExpression(m) if matches!(m.property.name.as_str(), "push" | "unshift" | "splice" | "pop" | "shift") => self.root(&m.object),
                    _ => {}
                }
                walk::walk_call_expression(self, c);
            }
        }
        // It may do so through another function, such as `add`.
        let (mut left, mut seen) = (vec![(*f, scope.clone())], vec![]);
        while let Some((f, scope)) = left.pop() {
            let start = match f {
                Func::Arrow(f) => f.span.start,
                Func::Function(f) => f.span.start,
            };
            let at = At { file: scope.file, offset: start };
            if seen.contains(&at) {
                continue;
            }
            seen.push(at);
            let mut sets = Sets::default();
            match f {
                Func::Arrow(f) => sets.visit_arrow_function_expression(f),
                Func::Function(f) => sets.visit_function(f, oxc_syntax::scope::ScopeFlags::Function),
            }
            for name in sets.0 {
                if let Some(holder) = scope.holder(name) {
                    holder.set(name, self.unknown());
                }
            }
            left.extend(sets.1.into_iter().filter_map(|name| match scope.get(name) {
                Some(Value::Func(f, scope)) => Some((f, scope)),
                _ => None,
            }));
        }
    }

    // ---- Elements

    fn element(&self, e: &'a JSXElement<'a>, scope: &Rc<Scope<'a>>) -> Value<'a> {
        let tag = match &e.opening_element.name {
            JSXElementName::Identifier(id) => Tag::Html(id.name.as_str().into()),
            JSXElementName::IdentifierReference(id) => self.tag(scope.get(id.name.as_str()), id.name.as_str()),
            JSXElementName::MemberExpression(m) if PASSES.contains(&m.property.name.as_str()) => Tag::Fragment,
            JSXElementName::MemberExpression(m) => {
                let object = match &m.object {
                    JSXMemberExpressionObject::IdentifierReference(id) => scope.get(id.name.as_str()),
                    _ => None,
                };
                self.tag(object.map(|o| self.member(&o, m.property.name.as_str())), m.property.name.as_str())
            }
            other => Tag::Foreign(self.source(scope.file, other.span()).into()),
        };
        let mut props = Object::default();
        for attribute in &e.opening_element.attributes {
            match attribute {
                JSXAttributeItem::Attribute(a) => {
                    let name = match &a.name {
                        JSXAttributeName::Identifier(id) => id.name.as_str().to_string(),
                        JSXAttributeName::NamespacedName(n) => self.source(scope.file, n.span).to_string(),
                    };
                    let value = match &a.value {
                        None => Value::Bool(true),
                        Some(JSXAttributeValue::StringLiteral(s)) => Value::Str(entities(js(s)).into()),
                        Some(JSXAttributeValue::ExpressionContainer(c)) => c.expression.as_expression().map_or(Value::Nothing, |e| self.eval(e, scope)),
                        Some(JSXAttributeValue::Element(e)) => self.element(e, scope),
                        Some(JSXAttributeValue::Fragment(f)) => self.fragment(f, scope),
                    };
                    props.fields.push((name.into(), value));
                }
                JSXAttributeItem::SpreadAttribute(s) => self.spread(&mut props, self.eval(&s.argument, scope)),
            }
        }
        let children = self.children(&e.children, scope);
        if !children.is_empty() {
            props.fields.push(("children".into(), Value::Array(Rc::new(children))));
        }
        Value::Element(Rc::new(Element { tag, props, at: self.at(scope, e.span.start) }))
    }

    fn tag(&self, value: Option<Value<'a>>, written: &str) -> Tag<'a> {
        match value {
            Some(Value::Library(name)) if &*name == PASS => Tag::Fragment,
            Some(Value::Library(name)) => Tag::Library(name),
            Some(f @ Value::Func(..)) => Tag::Local(f),
            Some(Value::Str(html)) => Tag::Html(html),
            _ => Tag::Foreign(written.into()),
        }
    }

    fn fragment(&self, f: &'a JSXFragment<'a>, scope: &Rc<Scope<'a>>) -> Value<'a> {
        let fields = vec![("children".into(), Value::Array(Rc::new(self.children(&f.children, scope))))];
        Value::Element(Rc::new(Element { tag: Tag::Fragment, props: Object { fields, open: None }, at: self.at(scope, f.span.start) }))
    }

    fn children(&self, children: &'a [JSXChild<'a>], scope: &Rc<Scope<'a>>) -> Vec<Value<'a>> {
        let mut out = vec![];
        for child in children {
            match child {
                JSXChild::Text(t) => {
                    let text = t.value.as_str();
                    if !(text.trim().is_empty() && text.contains('\n')) {
                        out.push(Value::Str(entities(text).split_whitespace().collect::<Vec<_>>().join(" ").into()));
                    }
                }
                JSXChild::Element(e) => out.push(self.element(e, scope)),
                JSXChild::Fragment(f) => out.push(self.fragment(f, scope)),
                JSXChild::ExpressionContainer(c) => out.extend(c.expression.as_expression().map(|e| self.eval(e, scope))),
                JSXChild::Spread(s) => out.push(self.eval(&s.expression, scope)),
            }
        }
        out
    }

    fn source(&self, file: usize, span: oxc_span::Span) -> &'a str {
        &self.files[file].text[span.start as usize..span.end as usize]
    }

    // ---- From elements to the tree

    fn mount(&self, value: &Value<'a>, tree: &mut Tree, parent: Id, at: At) {
        if tree.nodes.len() > MAX_NODES || self.depth.get() > MAX_DEPTH {
            tree.add(parent, Kind::Hole("too deep or too large to follow", None), at);
            return;
        }
        match value {
            Value::Nothing | Value::Bool(_) | Value::Test(_) => {}
            Value::Str(s) if s.is_empty() => {}
            Value::Str(_) | Value::Num(_) | Value::Text(_) => {
                tree.add(parent, Kind::Text(self.prop(value)), at);
            }
            Value::Array(items) => items.iter().for_each(|i| self.mount(i, tree, parent, at)),
            Value::Repeat(item) => {
                let id = tree.add(parent, Kind::Repeat, at);
                self.in_items.set(self.in_items.get() + 1);
                self.mount(item, tree, id, at);
                self.in_items.set(self.in_items.get() - 1);
            }
            Value::OneOf(options) => {
                let above: Vec<Cond> = std::iter::once(parent)
                    .chain(tree.above(parent))
                    .filter_map(|n| if let Kind::Branch(conds) = &tree.nodes[n].kind { Some(conds.clone()) } else { None })
                    .flatten()
                    .collect();
                let id = tree.add(parent, Kind::OneOf, at);
                // A branch that cannot be, given where it stands, is never drawn.
                for (conds, option) in options.iter().filter(|(conds, _)| !clash(conds, &above)) {
                    let branch = tree.add(id, Kind::Branch(conds.clone()), at);
                    self.mount(option, tree, branch, at);
                }
            }
            Value::Element(e) => self.mount_element(e, tree, parent),
            Value::Unknown(_) => {
                tree.add(parent, Kind::Hole("a value only known when the app runs", Some(self.prop(value))), at);
            }
            Value::Object(_) | Value::Func(..) | Value::Library(_) => {
                tree.add(parent, Kind::Hole("a function or an object", None), at);
            }
        }
    }

    fn mount_element(&self, e: &Element<'a>, tree: &mut Tree, parent: Id) {
        let children = e.props.fields.iter().rev().find(|(n, _)| &**n == "children").map(|(_, v)| v);
        let (name, ours) = match &e.tag {
            Tag::Fragment => {
                if let Some(c) = children {
                    self.mount(c, tree, parent, e.at);
                }
                return;
            }
            Tag::Local(f) if self.open_local => {
                let here = start_of(f);
                if tree.nodes.len() > MAX_ITSELF_NODES && self.drawing.borrow().iter().filter(|at| Some(**at) == here).count() >= MAX_INSIDE_ITSELF {
                    tree.add(parent, Kind::Hole("a component that draws itself again and again", None), e.at);
                    return;
                }
                let result = self.call(f, vec![Value::Object(Rc::new(e.props.clone()))]);
                // Counted here too, so that a component that draws itself is cut off.
                self.depth.set(self.depth.get() + 1);
                self.drawing.borrow_mut().extend(here);
                self.mount(&result, tree, parent, e.at);
                if here.is_some() {
                    self.drawing.borrow_mut().pop();
                }
                self.depth.set(self.depth.get() - 1);
                return;
            }
            Tag::Local(_) => ("(local component)".to_string(), false),
            Tag::Html(name) | Tag::Foreign(name) => (name.to_string(), false),
            Tag::Library(name) => (name.to_string(), true),
        };
        let mut props: Vec<(String, Prop)> = e.props.fields.iter().filter(|(n, _)| &**n != "children").map(|(n, v)| (n.to_string(), self.prop(v))).collect();
        if ours && let Some(facts) = self.table.components.get(&name) {
            for figure in &facts.figures {
                if let Some((_, list)) = e.props.fields.iter().rev().find(|(n, _)| **n == *figure.list) {
                    props.push((figure.name(), Prop::List(self.column(list, &figure.field))));
                }
            }
        }
        let id = tree.add(parent, Kind::Element { tag: name, ours, props, open: e.props.open.is_some() }, e.at);
        for (name, value) in &e.props.fields {
            if &**name != "children" && holds_elements(value) {
                let slot = tree.add(id, Kind::Slot(name.to_string()), e.at);
                self.mount(value, tree, slot, e.at);
            }
        }
        if let Some(c) = children {
            self.mount(c, tree, id, e.at);
        }
        if matches!(e.tag, Tag::Foreign(_) | Tag::Local(_)) {
            tree.add(id, Kind::Hole("a component whose code was not read", None), e.at);
        }
    }

    /// One field of every item in a list.
    fn column(&self, list: &Value<'a>, field: &str) -> Vec<Prop> {
        match list {
            Value::Array(items) => {
                items.iter().flat_map(|i| if let Value::Repeat(i) = i { self.column(&Value::Repeat(i.clone()), field) } else { vec![self.prop(&self.member(i, field))] }).collect()
            }
            Value::Repeat(item) => vec![self.prop(&self.member(item, field))],
            Value::Unknown(n) => vec![self.prop(&self.member(&self.item(*n).0, field))],
            Value::OneOf(options) => options.iter().flat_map(|(_, v)| self.column(v, field)).collect(),
            _ => vec![],
        }
    }

    fn prop(&self, value: &Value<'a>) -> Prop {
        match value {
            _ if holds_elements(value) => Prop::Elements,
            Value::Unknown(n) => match self.made.borrow().get(n) {
                Some(from) => Prop::Made(*n, from.iter().map(|v| self.prop(v)).collect()),
                None => Prop::Unknown(*n),
            },
            Value::Test(t) => Prop::OneOf(vec![(t.yes.clone(), Prop::Bool(true)), (t.no.clone(), Prop::Bool(false))]),
            Value::Nothing => Prop::Nothing,
            Value::Bool(b) => Prop::Bool(*b),
            Value::Num(n) => Prop::Num(*n),
            Value::Str(s) => Prop::Str(s.to_string()),
            Value::Text(parts) => Prop::Text(parts.iter().map(|p| self.prop(p)).collect()),
            Value::OneOf(options) => Prop::OneOf(options.iter().map(|(c, o)| (c.clone(), self.prop(o))).collect()),
            Value::Array(items) => Prop::List(items.iter().map(|v| self.prop(v)).collect()),
            Value::Repeat(item) => Prop::List(vec![self.prop(item)]),
            Value::Func(..) => Prop::Function,
            _ => Prop::Other,
        }
    }

    // ---- What was missed

    /// Where every element of the library is written, whether or not a tree reached it.
    pub fn written(&self) -> Vec<(At, String)> {
        struct Find<'r, 'a> {
            scope: Rc<Scope<'a>>,
            out: &'r mut Vec<(At, String)>,
        }
        impl<'a> Visit<'a> for Find<'_, 'a> {
            fn visit_jsx_element(&mut self, e: &JSXElement<'a>) {
                let name = match &e.opening_element.name {
                    JSXElementName::IdentifierReference(id) => match self.scope.get(id.name.as_str()) {
                        Some(Value::Library(name)) if &*name != PASS && &*name != WHOLE => Some(name.to_string()),
                        _ => None,
                    },
                    // `UI.Button`, where `UI` is the whole library.
                    JSXElementName::MemberExpression(m) => match &m.object {
                        JSXMemberExpressionObject::IdentifierReference(id) => match self.scope.get(id.name.as_str()) {
                            Some(Value::Library(whole)) if &*whole == WHOLE && !PASSES.contains(&m.property.name.as_str()) => Some(m.property.name.to_string()),
                            _ => None,
                        },
                        _ => None,
                    },
                    _ => None,
                };
                if let Some(name) = name {
                    self.out.push((At { file: self.scope.file, offset: e.span.start }, name));
                }
                walk::walk_jsx_element(self, e);
            }
        }
        let mut out = vec![];
        for file in 0..self.files.len() {
            Find { scope: self.module(file), out: &mut out }.visit_program(self.files[file].program);
        }
        out
    }

    // ---- Screens

    /// One tree for each function in a file that draws something and that no other function draws.
    pub fn screens(&self, files: impl Iterator<Item = usize>) -> Vec<Tree> {
        let mut trees = vec![];
        for file in files {
            let scope = self.module(file);
            // `createRoot(…).render(<App />)`: this is the whole page.
            for statement in &self.files[file].program.body {
                if let Statement::ExpressionStatement(s) = statement
                    && let Expression::CallExpression(c) = &s.expression
                    && let Expression::StaticMemberExpression(m) = &c.callee
                    && m.property.name.as_str() == "render"
                    && let Some(e) = c.arguments.first().and_then(|a| a.as_expression())
                    && let value = self.eval(e, &scope)
                    && holds_elements(&value)
                {
                    let at = self.at(&scope, s.span.start);
                    let mut tree = Tree::new("the page".to_string(), at);
                    tree.page = true;
                    self.mount(&value, &mut tree, 0, at);
                    trees.push(tree);
                }
            }
            let mut names: Vec<(&'a str, Value<'a>)> =
                scope.vars.borrow().iter().filter(|(_, v)| matches!(v, Value::Func(_, s) if s.file == file)).map(|(n, v)| (*n, v.clone())).collect();
            // `export default () => <App/>` has no name of its own.
            if let Some(Export::Default(kind)) = self.exports(file).get("default")
                && let Some(e) = kind.as_expression()
                && let f @ Value::Func(..) = self.eval(e, &scope)
                && !matches!(e.get_inner_expression(), Expression::Identifier(_))
            {
                names.push(("default", f));
            }
            let mut found: Vec<(At, &str, Value<'a>)> = names.into_iter().filter_map(|(n, v)| Some((start_of(&v)?, n, v))).collect();
            found.sort_by_key(|(at, ..)| *at);
            for (at, name, function) in found {
                let before = self.used.borrow().contains(&at);
                self.calls.set(0);
                let props = Value::Object(Rc::new(Object { fields: vec![], open: Some(self.number()) }));
                let result = self.call(&function, vec![props]);
                if !before {
                    self.used.borrow_mut().remove(&at);
                }
                if before || !holds_elements(&result) {
                    continue;
                }
                let mut tree = Tree::new(name.to_string(), at);
                self.mount(&result, &mut tree, 0, at);
                trees.push(tree);
            }
        }
        // A function met later may turn out to draw one met earlier.
        let used = self.used.borrow();
        trees.retain(|t| !used.contains(&t.nodes[0].at));
        trees
    }
}

fn start_of(value: &Value) -> Option<At> {
    match value {
        Value::Func(Func::Arrow(f), s) => Some(At { file: s.file, offset: f.span.start }),
        Value::Func(Func::Function(f), s) => Some(At { file: s.file, offset: f.span.start }),
        _ => None,
    }
}

/// A text of JSX with its entities read as the browser shows them: `&amp;` is "&". One that is not known is left as it is.
fn entities(text: &str) -> String {
    let mut out = String::with_capacity(text.len());
    let mut rest = text;
    while let Some(start) = rest.find('&') {
        out.push_str(&rest[..start]);
        rest = &rest[start..];
        let known = rest[1..].find(';').filter(|end| *end <= 10).and_then(|end| {
            let name = &rest[1..=end];
            let number = name.strip_prefix("#x").or_else(|| name.strip_prefix("#X")).map(|hex| u32::from_str_radix(hex, 16));
            let number = number.or_else(|| name.strip_prefix('#').map(str::parse)).and_then(Result::ok).and_then(char::from_u32);
            let read = number.or_else(|| oxc_syntax::xml_entities::XML_ENTITIES.get(name).copied());
            read.map(|c| (c, end + 2))
        });
        match known {
            Some((c, used)) => {
                out.push(c);
                rest = &rest[used..];
            }
            None => {
                out.push('&');
                rest = &rest[1..];
            }
        }
    }
    out.push_str(rest);
    out
}

/// The text of a string literal. One that is not valid Unicode is read as empty.
fn js<'a>(s: &StringLiteral<'a>) -> &'a str {
    s.value.as_str().unwrap_or_default()
}

fn export_name<'a>(name: &ModuleExportName<'a>) -> &'a str {
    match name {
        ModuleExportName::IdentifierName(n) => n.name.as_str(),
        ModuleExportName::IdentifierReference(n) => n.name.as_str(),
        ModuleExportName::StringLiteral(n) => js(n),
    }
}

/// Nothing in it waits for the app to run.
fn settled(value: &Value) -> bool {
    match value {
        Value::Unknown(_) | Value::Test(_) | Value::OneOf(_) | Value::Repeat(_) => false,
        Value::Array(items) => items.iter().all(settled),
        Value::Object(o) => o.open.is_none() && o.fields.iter().all(|(_, v)| settled(v)),
        _ => true,
    }
}

/// Whether a value counts as true, when that can be told.
fn truth(value: &Value) -> Option<bool> {
    match value {
        Value::Nothing => Some(false),
        Value::Bool(b) => Some(*b),
        Value::Num(n) => Some(*n != 0.0),
        Value::Str(s) => Some(!s.is_empty()),
        Value::Text(parts) => parts.iter().any(|p| truth(p) == Some(true)).then_some(true),
        Value::Unknown(_) | Value::Test(_) => None,
        Value::OneOf(options) => {
            let first = truth(&options.first()?.1)?;
            options.iter().all(|(_, o)| truth(o) == Some(first)).then_some(first)
        }
        _ => Some(true),
    }
}

fn both(a: &[Cond], b: &[Cond]) -> Vec<Cond> {
    let mut out = a.to_vec();
    b.iter().for_each(|c| {
        if !out.contains(c) {
            out.push(c.clone())
        }
    });
    out
}

fn one_of<'a>(options: Vec<(Vec<Cond>, Value<'a>)>) -> Value<'a> {
    let mut flat = vec![];
    for (conds, option) in options {
        match option {
            Value::OneOf(more) => flat.extend(more.iter().filter(|(c, _)| !clash(&conds, c)).map(|(c, v)| (both(&conds, c), v.clone()))),
            other => flat.push((conds, other)),
        }
    }
    if flat.len() == 1 { flat.remove(0).1 } else { Value::OneOf(Rc::new(flat)) }
}

/// One level of lists in a list taken out.
fn flat<'a>(items: &[Value<'a>]) -> Value<'a> {
    let mut all = vec![];
    for item in items {
        match item {
            Value::Array(more) => all.extend(more.iter().cloned()),
            one => all.push(one.clone()),
        }
    }
    Value::Array(Rc::new(all))
}

/// The plain value, when it is one.
fn literal(value: &Value) -> Option<Lit> {
    match value {
        Value::Nothing => Some(Lit::Nothing),
        Value::Bool(b) => Some(Lit::Bool(*b)),
        Value::Num(n) => Some(Lit::Num(*n)),
        Value::Str(s) => Some(Lit::Str(s.to_string())),
        _ => None,
    }
}

fn join<'a>(parts: Vec<Value<'a>>) -> Value<'a> {
    let mut whole = String::new();
    for part in &parts {
        match part {
            Value::Str(s) => whole.push_str(s),
            Value::Num(n) => whole.push_str(&n.to_string()),
            _ => return Value::Text(Rc::new(parts)),
        }
    }
    Value::Str(whole.into())
}

fn holds_elements(value: &Value) -> bool {
    match value {
        Value::Element(_) => true,
        Value::Array(items) => items.iter().any(holds_elements),
        Value::OneOf(options) => options.iter().any(|(_, v)| holds_elements(v)),
        Value::Repeat(item) => holds_elements(item),
        _ => false,
    }
}

/// A partly known text, with `…` for what is not known.
pub fn shown(prop: &Prop) -> String {
    match prop {
        Prop::Str(s) => s.clone(),
        Prop::Num(n) => n.to_string(),
        Prop::Text(parts) => parts.iter().map(shown).collect(),
        _ => "…".into(),
    }
}

fn key(name: StaticPropertyName) -> Option<String> {
    name.as_str().map(|s| s.to_string())
}
