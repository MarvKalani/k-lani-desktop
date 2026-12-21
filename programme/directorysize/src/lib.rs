//! K-LANI DirectorySize in the browser. Tree, sums, largest files, file types
//! and explanations come unchanged from `dirsize-core`, the core of the native
//! program. This file only feeds it with the list of files the browser hands
//! over (names, sizes, dates) and returns views as JSON.
//!
//! Exports without any imports: `input(len)` gives a buffer to write to, the
//! other functions read it. Results lie at `output()` with `output_length()`.

use dirsize_core::{cleanup, explain, EntrySpec, NodeId, TreeStore};
use std::cell::RefCell;
use std::collections::HashMap;
use std::fmt::Write;
use std::path::PathBuf;

const LEVELS: u8 = 6;
const TAU: f32 = std::f32::consts::TAU;

struct Scan {
    store: TreeStore,
    /// Folder path without the root's name -> node.
    folders: HashMap<String, NodeId>,
}

#[derive(Default)]
struct State {
    input: Vec<u8>,
    output: Vec<u8>,
    scan: Option<Scan>,
    rules: Option<Vec<cleanup::Rule>>,
}

thread_local!(static STATE: RefCell<State> = RefCell::default());

impl Scan {
    fn new(name: &str) -> Self {
        Self {
            store: TreeStore::new(PathBuf::from(name), 0, 0),
            folders: HashMap::from([(String::new(), NodeId::ROOT)]),
        }
    }

    fn entry(&mut self, parent: NodeId, name: &str, dir: bool, size: u64, mtime: i64) -> NodeId {
        let added = self.store.add_entry_unpropagated(
            parent,
            EntrySpec {
                name: name.as_bytes(),
                is_dir: dir,
                is_symlink: false,
                has_error: false,
                logical_size: size,
                // The browser does not tell how much space a file occupies.
                allocated_size: size,
                mtime_secs: mtime,
                dev: 0,
                ino: 0,
                nlink: 1,
            },
        );
        self.store.propagate_delta(
            parent,
            added.counted_logical as i64,
            added.counted_allocated as i64,
            i64::from(added.counted_files),
            i64::from(added.counted_dirs),
        );
        added.id
    }

    fn folder(&mut self, path: &str) -> NodeId {
        if let Some(&id) = self.folders.get(path) {
            return id;
        }
        let (parent, name) = path.rsplit_once('/').unwrap_or(("", path));
        let parent = self.folder(parent);
        let id = self.entry(parent, name, true, 0, 0);
        self.folders.insert(path.to_owned(), id);
        id
    }

    fn file(&mut self, path: &str, size: u64, mtime: i64) {
        let (folder, name) = path.rsplit_once('/').unwrap_or(("", path));
        let folder = self.folder(folder);
        self.entry(folder, name, false, size, mtime);
    }

    fn size(&self, id: NodeId) -> u64 {
        self.store.get(id).map_or(0, |n| n.logical_size)
    }
}

fn text(out: &mut String, value: &str) {
    out.push('"');
    for c in value.chars() {
        match c {
            '"' | '\\' => {
                out.push('\\');
                out.push(c);
            }
            c if c < ' ' => {
                let _ = write!(out, "\\u{:04x}", c as u32);
            }
            c => out.push(c),
        }
    }
    out.push('"');
}

fn node(out: &mut String, scan: &Scan, id: NodeId) {
    let Some(n) = scan.store.get(id) else { return };
    let _ = write!(out, "{{\"id\":{},\"name\":", id.0);
    text(out, &scan.store.name_lossy(id));
    let _ = write!(
        out,
        ",\"size\":{},\"files\":{},\"folders\":{},\"dir\":{},\"time\":{}",
        n.logical_size,
        n.file_count,
        n.dir_count,
        n.is_dir(),
        n.mtime_secs
    );
}

/// The rings of the native program: only arcs large enough to see and hit, the
/// rest of a folder shares one neutral arc (id -1). Each arc is
/// [id, depth, from, to, bytes, colour family or -1, folder, name].
fn rings(out: &mut String, scan: &Scan, folder: NodeId) {
    let mut first = true;
    let mut arc = |id: i64, depth: u8, from: f32, to: f32, bytes: u64, family: i64, dir: bool| {
        if !first {
            out.push(',');
        }
        first = false;
        let _ = write!(out, "[{id},{depth},{from:.4},{to:.4},{bytes},{family},{},", u8::from(dir));
        text(out, &if id < 0 { "".into() } else { scan.store.name_lossy(NodeId(id as u32)) });
        out.push(']');
    };
    let mut pending = vec![(folder, 0u8, 0., TAU, None)];
    while let Some((parent, depth, from, to, family)) = pending.pop() {
        let total = scan.size(parent);
        if total == 0 {
            continue;
        }
        let mut large: Vec<_> = scan
            .store
            .children(parent)
            .filter_map(|id| {
                let bytes = scan.size(id);
                let angle = (to - from) * (bytes as f64 / total as f64) as f32;
                (angle >= 0.02 && bytes > 0).then_some((bytes, id, angle))
            })
            .collect();
        large.sort_by_key(|&(size, id, _)| (std::cmp::Reverse(size), id.0));
        let (mut cursor, mut remaining) = (from, total);
        for (i, (bytes, id, angle)) in large.into_iter().enumerate() {
            let next = (cursor + angle).min(to);
            let family = family.unwrap_or(i as i64);
            let dir = scan.store.get(id).is_some_and(|n| n.is_dir());
            arc(i64::from(id.0), depth, cursor, next, bytes, family, dir);
            if depth + 1 < LEVELS && dir {
                pending.push((id, depth + 1, cursor, next, Some(family)));
            }
            remaining = remaining.saturating_sub(bytes);
            cursor = next;
        }
        if remaining > 0 && to - cursor > 0.002 {
            arc(-1, depth, cursor, to, remaining, family.unwrap_or(-1), false);
        }
    }
}

fn explanation(out: &mut String, scan: &Scan, id: NodeId, rules: &[cleanup::Rule], german: bool) {
    match explain::explain(&scan.store, id, rules, None, german) {
        Some(e) => {
            let verdict = match e.verdict {
                explain::Verdict::Review => "review",
                explain::Verdict::CanGo => "go",
                explain::Verdict::UseTool => "tool",
                explain::Verdict::Keep => "keep",
            };
            let _ = write!(out, "{{\"verdict\":\"{verdict}\",\"label\":");
            text(out, e.verdict.label(german));
            out.push_str(",\"what\":");
            text(out, &e.what);
            out.push_str(",\"how\":");
            text(out, &e.how);
            out.push('}');
        }
        None => out.push_str("null"),
    }
}

fn view(scan: &Scan, folder: NodeId, limit: usize, rules: &[cleanup::Rule], german: bool) -> String {
    let store = &scan.store;
    let mut out = String::from("{\"trail\":[");
    let mut trail = store.ancestors(folder);
    if trail.last() != Some(&folder) {
        trail.push(folder);
    }
    for (i, &id) in trail.iter().enumerate() {
        if i > 0 {
            out.push(',');
        }
        node(&mut out, scan, id);
        out.push('}');
    }
    out.push_str("],\"items\":[");
    let mut items: Vec<_> = store.children(folder).collect();
    let count = items.len();
    items.sort_by_key(|&id| (std::cmp::Reverse(scan.size(id)), id.0));
    items.truncate(limit);
    for (i, &id) in items.iter().enumerate() {
        if i > 0 {
            out.push(',');
        }
        node(&mut out, scan, id);
        out.push_str(",\"about\":");
        explanation(&mut out, scan, id, rules, german);
        out.push('}');
    }
    let _ = write!(out, "],\"count\":{count},\"largest\":[");
    for (i, id) in store.top_files_in_subtree(folder, limit, false).into_iter().enumerate() {
        if i > 0 {
            out.push(',');
        }
        node(&mut out, scan, id);
        out.push_str(",\"path\":");
        let path: Vec<_> = store
            .ancestors(id)
            .into_iter()
            .skip(trail.len())
            .filter(|&a| a != id)
            .map(|a| store.name_lossy(a).into_owned())
            .collect();
        text(&mut out, &path.join("/"));
        let _ = write!(out, ",\"parent\":{}}}", store.get(id).map_or(0, |n| n.parent.0));
    }
    out.push_str("],\"types\":[");
    for (i, (name, stat)) in store.extensions_in_subtree(folder, limit, false).into_iter().enumerate() {
        if i > 0 {
            out.push(',');
        }
        out.push_str("{\"name\":");
        text(&mut out, if name == dirsize_core::NO_EXTENSION { "" } else { &name });
        let _ = write!(out, ",\"files\":{},\"size\":{}}}", stat.file_count, stat.logical_size);
    }
    out.push_str("],\"rings\":[");
    rings(&mut out, scan, folder);
    out.push_str("],\"about\":");
    explanation(&mut out, scan, folder, rules, german);
    out.push('}');
    out
}

/// Records "path NUL size NUL seconds NUL", any number of them.
fn read(scan: &mut Scan, data: &[u8]) -> u32 {
    let text = String::from_utf8_lossy(data);
    let mut fields = text.split('\0');
    let mut count = 0;
    while let (Some(path), Some(size), Some(time)) = (fields.next(), fields.next(), fields.next()) {
        if !path.is_empty() {
            scan.file(path, size.parse().unwrap_or(0), time.parse().unwrap_or(0));
            count += 1;
        }
    }
    count
}

/// A buffer of this length for the next call.
#[no_mangle]
pub extern "C" fn input(length: usize) -> *mut u8 {
    STATE.with_borrow_mut(|s| {
        s.input.clear();
        s.input.resize(length, 0);
        s.input.as_mut_ptr()
    })
}

/// Starts a new tree. The input is the name of the chosen folder.
#[no_mangle]
pub extern "C" fn begin() {
    STATE.with_borrow_mut(|s| s.scan = Some(Scan::new(&String::from_utf8_lossy(&s.input))));
}

/// Adds the files of the input and returns how many there were.
#[no_mangle]
pub extern "C" fn add() -> u32 {
    STATE.with_borrow_mut(|s| {
        let State { scan, input, .. } = s;
        scan.as_mut().map_or(0, |scan| read(scan, input))
    })
}

/// One folder as JSON, 0 if it does not exist.
#[no_mangle]
pub extern "C" fn show(folder: u32, limit: u32, german: u32) -> u32 {
    STATE.with_borrow_mut(|s| {
        let State { scan, output, rules, .. } = s;
        let id = NodeId(folder);
        let Some(scan) = scan.as_ref().filter(|x| x.store.get(id).is_some_and(|n| n.is_dir())) else {
            return 0;
        };
        let rules = rules.get_or_insert_with(cleanup::builtin_rules);
        *output = view(scan, id, limit as usize, rules, german != 0).into_bytes();
        1
    })
}

#[no_mangle]
pub extern "C" fn output() -> *const u8 {
    STATE.with_borrow(|s| s.output.as_ptr())
}

#[no_mangle]
pub extern "C" fn output_length() -> usize {
    STATE.with_borrow(|s| s.output.len())
}

#[cfg(test)]
mod tests {
    use super::*;

    fn sample() -> Scan {
        let mut scan = Scan::new("Projekt");
        let list = "package.json\x00100\x001700000000\x00node_modules/a/\"x\".js\x003000\x001700000000\x00\
                    node_modules/b.js\x001000\x001700000000\x00Filme/kurz.mp4\x006000\x001700000000\x00";
        assert_eq!(read(&mut scan, list.as_bytes()), 4);
        scan
    }

    #[test]
    fn sums_and_counts_match_the_files() {
        let scan = sample();
        let root = scan.store.root();
        assert_eq!((root.logical_size, root.file_count, root.dir_count), (10_100, 4, 3));
        scan.store.verify_invariants().unwrap();
    }

    #[test]
    fn view_is_json_with_largest_first() {
        let scan = sample();
        let out = view(&scan, NodeId::ROOT, 50, &cleanup::builtin_rules(), true);
        assert!(out.find("\"Filme\"").unwrap() < out.find("\"node_modules\"").unwrap());
        assert!(out.contains("\\\"x\\\".js"));
        assert!(out.contains("npm install"), "explanation from the cleanup rules");
        dirsize_core::json::parse(&out).expect("valid JSON");
    }
}
