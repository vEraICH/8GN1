//! Builds the tree from code. Two steps, as in React:
//!
//! 1. `eval` works out what an expression is worth without running the app. What cannot be told is `Unknown`,
//!    with a number, so that two uses of the same unknown value are known to be equal.
//! 2. `mount` turns elements into tree nodes. An element of a component written in the project is opened up:
//!    its function is evaluated with the options it was given, and what it returns takes its place.
use crate::table::Table;
use crate::tree::{At, Id, Kind, Prop, Tree};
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
    OneOf(Rc<Vec<Value<'a>>>),
    /// A list of unknown length whose items all look like this one.
    Repeat(Rc<Value<'a>>),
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
    vars: RefCell<HashMap<&'a str, Value<'a>>>,
    parent: Option<Rc<Scope<'a>>>,
}

impl<'a> Scope<'a> {
    fn child(self: &Rc<Self>) -> Rc<Self> {
        Rc::new(Scope { file: self.file, vars: RefCell::default(), parent: Some(self.clone()) })
    }
    fn set(&self, name: &'a str, value: Value<'a>) {
        self.vars.borrow_mut().insert(name, value);
    }
    fn get(&self, name: &str) -> Option<Value<'a>> {
        let own = self.vars.borrow().get(name).cloned();
        own.or_else(|| self.parent.as_ref()?.get(name))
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
    depth: Cell<usize>,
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
            depth: Cell::new(0),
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
        Value::Unknown(self.number())
    }
    fn derive(&self, from: u32, what: &str) -> Value<'a> {
        let key = (from, what.to_string());
        if let Some(n) = self.derived.borrow().get(&key) {
            return Value::Unknown(*n);
        }
        let n = self.number();
        self.derived.borrow_mut().insert(key, n);
        Value::Unknown(n)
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
        let scope = Rc::new(Scope { file, vars: RefCell::default(), parent: None });
        self.modules.borrow_mut().insert(file, scope.clone());
        let body = &self.files[file].program.body;
        self.hoist(body, &scope);
        for statement in body {
            let Statement::ImportDeclaration(import) = statement else { continue };
            for s in import.specifiers.iter().flatten() {
                let (local, value) = match s {
                    ImportDeclarationSpecifier::ImportSpecifier(s) => (s.local.name.as_str(), self.import(file, js(&import.source), export_name(&s.imported))),
                    ImportDeclarationSpecifier::ImportDefaultSpecifier(s) => (s.local.name.as_str(), self.import(file, js(&import.source), "default")),
                    ImportDeclarationSpecifier::ImportNamespaceSpecifier(s) => (s.local.name.as_str(), self.unknown()),
                };
                scope.set(local, value);
            }
        }
        for statement in body {
            match statement {
                Statement::VariableDeclaration(v) => self.declare(v, &scope),
                Statement::ExportDeclaration(e) => {
                    if let Declaration::VariableDeclaration(v) = &e.declaration {
                        self.declare(v, &scope);
                    }
                }
                _ => {}
            }
        }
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

    fn declare(&self, declaration: &'a VariableDeclaration<'a>, scope: &Rc<Scope<'a>>) {
        for d in &declaration.declarations {
            let value = d.init.as_ref().map_or_else(|| self.unknown(), |e| self.eval(e, scope));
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
            let rest = &body[i + 1..];
            let either = |a: Value<'a>| Some(one_of(vec![a, self.run(rest, scope).unwrap_or(Value::Nothing)]));
            match statement {
                Statement::ReturnStatement(r) => return Some(r.argument.as_ref().map_or(Value::Nothing, |e| self.eval(e, scope))),
                Statement::VariableDeclaration(v) => self.declare(v, scope),
                Statement::ExpressionStatement(e) => self.effect(&e.expression, scope),
                Statement::BlockStatement(b) => {
                    if let Some(v) = self.run(&b.body, &scope.child()) {
                        return Some(v);
                    }
                }
                Statement::IfStatement(s) => {
                    let known = truth(&self.eval(&s.test, scope));
                    let branch = |s: &'a Statement<'a>| self.run(std::slice::from_ref(s), &scope.child());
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
                        None => match (branch(&s.consequent), s.alternate.as_ref().and_then(branch)) {
                            (Some(a), Some(b)) => return Some(one_of(vec![a, b])),
                            (Some(a), None) | (None, Some(a)) => return either(a),
                            (None, None) => {}
                        },
                    }
                }
                Statement::SwitchStatement(s) => {
                    let mut found: Vec<Value<'a>> = s.cases.iter().filter_map(|c| self.run(&c.consequent, &scope.child())).collect();
                    if !found.is_empty() {
                        if !s.cases.iter().any(|c| c.test.is_none()) {
                            found.push(self.run(rest, scope).unwrap_or(Value::Nothing));
                        }
                        return Some(one_of(found));
                    }
                }
                Statement::TryStatement(s) => {
                    if let Some(v) = self.run(&s.block.body, &scope.child()) {
                        return Some(v);
                    }
                }
                Statement::ForStatement(s) => {
                    if let Some(v) = self.run(std::slice::from_ref(&s.body), &scope.child()) {
                        return either(v);
                    }
                }
                Statement::ForOfStatement(s) => {
                    if let Some(v) = self.run(std::slice::from_ref(&s.body), &scope.child()) {
                        return either(v);
                    }
                }
                Statement::ForInStatement(s) => {
                    if let Some(v) = self.run(std::slice::from_ref(&s.body), &scope.child()) {
                        return either(v);
                    }
                }
                Statement::WhileStatement(s) => {
                    if let Some(v) = self.run(std::slice::from_ref(&s.body), &scope.child()) {
                        return either(v);
                    }
                }
                _ => {}
            }
        }
        None
    }

    /// A line that changes something: what it changes is no longer known.
    fn effect(&self, e: &'a Expression<'a>, scope: &Rc<Scope<'a>>) {
        match e {
            Expression::AssignmentExpression(a) => {
                if let AssignmentTarget::AssignmentTargetIdentifier(id) = &a.left {
                    scope.forget(id.name.as_str(), self.unknown());
                }
            }
            // `list.push(x)` and the like.
            Expression::CallExpression(c) => {
                if let Expression::StaticMemberExpression(m) = &c.callee
                    && let Expression::Identifier(id) = &m.object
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
            Expression::ConditionalExpression(c) => match truth(&self.eval(&c.test, scope)) {
                Some(true) => self.eval(&c.consequent, scope),
                Some(false) => self.eval(&c.alternate, scope),
                None => one_of(vec![self.eval(&c.consequent, scope), self.eval(&c.alternate, scope)]),
            },
            Expression::LogicalExpression(l) => {
                let left = self.eval(&l.left, scope);
                let known = truth(&left);
                match (l.operator.as_str(), known) {
                    ("&&", Some(false)) | ("||", Some(true)) => left,
                    ("&&", Some(true)) | ("||", Some(false)) => self.eval(&l.right, scope),
                    ("&&", None) => one_of(vec![self.eval(&l.right, scope), Value::Nothing]),
                    ("??", _) if matches!(left, Value::Nothing) => self.eval(&l.right, scope),
                    ("??", _) if !matches!(left, Value::Unknown(_) | Value::OneOf(_)) => left,
                    _ => one_of(vec![left, self.eval(&l.right, scope)]),
                }
            }
            Expression::UnaryExpression(u) if u.operator.as_str() == "!" => match truth(&self.eval(&u.argument, scope)) {
                Some(t) => Value::Bool(!t),
                None => self.unknown(),
            },
            Expression::BinaryExpression(b) => {
                let (left, right) = (self.eval(&b.left, scope), self.eval(&b.right, scope));
                let same = match (&left, &right) {
                    (Value::Str(a), Value::Str(b)) => Some(a == b),
                    (Value::Num(a), Value::Num(b)) => Some(a == b),
                    (Value::Bool(a), Value::Bool(b)) => Some(a == b),
                    (Value::Nothing, Value::Nothing) => Some(true),
                    _ => None,
                };
                match (b.operator.as_str(), same, &left, &right) {
                    ("===" | "==", Some(s), ..) => Value::Bool(s),
                    ("!==" | "!=", Some(s), ..) => Value::Bool(!s),
                    (">", _, Value::Num(a), Value::Num(b)) => Value::Bool(a > b),
                    ("<", _, Value::Num(a), Value::Num(b)) => Value::Bool(a < b),
                    ("+", _, Value::Num(a), Value::Num(b)) => Value::Num(a + b),
                    ("-", _, Value::Num(a), Value::Num(b)) => Value::Num(a - b),
                    ("+", _, Value::Str(_) | Value::Text(_), _) | ("+", _, _, Value::Str(_) | Value::Text(_)) => join(vec![left, right]),
                    _ => self.unknown(),
                }
            }
            Expression::StaticMemberExpression(m) => self.member(&self.eval(&m.object, scope), m.property.name.as_str()),
            Expression::ComputedMemberExpression(m) => {
                let object = self.eval(&m.object, scope);
                match self.eval(&m.expression, scope) {
                    Value::Str(s) => self.member(&object, &s),
                    Value::Num(n) => self.member(&object, &n.to_string()),
                    // Which field is not known, but it is one of these.
                    _ => match &object {
                        Value::Object(o) if o.open.is_none() && !o.fields.is_empty() => one_of(o.fields.iter().map(|(_, v)| v.clone()).chain([Value::Nothing]).collect()),
                        Value::Array(items) if !items.is_empty() => one_of(items.iter().cloned().chain([Value::Nothing]).collect()),
                        _ => self.unknown(),
                    },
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
            Value::Object(o) => match (o.fields.iter().rev().find(|(n, _)| &**n == name), o.open) {
                (Some((_, v)), _) => v.clone(),
                (None, Some(open)) => self.derive(open, name),
                (None, None) => Value::Nothing,
            },
            // Every item of a list of unknown length may be missing.
            Value::Array(items) if items.iter().any(|i| matches!(i, Value::Repeat(_))) => self.unknown(),
            Value::Array(items) => match (name, name.parse::<usize>()) {
                ("length", _) => Value::Num(items.len() as f64),
                (_, Ok(i)) => items.get(i).cloned().unwrap_or(Value::Nothing),
                _ => self.unknown(),
            },
            Value::Unknown(n) => self.derive(*n, name),
            Value::OneOf(options) => one_of(options.iter().map(|o| self.member(o, name)).collect()),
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
            if let (Expression::Identifier(id), "from") = (object, name)
                && id.name.as_str() == "Array"
            {
                return match arguments().get(1) {
                    Some(f @ Value::Func(..)) => Value::Repeat(Rc::new(self.call(f, vec![self.unknown(), self.unknown()]))),
                    _ => self.unknown(),
                };
            }
            let list = self.eval(object, scope);
            match (name, &list) {
                ("map" | "flatMap", _) => {
                    let Some(f @ Value::Func(..)) = arguments().into_iter().next() else { return self.unknown() };
                    return self.map(&list, &f);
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
                ("sort" | "toSorted" | "reverse" | "toReversed", Value::Array(_)) => return list,
                (_, Value::Object(_)) => {
                    let f = self.member(&list, name);
                    return if matches!(f, Value::Func(..)) { self.call(&f, arguments()) } else { self.unknown() };
                }
                _ => return self.unknown(),
            }
        }
        match self.eval(&c.callee, scope) {
            f @ Value::Func(..) => self.call(&f, arguments()),
            _ => self.unknown(),
        }
    }

    fn map(&self, list: &Value<'a>, f: &Value<'a>) -> Value<'a> {
        match list {
            Value::Array(items) => Value::Array(Rc::new(
                items
                    .iter()
                    .enumerate()
                    .map(|(i, item)| match item {
                        Value::Repeat(item) => Value::Repeat(Rc::new(self.call(f, vec![(**item).clone(), self.unknown()]))),
                        item => self.call(f, vec![item.clone(), Value::Num(i as f64)]),
                    })
                    .collect(),
            )),
            Value::OneOf(options) => one_of(options.iter().map(|o| self.map(o, f)).collect()),
            Value::Nothing => Value::Nothing,
            Value::Repeat(item) => Value::Repeat(Rc::new(self.call(f, vec![(**item).clone(), self.unknown()]))),
            _ => Value::Repeat(Rc::new(self.call(f, vec![self.unknown(), self.unknown()]))),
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
        self.used.borrow_mut().insert(At { file: scope.file, offset: start });
        let inner = scope.child();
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
        self.depth.set(self.depth.get() + 1);
        let out = match f {
            Func::Arrow(f) => match &f.body {
                ArrowFunctionBody::FunctionBody(b) => self.run(&b.statements, &inner).unwrap_or(Value::Nothing),
                other => self.eval(other.to_expression(), &inner),
            },
            Func::Function(f) => f.body.as_ref().and_then(|b| self.run(&b.statements, &inner)).unwrap_or(Value::Nothing),
        };
        self.depth.set(self.depth.get() - 1);
        out
    }

    // ---- Elements

    fn element(&self, e: &'a JSXElement<'a>, scope: &Rc<Scope<'a>>) -> Value<'a> {
        let tag = match &e.opening_element.name {
            JSXElementName::Identifier(id) => Tag::Html(id.name.as_str().into()),
            JSXElementName::IdentifierReference(id) => self.tag(scope.get(id.name.as_str()), id.name.as_str()),
            JSXElementName::MemberExpression(m) if m.property.name.as_str() == "Fragment" => Tag::Fragment,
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
                        Some(JSXAttributeValue::StringLiteral(s)) => Value::Str(js(s).into()),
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
                        out.push(Value::Str(text.split_whitespace().collect::<Vec<_>>().join(" ").into()));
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
            tree.add(parent, Kind::Hole("too deep or too large to follow"), at);
            return;
        }
        match value {
            Value::Nothing | Value::Bool(_) => {}
            Value::Str(s) if s.is_empty() => {}
            Value::Str(s) => {
                tree.add(parent, Kind::Text(s.to_string()), at);
            }
            Value::Num(n) => {
                tree.add(parent, Kind::Text(n.to_string()), at);
            }
            Value::Text(_) => {
                tree.add(parent, Kind::Text(shown(&self.prop(value))), at);
            }
            Value::Array(items) => items.iter().for_each(|i| self.mount(i, tree, parent, at)),
            Value::Repeat(item) => {
                let id = tree.add(parent, Kind::Repeat, at);
                self.mount(item, tree, id, at);
            }
            Value::OneOf(options) => {
                let id = tree.add(parent, Kind::OneOf, at);
                for option in options.iter() {
                    let branch = tree.add(id, Kind::Branch, at);
                    self.mount(option, tree, branch, at);
                }
            }
            Value::Element(e) => self.mount_element(e, tree, parent),
            Value::Unknown(_) => {
                tree.add(parent, Kind::Hole("a value only known when the app runs"), at);
            }
            Value::Object(_) | Value::Func(..) | Value::Library(_) => {
                tree.add(parent, Kind::Hole("a function or an object"), at);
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
                let result = self.call(f, vec![Value::Object(Rc::new(e.props.clone()))]);
                // Counted here too, so that a component that draws itself is cut off.
                self.depth.set(self.depth.get() + 1);
                self.mount(&result, tree, parent, e.at);
                self.depth.set(self.depth.get() - 1);
                return;
            }
            Tag::Local(_) => ("(local component)".to_string(), false),
            Tag::Html(name) | Tag::Foreign(name) => (name.to_string(), false),
            Tag::Library(name) => (name.to_string(), true),
        };
        let props = e.props.fields.iter().filter(|(n, _)| &**n != "children").map(|(n, v)| (n.to_string(), self.prop(v))).collect();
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
            tree.add(id, Kind::Hole("a component whose code was not read"), e.at);
        }
    }

    fn prop(&self, value: &Value<'a>) -> Prop {
        match value {
            _ if holds_elements(value) => Prop::Elements,
            Value::Unknown(n) => Prop::Unknown(*n),
            Value::Nothing => Prop::Nothing,
            Value::Bool(b) => Prop::Bool(*b),
            Value::Num(n) => Prop::Num(*n),
            Value::Str(s) => Prop::Str(s.to_string()),
            Value::Text(parts) => Prop::Text(parts.iter().map(|p| self.prop(p)).collect()),
            Value::OneOf(options) => Prop::OneOf(options.iter().map(|o| self.prop(o)).collect()),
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
                if let JSXElementName::IdentifierReference(id) = &e.opening_element.name
                    && let Some(Value::Library(name)) = self.scope.get(id.name.as_str())
                {
                    self.out.push((At { file: self.scope.file, offset: e.span.start }, name.to_string()));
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

/// Whether a value counts as true, when that can be told.
fn truth(value: &Value) -> Option<bool> {
    match value {
        Value::Nothing => Some(false),
        Value::Bool(b) => Some(*b),
        Value::Num(n) => Some(*n != 0.0),
        Value::Str(s) => Some(!s.is_empty()),
        Value::Text(parts) => parts.iter().any(|p| truth(p) == Some(true)).then_some(true),
        Value::Unknown(_) => None,
        Value::OneOf(options) => {
            let first = truth(options.first()?)?;
            options.iter().all(|o| truth(o) == Some(first)).then_some(first)
        }
        _ => Some(true),
    }
}

fn one_of<'a>(options: Vec<Value<'a>>) -> Value<'a> {
    let mut flat = vec![];
    for option in options {
        match option {
            Value::OneOf(more) => flat.extend(more.iter().cloned()),
            other => flat.push(other),
        }
    }
    if flat.len() == 1 { flat.remove(0) } else { Value::OneOf(Rc::new(flat)) }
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
        Value::Array(items) | Value::OneOf(items) => items.iter().any(holds_elements),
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
