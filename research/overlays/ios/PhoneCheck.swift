import UIKit
import XCTest

typealias Json = [String: Any]
struct Box { var x = 0.0, y = 0.0, w = 0.0, h = 0.0
  init?(_ j: Any?) { guard let j = j as? Json, let x = j["x"] as? Double, let y = j["y"] as? Double, let w = j["w"] as? Double, let h = j["h"] as? Double else { return nil }; (self.x, self.y, self.w, self.h) = (x, y, w, h) } }

/// Presses the phone page in Safari with real touches. The page's own listener (server.mjs) says what arrived.
final class PhoneCheck: XCTestCase {
  let safari = XCUIApplication(bundleIdentifier: "com.apple.mobilesafari")
  let env = ProcessInfo.processInfo.environment
  /// Where the page stands on the screen, and how large: a page wider than the phone is shown smaller.
  var shift = CGVector.zero, zoom = 1.0, picture = 0, sideways = false
  /// When the first question began. The workflow ends the pressing after a time, so the last questions ask how much is left.
  static var began = Date()
  /// The three wrong answers that 0.2.0 goes out with, word for word, and the number of each issue. Each is still asked.
  /// The same list is `KNOWN` in report.mjs, and a test there reads this one.
  static let known: [String: Int] = [
    "touch, buttons close together: three taps on a button that is switched off, between two others, press nothing. 3 of them arrived. All presses: two, two, two, before, before, after": 671,
    "package, one press, a date: a tap beside the wheel closes only the wheel. The wheel is gone, open: nothing": 673,
    "editor, slash: after an Enter that chose, a new line begins without a capital, and after a plain Enter with one": 800,
  ]
  /// The same fault seen again later in its test. A line here is known only when the first line of its issue came before it.
  static let follows: [String: Int] = [
    "package, one press, a date, wheel 1 of 2: it came, and a tap beside leaves nothing": 673,
    "package, one press, a date, wheel 2 of 2: it came, and a tap beside leaves nothing": 673,
  ]
  /// The issues whose known answer has come in this test.
  var knownCame = Set<Int>()
  override class func setUp() { super.setUp(); began = Date() }
  /// The diary says where each test begins and ends, so that the words at the end can tell that each one asked something.
  override func setUp() { super.setUp(); mark("part begins \(name)") }
  override func tearDown() { mark("part ends \(name)"); super.tearDown() }

  // MARK: talking to the server

  @discardableResult func ask(_ path: String, _ body: Data? = nil, wait: Double = 10) -> Data {
    var r = URLRequest(url: URL(string: "http://127.0.0.1:4181/\(path)")!, timeoutInterval: wait)
    if let body { r.httpMethod = "POST"; r.httpBody = body }
    let done = DispatchSemaphore(value: 0); var got = Data()
    URLSession.shared.dataTask(with: r) { d, _, e in got = d ?? Data(); if let e { print("ASK", path, e) }; done.signal() }.resume()
    _ = done.wait(timeout: .now() + wait + 2)
    return got
  }
  func mark(_ s: String) { ask("mark", Data(s.utf8)) }
  /// Writes the answer down, and fails the check when it is not as it must be, unless it is one of the known ones.
  func result(_ good: Bool, _ s: String) {
    let issue = good ? nil : PhoneCheck.known[s] ?? PhoneCheck.follows[s].flatMap { knownCame.contains($0) ? $0 : nil }
    if let issue { knownCame.insert(issue) }
    let tail = issue.map { " (known: #\($0))" } ?? ""
    mark("\(good ? "good" : "WRONG") \(s)\(tail)")
    XCTAssert(good || issue != nil, s)
  }
  func page() -> Json { (try? JSONSerialization.jsonObject(with: ask("state"))) as? Json ?? [:] }
  func state() -> Json { page()["state"] as? Json ?? [:] }
  func button(_ n: String) -> Box? { Box((state()["buttons"] as? Json)?[n]) }
  func panel() -> Box? { Box(state()["panel"]) }
  func shot(_ name: String) {
    picture += 1
    let full = String(format: "%02d-%@", picture, name)
    ask("picture?name=" + full.addingPercentEncoding(withAllowedCharacters: .alphanumerics)!, XCUIScreen.main.screenshot().pngRepresentation)
  }

  // MARK: touching

  func pause(_ s: Double) { Thread.sleep(forTimeInterval: s) }
  func until(_ seconds: Double, _ ok: () -> Bool) -> Bool { let end = Date().addingTimeInterval(seconds); while Date() < end { if ok() { return true }; pause(0.2) }; return ok() }
  /// The last finger that the page had heard, when the check made its last touch. Only a newer one says that this touch came.
  /// On a slow machine it comes late, and what the page said before it says nothing about what it did to the page.
  var heard: Double?, touched = Date.distantPast
  func down() -> Double? { (page()["down"] as? Json)?["t"] as? Double }
  func touching() { heard = down(); touched = Date() }
  var came: Bool { let t = down(); return t != nil && t != heard }
  /// Waits until the page has said that the last touch came.
  func arrive() { _ = until(10) { came } }
  /// The page speaks, and has run for half a second since the last touch came to it. A touch that has not come in 10 s
  /// never will, for one that did not land on the page: then a page that speaks is alive.
  func lives() -> Bool {
    let p = page(); guard p["silent"] as? Double ?? 9999 < 1500 else { return false }
    guard let t = (p["down"] as? Json)?["t"] as? Double, t != heard else { return Date().timeIntervalSince(touched) > 10 }
    return (p["said"] as? Double ?? 0) - t >= 500
  }
  func touch(_ x: Double, _ y: Double) { touching(); safari.coordinate(withNormalizedOffset: .zero).withOffset(CGVector(dx: x, dy: y)).tap() }
  /// With the keyboard up, Safari may slide the page. What the page calls 0 is then above what can be seen.
  func onScreen(_ b: Box) -> CGPoint { let s = Box(state()["seen"]); return CGPoint(x: (b.x + b.w / 2 - (s?.x ?? 0)) * zoom + shift.dx, y: (b.y + b.h / 2 - (s?.y ?? 0)) * zoom + shift.dy) }
  func press(_ b: Box) { let p = onScreen(b); touch(p.x, p.y) }
  func tap(_ b: Box) { touch((b.x + b.w / 2) * zoom + shift.dx, (b.y + b.h / 2) * zoom + shift.dy) }

  /// `first` is where the finger may go to learn where the page stands, from the top of the screen. It must be where nothing stands.
  func open(_ path: String, _ button: String, first: [Double] = [80, 95, 110, 60]) -> Bool {
    let old = page()["id"] as? String
    for _ in 1...3 {
      // The number tells this page from an old tab that Safari loads again: see server.mjs.
      let asked = "\(path)\(path.contains("?") ? "&" : "?")nr=\(Int(Date().timeIntervalSince1970 * 1000))"
      XCUIDevice.shared.system.open(URL(string: "http://\(env["HOST"] ?? "127.0.0.1"):4181/\(asked)")!)
      if until(30, { let p = page(); return p["id"] as? String != old && p["at"] as? String == "/\(asked)" && self.button(button) != nil }) { pause(1.5); return learn(first) }
      mark("\(path) did not come, once more"); shot("did-not-come")
    }
    result(false, "\(path) did not open"); return false
  }
  /// One touch on an empty place says where the page stands on the screen.
  func learn(_ first: [Double] = [80, 95, 110, 60]) -> Bool {
    // A phone that is turned has a margin at each side that is no page, and the page is not shown smaller.
    let right = safari.frame.width - (sideways ? 90 : 6)
    if sideways { zoom = 1 } else if let seen = Box(state()["seen"]), seen.w > 0 { zoom = safari.frame.width / seen.w }
    for y in sideways ? [200.0, 230.0, 170.0, 260.0] : first {
      let before = (page()["down"] as? Json)?["t"] as? Double
      touch(right, y); pause(0.6)
      if let d = page()["down"] as? Json, let dx = d["x"] as? Double, let dy = d["y"] as? Double, d["t"] as? Double != before { shift = CGVector(dx: right - dx * zoom, dy: y - dy * zoom); return true }
    }
    result(false, "no touch arrived on the page"); return false
  }
  /// What `alive` found when it said no: "FREEZES" or "is SILENT", with the numbers. Then `trouble` says it as the end of a line.
  var fault = "", frozen = false, waited = false
  var trouble: String { fault.isEmpty ? "" : ". The page \(fault)" }
  /// How much of a processor the busiest web process has used since this was asked last. It ends nothing.
  func busy() -> Double { ((try? JSONSerialization.jsonObject(with: ask("busy", wait: 45))) as? Json)?["percent"] as? Double ?? 0 }
  /// Does the page still run its script? After 4 silent seconds its process decides. Is it busy, then the page is frozen: the
  /// server keeps its stack and ends it. Is it idle, then the page is only slow: it may take as long as `patience`, and lives on.
  func alive(_ name: String) -> Bool {
    fault = ""; frozen = false; waited = false
    if lives() { if !came { mark("seen \(name): the last touch never came to the page") }; return true }
    let quiet = { self.page()["silent"] as? Double ?? 9999 }
    var hushed = false // Was it silent at all? A late touch alone is no silence, and an old gap must not count for it.
    let speaks = { if quiet() >= 1500 { hushed = true }; return self.lives() }
    let start = Date(); _ = busy() // From here on the processor time is counted.
    var spoke = until(4, speaks), use = busy()
    // A page that still speaks is not frozen, however busy it is: it is waited for, until its touch comes.
    while !spoke, use <= 50 || quiet() < 1500, Date().timeIntervalSince(start) < 4 + patience { spoke = until(2, speaks); use = busy() }
    if spoke {
      if !came { mark("seen \(name): the last touch never came to the page") }
      let gap = page()["gap"] as? Double ?? 0
      if hushed, gap >= 4000 {
        waited = use <= 50 // Only an idle silence is an excuse. A component that kept the page busy gets none.
        mark("seen \(name): the page was silent for \(String(format: "%.1f", gap / 1000)) s and goes on. Its process used \(String(format: "%.1f", use)) % of a processor")
        if waited { pause(1.5) } // What it has to catch up on comes now.
      }
      return true
    }
    frozen = use > 50
    let numbers = String(format: "its process uses %.1f %% of a processor", use)
    fault = frozen ? "FREEZES, \(numbers)" : "is SILENT for \(String(format: "%.0f", (page()["silent"] as? Double ?? 0) / 1000)) s, and \(numbers)"
    shot(frozen ? "frozen" : "silent"); ask(frozen ? "stack?end" : "stack", Data(name.filter { $0.isLetter || $0 == "-" }.utf8), wait: 60); pause(2)
    return false
  }
  func gap(_ b: Box, _ p: Box) -> String { String(format: "%.1f right of and %.1f under its button", p.x - b.x, p.y - b.y - b.h) }
  func below(_ b: Box, _ p: Box, by gap: Double = 4) -> Bool { abs(p.y - b.y - b.h - gap) < 1.5 }
  /// A panel stands whole in the window, in line with the start of its button. Where the window has no room for that,
  /// it is moved to the start by as much as it must, and no more.
  func inLine(_ b: Box, _ p: Box) -> Bool {
    guard let s = Box(state()["seen"]) else { return false }
    return abs(p.x - s.x - max(0, min(b.x - s.x, s.w - p.w))) < 1.5 && p.w <= s.w + 1
  }

  // MARK: the questions

  func testPackage() { ask(kit: "package") }
  func testTrial() { ask(kit: "trial") }

  func ask(kit: String) {
    continueAfterFailure = true
    safari.launch(); pause(3)
    guard open("?kit=\(kit)", "Left") else { return }
    shot("\(kit)-page")
    for n in ["Left", "Middle", "Right"] {
      guard let b = button(n), let empty = Box(state()["empty"]) else { result(false, "\(kit), \(n): no button"); continue }
      mark("\(kit): tap \(n)"); tap(b); let opened = until(4) { panel() != nil }; pause(0.8); shot("\(kit)-\(n)")
      guard alive("\(kit)-\(n)") else { result(false, "\(kit), \(n): a tap\(trouble)"); return }
      guard opened || waited, let p = panel() else { result(false, "\(kit), \(n): a tap opens nothing"); continue }
      let across = n == "Left" ? p.x - b.x : n == "Right" ? p.x + p.w - b.x - b.w : p.x + p.w / 2 - b.x - b.w / 2
      result(below(b, p) && abs(across) < 1.5, "\(kit), \(n): opens, \(gap(b, p))")
      tap(empty); result(until(4) { panel() == nil }, "\(kit), \(n): a tap outside closes it")
    }
    // The page's own last word, as a person reads it.
    _ = until(5) { !(state()["end"] as? String ?? "Not finished").hasPrefix("Not finished") }
    shot("\(kit)-last-word"); result((state()["end"] as? String ?? "").hasPrefix("Everything worked"), "\(kit), the page says: \(state()["end"] ?? "nothing")")

    if let b = button("Left") {
      tap(b); _ = until(4) { panel() != nil }; pause(0.8)
      if let c = Box(state()["box"]) { tap(c); pause(1); let on = alive("\(kit)-checkbox"); result(on && panel() != nil, "\(kit): a tap on a checkbox in the panel, and page and panel go on\(trouble)"); if !on { return } }
      tap(b); result(until(4) { panel() == nil }, "\(kit): a second tap on the button closes it")
      pause(0.8); tap(b); _ = until(4) { panel() != nil }; pause(0.8)
      let c = safari.coordinate(withNormalizedOffset: CGVector(dx: 0.95, dy: 0.45))
      let up = scrolled(kit, "the page", { [pageScroll()] }, again: { reopen(kit, b) }) { touching(); c.press(forDuration: 0.05, thenDragTo: c.withOffset(CGVector(dx: 0, dy: -60))) }
      shot("\(kit)-scrolled")
      if up { if let n = button("Left"), let p = panel() { result(below(n, p) && abs(p.x - n.x) < 1.5, "\(kit): after a scroll of \(state()["scroll"] ?? "?") it stays open, \(gap(n, p))") } else { result(false, "\(kit): a finger that scrolls closes it") } }
    }
    if open("?kit=\(kit)&v=field", "Left"), let b = button("Left") {
      tap(b); _ = until(4) { Box(state()["field"]) != nil }; pause(0.8)
      if let f = Box(state()["field"]) { tap(f); pause(2); shot("\(kit)-text-field"); let on = alive("\(kit)-text-field"); result(on && panel() != nil, "\(kit): a tap in a text field in the panel, and page and panel go on\(trouble)"); if !on { return } } else { result(false, "\(kit): no text field in the panel") }
    }
    if open("?kit=\(kit)&v=moves", "Left"), let b = button("Left") {
      tap(b); _ = until(4) { panel() != nil }; pause(2.5); shot("\(kit)-page-moved")
      if let n = button("Left"), let p = panel() {
        let said = "\(kit): the page moves by \(n.y - b.y), and the panel stands \(gap(n, p))"
        if kit == "trial" { mark("known \(said)") } else { result(n.y - b.y > 20 && below(n, p), said) } // The trial does not follow. The real one must.
      } else { result(false, "\(kit): the page moves, and the panel is gone") }
    }
  }

  /// The hover card and the tooltip. A finger opens neither, and its tap arrives. When the app opens one, it stands in its place.
  func testHover() {
    continueAfterFailure = true
    let words = ["The map": "card", "Save": "hint", "Words": "hint"]
    safari.launch(); pause(3)
    guard open("?show=hover", "Show the card") else { result(false, "card: its page did not open"); result(false, "hint: its page did not open"); return }
    shot("hover-page")
    for n in ["The map", "Save", "Words"] {
      let it = words[n]!
      guard let b = button(n) else { result(false, "\(it), \(n): not there"); continue }
      mark("\(it): tap \(n)"); tap(b); pause(2); shot("hover-tap-\(n)")
      guard alive("hover-\(n)") else { result(false, "\(it), \(n): a tap\(trouble)"); return }
      result(panel() == nil && state()["said"] as? String == "\(n): your tap arrived, and nothing opened.", "\(it), \(n): one tap arrives, and nothing opens. The page says: \(state()["said"] ?? "nothing")")
    }
    // Loaded again, so that the keyboard is gone.
    guard open("?show=hover&again", "Show the card"), let b = button("Show the card"), let w = button("Show the words"), let empty = Box(state()["empty"]) else { result(false, "card: its page did not open again"); return }
    tap(b); _ = until(4) { panel() != nil }; pause(1); shot("card-shown")
    if let n = button("The map"), let p = panel() { result(below(n, p, by: 8) && inLine(n, p), "card: the app opens it, \(gap(n, p))") } else { result(false, "card: the app opens it, and nothing comes") }
    let c = safari.coordinate(withNormalizedOffset: CGVector(dx: 0.95, dy: 0.45))
    let cardUp = scrolled("card", "the page", { [pageScroll()] }, again: { reopen("card", b) }) { touching(); c.press(forDuration: 0.05, thenDragTo: c.withOffset(CGVector(dx: 0, dy: -60))) }
    shot("card-scrolled")
    if cardUp { if let n = button("The map"), let p = panel() { result(below(n, p, by: 8) && inLine(n, p), "card: after a scroll of \(state()["scroll"] ?? "?") it stays open, \(gap(n, p))") } else { result(false, "card: a finger that scrolls closes it") } }
    if let e = Box(state()["empty"]) { tap(e); result(until(4) { panel() == nil }, "card: a tap outside closes it"); let on = alive("card"); if !on { result(false, "card\(trouble)") } }

    guard open("?show=hover&hint", "Show the words") else { result(false, "hint: its page did not open again"); return }
    tap(w); _ = until(4) { panel() != nil }; pause(1); shot("hint-shown")
    if let n = button("Save"), let p = panel() { result(abs(n.y - p.y - p.h - 6) < 1.5 && abs(p.x - max(0, n.x + n.w / 2 - p.w / 2)) < 1.5, "hint: the app opens it, \(String(format: "%.1f", n.y - p.y - p.h)) above its button") } else { result(false, "hint: the app opens it, and nothing comes") }
    tap(empty); result(until(4) { panel() == nil }, "hint: a tap outside closes it")
    pause(0.8); tap(w); _ = until(4) { panel() != nil }; pause(0.8)
    if scrolled("hint", "the page", { [pageScroll()] }, again: { reopen("hint", w) }, { touching(); c.press(forDuration: 0.05, thenDragTo: c.withOffset(CGVector(dx: 0, dy: -60))) }) {
      result(panel() == nil, "hint: a finger that scrolls closes it")
    }

    if open("?show=hover&v=moves", "Show the card"), let was = button("The map") {
      tap(b); _ = until(4) { panel() != nil }; pause(2.5); shot("card-page-moved")
      if let n = button("The map"), let p = panel() { result(n.y - was.y > 20 && below(n, p, by: 8) && inLine(n, p), "card: the page moves by \(n.y - was.y), and the card stands \(gap(n, p))") } else { result(false, "card: the page moves, and the card is gone") }
    }
  }

  // MARK: the Combobox, with the keyboard up

  /// How long the Combobox may take to open. The machine is sometimes so busy that a tap or a word of the page arrives ten
  /// seconds late. A page that is frozen is found by `alive`, and not by this.
  let patience = 20.0
  /// That long wait would hide a slow component. So the page says by its own clock how long it took from the finger to the
  /// open panel, and how much of that its script stood still. What is left is ours, and may be 2 seconds.
  func opening() -> (from: Double, ms: Double, paused: Double)? {
    guard let o = state()["opened"] as? Json, let f = o["from"] as? Double, let m = o["ms"] as? Double, let p = o["paused"] as? Double else { return nil }
    return (f, m, p)
  }
  func tooSlow(_ o: (from: Double, ms: Double, paused: Double)) -> Bool { o.ms - o.paused > 2000 }
  func words(_ o: (from: Double, ms: Double, paused: Double)) -> String { String(format: "%.0f ms from the tap to the open panel", o.ms) + (o.paused > 0 ? String(format: ", and for %.0f of them the page stood still", o.paused) : "") }
  /// There is no time. What did the page see, and how did its clocks end?
  func why(_ before: Double) -> String {
    let p = page(), s = p["state"] as? Json ?? [:], all = s["touches"] as? Double ?? 0
    return "It saw \(Int(all - before)) touches since, \(Int(all)) in all (\((s["clocks"] as? [String] ?? []).joined(separator: "; "))). \(p["refused"] ?? "?") of its messages were refused at first, \(p["lost"] ?? "?") never came"
  }
  /// Touches, waits until it is as `ok` says, and writes down how long the opening took.
  func opens(_ it: String, _ touch: () -> Void, _ ok: () -> Bool) -> Bool {
    let old = opening()?.from, touches = state()["touches"] as? Double ?? 0
    touch(); guard until(patience, ok) else { return false }
    guard until(patience, { opening().map { $0.from != old } ?? false }), let o = opening() else { result(false, "\(it): the page did not say how long it took to open. \(why(touches))"); return true }
    mark("seen \(it): \(words(o))")
    if tooSlow(o) { result(false, "\(it): opens TOO SLOWLY, \(words(o))") }
    return true
  }
  func pageScroll() -> Double { state()["scroll"] as? Double ?? 0 }
  /// What a scroll does is only asked when the finger has scrolled: iOS does not always take a drag for a scroll. Then the
  /// step is set up `again` and the finger drags once more. Scrolled neither time, the question was not asked. That is no
  /// pass, and its line begins with `scroll`, so it says nothing about the part. `at` is all that the finger could move.
  func scrolled(_ part: String, _ what: String, _ at: () -> [Double], again: () -> Bool, _ drag: () -> Void) -> Bool {
    for turn in 1...2 {
      if turn == 2 { mark("seen \(part): the finger did not scroll \(what), asked again"); if !again() { return false } }
      let was = at(); drag(); pause(1.5)
      if at() != was { return true }
      // A page that froze under the finger did not scroll either, and that is no fault of the finger.
      if !alive("\(part)-drag") { result(false, "\(part): a drag\(trouble)"); return false }
    }
    result(false, "scroll, \(part): the finger did not scroll \(what). The question was not asked")
    return false
  }
  /// A drag that was no scroll can leave a panel open, or close it as a press beside it does. So it is shut first.
  func shut() { if panel() != nil, let e = Box(state()["empty"]) { tap(e); _ = until(4) { panel() == nil } }; pause(0.8) }
  func reopen(_ part: String, _ b: Box) -> Bool {
    shut(); tap(b); let open = until(4) { panel() != nil }; pause(0.8)
    if !open { result(false, "\(part): it does not open again") }
    return open
  }
  func option(_ n: String) -> Box? { Box((state()["options"] as? Json)?[n]) }
  /// A new phone shows how to slide a finger over the keyboard, once, and takes no letters before it is sent away.
  func introduction() { let c = safari.buttons["Continue"]; if c.waitForExistence(timeout: 2) { mark("iOS explains its keyboard: away with it"); c.tap(); pause(1.5) } }
  func text(_ n: String) -> String { ((state()["buttons"] as? Json)?[n] as? Json)?["text"] as? String ?? "nothing" }
  var keyboard: Bool { safari.keyboards.count > 0 }
  /// Taps the keys, as a person does. Not `typeText`: on iOS 17.0 it refuses, although the field has the focus and the
  /// keyboard is up. A letter may come out as a capital.
  func type(_ word: String) -> Bool {
    for letter in word {
      let key = safari.keyboards.keys.matching(NSPredicate(format: "label ==[c] %@", String(letter))).firstMatch
      guard key.waitForExistence(timeout: 5) else { mark("the keyboard has no key \(letter)"); shot("no-key"); return false }
      key.tap(); pause(0.3)
    }
    return true
  }
  /// Stands the list beside its field, whole, in what the keyboard leaves of the page?
  func stands(_ n: String) -> (Bool, String) {
    guard let f = button(n), let p = panel(), let s = Box(state()["seen"]) else { return (false, "no list") }
    let under = p.y - f.y - f.h, over = f.y - p.y - p.h, beside = abs(under - 4) < 1.5 || abs(over - 4) < 1.5
    let whole = p.y >= s.y - 1 && p.y + p.h <= s.y + s.h + 1 && p.x >= s.x - 1 && p.x + p.w <= s.x + s.w + 1
    return (beside && whole && p.w >= f.w - 1, String(format: "%.1f %@ its field, %.0f high, and %.0f are left above the keyboard's edge", abs(under - 4) < abs(over - 4) ? under : over, abs(under - 4) < abs(over - 4) ? "under" : "above", p.h, s.y + s.h - p.y - p.h))
  }
  /// Tap the field, type, and tap the choice.
  func find(_ n: String, type: String, choose: String, _ where_: String) -> Bool {
    let it = "find, \(where_)"
    guard let f = button(n) else { result(false, "\(it): no field"); return false }
    mark("\(it): tap \(n)")
    let up = opens(it, { press(f) }) { keyboard && panel() != nil && (Box(state()["seen"])?.h ?? 9999) < 560 }; introduction(); pause(1.5); shot("find-\(where_)-tapped")
    guard alive("find-tap") else { result(false, "\(it): a tap\(trouble)"); return false }
    let a = stands(n); result(up && a.0, "\(it): a tap opens the list, the keyboard is \(keyboard ? "up" : "NOT up"), the list stands \(a.1)")
    guard keyboard else { return false }
    guard self.type(type) else { result(false, "\(it): the keys could not be tapped"); return false }
    let narrow = until(6) { option(choose) != nil && ((state()["options"] as? Json)?.count ?? 0) < 4 }; pause(1); shot("find-\(where_)-typed")
    guard alive("find-type") else { result(false, "\(it): typing\(trouble)"); return false }
    let b = stands(n); result(narrow && b.0, "\(it): typing \(type) leaves \(((state()["options"] as? Json)?.keys.sorted() ?? []).joined(separator: ", ")), the list stands \(b.1)")
    guard let o = option(choose) else { return false }
    press(o); let chosen = until(5) { panel() == nil && text(n) == choose }; pause(1); shot("find-\(where_)-chosen")
    guard alive("find-choose") else { result(false, "\(it): choosing\(trouble)"); return false }
    result(chosen, "\(it): a tap on \(choose) chooses it, and the field says \(text(n))")
    mark("seen \(it): after the choice the keyboard is \(keyboard ? "still up" : "gone"), the focus is in \(state()["focus"] as? String ?? "nothing")")
    return true
  }

  func testFind() {
    continueAfterFailure = true
    safari.launch(); pause(3)
    guard open("?show=find", "Country") else { result(false, "find: its page did not open"); return }
    shot("find-page")
    guard find("Country", type: "ger", choose: "Germany", "high on the page") else { return }
    guard open("?show=find&low", "City") else { result(false, "find: its page did not open again"); return }
    guard find("City", type: "bog", choose: "Bogotá", "low on the page") else { return }

    if open("?show=find&half", "Harbour"), let f = button("Harbour") {
      _ = opens("find, half chosen", { press(f) }) { keyboard && panel() != nil }; pause(1.5)
      // A finger moves the list, and chooses nothing.
      if panel() != nil {
        var was = 0.0
        func half() -> Bool {
          guard open("?show=find&half&again", "Harbour"), let f = button("Harbour") else { return false }
          let opened = opens("find, half chosen again", { press(f) }) { keyboard && panel() != nil }; pause(1.5)
          if !opened { result(false, "find: it does not open again") }
          return opened
        }
        // A list that stays while the page scrolls is our fault: so the page counts as moved too.
        let moved = scrolled("find", "the list", { [state()["list"] as? Double ?? 0, pageScroll()] }, again: half) {
          guard let o = panel() else { return }
          let p = onScreen(o), from = safari.coordinate(withNormalizedOffset: .zero).withOffset(CGVector(dx: p.x, dy: p.y + 30))
          was = state()["list"] as? Double ?? 0; touching(); from.press(forDuration: 0.05, thenDragTo: from.withOffset(CGVector(dx: 0, dy: -60)))
        }
        shot("find-list-moved")
        if moved { let now = state()["list"] as? Double ?? 0; result(now != was && panel() != nil && text("Harbour") == "Oslo", "find: a finger moves the list from \(was) to \(now), and chooses nothing") }
      } else { result(false, "find: no list to move") }
      _ = type("xx"); pause(1.5); shot("find-nothing-matches")
      let s = stands("Harbour"); result(s.0 && text("Harbour").lowercased() == "xx", "find: typed words that match nothing, and the panel stands \(s.1)")
      if let e = Box(state()["empty"]) { press(e); result(until(5) { panel() == nil && text("Harbour") == "Oslo" }, "find: a tap outside closes it, and the field says \(text("Harbour")) again") }
      _ = alive("find-half") ? () : result(false, "find\(trouble)")
    } else { result(false, "find: its page did not open a third time") }

    for place in ["dialog", "popover"] {
      guard open("?show=find&in=\(place)", "Open"), let b = button("Open") else { result(false, "find, in a \(place): its page did not open"); continue }
      guard opens("find, the \(place) itself", { press(b) }, { button("Country") != nil }) else { result(false, "find, in a \(place): it does not open"); continue }
      pause(1); _ = find("Country", type: "ger", choose: "Germany", "in a \(place)")
    }
  }

  /// Several choices: add one, and take one away with a tap on its button, with the keyboard up.
  func testFindSeveral() {
    continueAfterFailure = true
    let it = "several"
    let chips = { (self.state()["chips"] as? Json)?.keys.sorted().joined(separator: ", ") ?? "none" }
    safari.launch(); pause(3)
    guard open("?show=find&in=several", "Countries"), let f = button("Countries") else { result(false, "\(it): its page did not open"); return }
    let up = opens(it, { press(f) }) { keyboard && panel() != nil && (Box(state()["seen"])?.h ?? 9999) < 560 }; introduction(); pause(1.5); shot("several-tapped")
    guard alive("several-tap") else { result(false, "\(it): a tap\(trouble)"); return }
    let a = stands("Countries"); result(up && a.0, "\(it): a tap opens the list, the keyboard is \(keyboard ? "up" : "NOT up"), the list stands \(a.1)")
    guard keyboard, type("ger") else { result(false, "\(it): the keys could not be tapped"); return }
    guard until(6, { option("Germany") != nil && ((state()["options"] as? Json)?.count ?? 0) < 4 }) else { result(false, "\(it): typing does not find Germany"); return }
    pause(1); if let o = option("Germany") { press(o) }
    let added = until(5) { chips() == "Austria, Germany" }; pause(1); shot("several-added")
    let b = stands("Countries"); result(added && b.0 && text("Countries").isEmpty, "\(it): a tap chooses, the field holds \(chips()), the list stays open and stands \(b.1)")
    guard let cross = Box((state()["chips"] as? Json)?["Austria"]) else { result(false, "\(it): no button at Austria"); return }
    press(cross); let gone = until(5) { chips() == "Germany" }; pause(1); shot("several-removed")
    let c = stands("Countries"); result(gone && keyboard && c.0, "\(it): a tap on the button at Austria leaves \(chips()), the keyboard is \(keyboard ? "still up" : "GONE"), the list stands \(c.1)")
    result(alive("several") && (state()["end"] as? String ?? "").hasPrefix("Everything worked"), "\(it), the page says: \(state()["end"] ?? "nothing")\(trouble)")
  }

  /// A person in a row of details: text until it is tapped. The one tap must bring the field, its list and the keyboard.
  func testFindPeople() {
    continueAfterFailure = true
    let it = "people"
    let kind = { ((self.state()["buttons"] as? Json)?["Owner"] as? Json)?["kind"] as? String ?? "nothing" }
    // An item's words begin with the initials.
    let person = { (n: String) -> Box? in (self.state()["options"] as? Json)?.first { $0.key.contains(n) }.flatMap { Box($0.value) } }
    let up = { self.keyboard && self.panel() != nil && (Box(self.state()["seen"])?.h ?? 9999) < 560 }
    safari.launch(); pause(3)
    guard open("?show=find&in=people", "Owner"), let t = button("Owner"), kind() == "BUTTON" else { result(false, "\(it): its page did not open"); return }
    let came = opens(it, { press(t) }, up); introduction(); pause(1.5); shot("people-tapped")
    guard alive("people-tap") else { result(false, "\(it): a tap\(trouble)"); return }
    let a = stands("Owner"); result(came && a.0 && kind() == "INPUT", "\(it): a tap on the name makes it a field, the keyboard is \(keyboard ? "up" : "NOT up"), the list stands \(a.1)")
    guard keyboard, type("ada") else { result(false, "\(it): the keys could not be tapped"); return }
    guard until(6, { person("Ada Quill") != nil && ((state()["options"] as? Json)?.count ?? 0) < 3 }) else { result(false, "\(it): typing does not find Ada Quill"); return }
    pause(1); if let o = person("Ada Quill") { press(o) }
    let back = until(5) { kind() == "BUTTON" && panel() == nil && !keyboard }; pause(1); shot("people-chosen")
    result(back && text("Owner") == "Ada Quill", "\(it): a tap chooses, it is \(kind() == "BUTTON" ? "text" : "STILL a field") again and says \(text("Owner")), the keyboard is \(keyboard ? "STILL up" : "away")")
    guard let n = button("Owner") else { result(false, "\(it): the name is gone"); return }
    let again = opens("\(it), again", { press(n) }, up); pause(1); shot("people-again")
    if let e = Box(state()["empty"]), let s = Box(state()["seen"]), e.y + e.h / 2 < s.y + s.h { press(e) } else { touch(200, 100) }
    let left = until(5) { kind() == "BUTTON" && panel() == nil }; pause(1); shot("people-left")
    result(again && left && text("Owner") == "Ada Quill", "\(it): a second tap \(again ? "opens it again" : "does NOT open it"), a tap outside \(left ? "makes it text" : "LEAVES it a field"), and it says \(text("Owner"))")
    result(alive("people") && (state()["end"] as? String ?? "").hasPrefix("Everything worked"), "\(it), the page says: \(state()["end"] ?? "nothing")\(trouble)")
  }

  // MARK: the menu

  /// Opens a menu with one touch, and says where it stands.
  func menu(_ n: String, _ why: String) -> Bool {
    guard let b = button(n) else { result(false, "menu, \(why): no button \(n)"); return false }
    mark("menu, \(why): tap \(n)"); let opened = opens("menu, \(why)", { tap(b) }) { panel() != nil }; pause(1); shot("menu-\(why)")
    guard alive("menu-open") else { result(false, "menu, \(why): a tap\(trouble)"); return false }
    guard opened, let p = panel(), let now = button(n) else { result(false, "menu, \(why): a tap opens nothing"); return false }
    let across = n == "Cities" ? p.x + p.w - now.x - now.w : p.x - now.x
    // The long one opens on the side with more room, which can be above.
    let over = now.y - p.y - p.h, above = abs(over - 4) < 1.5
    result((below(now, p) || above) && abs(across) < 1.5, "menu, \(why): a tap opens it, \(above ? String(format: "%.1f above its button", over) : gap(now, p))")
    return true
  }
  func said(_ n: String) -> String { (state()["steps"] as? Json)?[n] as? String ?? "nothing" }
  /// A tap on the empty place closes the menu. A tap that a menu takes on the way closes it too, so the page says who got it.
  func tapBeside(_ why: String) {
    guard let e = Box(state()["empty"]) else { result(false, "menu\(why): no empty place"); return }
    let before = events().count
    tap(e); let closed = until(5) { panel() == nil && !fingers(before).isEmpty }
    result(closed && fingers(before) == ["empty"], "menu\(why): a tap outside closes it. The tap reached \(fingers(before) == ["empty"] ? "the empty place" : "something else: \(fingers(before).joined(separator: ", "))")")
  }
  func choose(_ n: String) -> Bool { guard let o = option(n) else { result(false, "menu: no \(n) in it"); return false }; tap(o); return true }

  func testMenu() {
    continueAfterFailure = true
    safari.launch(); pause(3)
    guard open("?show=menu", "Actions") else { result(false, "menu: its page did not open"); return }
    shot("menu-page")
    guard menu("Actions", "an action"), choose("Rename") else { return }
    _ = until(8) { said("Rename").contains("came") }; pause(1); shot("menu-chosen")
    guard alive("menu-choose") else { result(false, "menu: choosing\(trouble)"); return }
    result(panel() == nil && said("Rename") == "It worked: Rename came once.", "menu: a tap on Rename. The page says: \(said("Rename"))")

    guard menu("Actions", "a setting"), choose("Show done") else { return }
    pause(2); shot("menu-turned")
    guard alive("menu-turn") else { result(false, "menu: turning a setting\(trouble)"); return }
    result(panel() != nil && !said("Setting").contains("WRONG"), "menu: a tap on the switch item turns it, and the menu stays open")
    tapBeside("")
    _ = until(5) { said("Setting").contains("worked") }; result(said("Setting").hasPrefix("It worked"), "menu, the setting. The page says: \(said("Setting"))")

    guard menu("Actions", "a question"), option("Delete") != nil else { result(false, "menu: no Delete in it"); return }
    let asked = opens("menu, its dialog", { _ = choose("Delete") }) { button("Keep") != nil }; pause(1); shot("menu-asks")
    result(asked && panel() == nil, "menu: an item opens a dialog, and the menu is gone")
    if let k = button("Keep") { tap(k) }
    _ = until(8) { said("Delete").contains("came") }
    result(alive("menu-dialog") && said("Delete").hasPrefix("It worked"), "menu: the dialog is answered. The page says: \(said("Delete"))\(trouble)")

    guard menu("Cities", "a long one"), panel() != nil else { return }
    // A finger moves the list, and chooses nothing.
    var was = 0.0
    let moved = scrolled("menu", "the list", { [state()["list"] as? Double ?? 0, pageScroll()] }, again: { shut(); return menu("Cities", "a long one again") }) {
      guard let list = panel() else { return }
      let from = safari.coordinate(withNormalizedOffset: .zero).withOffset(CGVector(dx: list.x + list.w / 2 + shift.dx, dy: list.y + min(list.h, 300) * 0.7 + shift.dy))
      was = state()["list"] as? Double ?? 0; touching(); from.press(forDuration: 0.05, thenDragTo: from.withOffset(CGVector(dx: 0, dy: -100)))
    }
    shot("menu-list-moved")
    if moved { let now = state()["list"] as? Double ?? 0; result(now > was && panel() != nil && !said("City").contains("came"), "menu: a finger moves the list from \(was) to \(now), and chooses nothing") }
    // The next question needs the list open, and the drags may have closed it.
    else { shut(); guard menu("Cities", "after the drags") else { return } }
    if let p = panel(), let all = state()["options"] as? Json, let city = all.keys.sorted().first(where: { k in Box(all[k]).map { $0.y > p.y + 20 && $0.y + $0.h < p.y + p.h - 20 } ?? false }) {
      _ = choose(city); _ = until(8) { said("City").contains("came") }
      result(said("City") == "It worked: \(city) came once.", "menu: a tap on \(city) in the moved list. The page says: \(said("City"))")
    } else { result(false, "menu: no city can be seen") }
    result(alive("menu") && (state()["end"] as? String ?? "").hasPrefix("Everything worked"), "menu, the page says: \(state()["end"] ?? "nothing")\(trouble)")

    guard menu("Actions", "a second tap"), let b = button("Actions") else { return }
    tap(b); result(until(5) { panel() == nil }, "menu: a second tap on its button closes it"); pause(1); result(panel() == nil, "menu: and it stays closed")
    guard menu("Actions", "a scroll") else { return }
    let c = safari.coordinate(withNormalizedOffset: CGVector(dx: 0.95, dy: 0.35))
    let up = scrolled("menu", "the page", { [pageScroll()] }, again: { shut(); return menu("Actions", "a scroll again") }) { touching(); c.press(forDuration: 0.05, thenDragTo: c.withOffset(CGVector(dx: 0, dy: -60))) }
    shot("menu-scrolled")
    if up { if let n = button("Actions"), let p = panel() { result(below(n, p) && abs(p.x - n.x) < 1.5, "menu: after a scroll of \(state()["scroll"] ?? "?") it stays open, \(gap(n, p))") } else { result(false, "menu: a finger that scrolls closes it") } }
    _ = alive("menu-end") ? () : result(false, "menu\(trouble)")
  }

  // MARK: the Markdown editor

  /// Two touches in quick turn on the first word of the page.
  func twoTaps(_ w: Box) {
    let p = onScreen(w)
    touching(); safari.coordinate(withNormalizedOffset: .zero).withOffset(CGVector(dx: p.x, dy: p.y)).doubleTap()
    introduction()
  }
  /// The same on a text that nobody has touched yet. It decides nothing: it is written down, for the bare page and for ours.
  func untouched(_ page: String, _ name: String) {
    guard open(page, "word"), let w = button("word") else { mark("seen \(name): its page did not open"); return }
    twoTaps(w); _ = until(6) { said("chosen") == "Quayside" && keyboard }; pause(1); shot("\(name)-untouched")
    mark("seen \(name): two taps on a text nobody touched. Chosen: \(said("chosen")), focus: \(said("focus")), keyboard: \(keyboard)")
  }
  func events() -> [Json] { page()["events"] as? [Json] ?? [] }
  /// One press on a button, and whether it came to nothing: `pointerdown` and `pointerup` on it, and neither `mousedown`
  /// nor `click` a second later. Safari in the simulator does that sometimes to the first press after two taps (#516,
  /// #554). On a bare page it then lets a held click of the two taps out where the word is. Beside the editor it often
  /// lets out none at all.
  func pressCameToNothing(_ name: String, _ b: Box) -> Bool {
    let before = events().count
    func got(_ k: String) -> Json? { events().dropFirst(before).first { $0["k"] as? String == k && $0["b"] as? String == name } }
    press(b)
    guard until(patience, { got("pointerup") != nil }), let up = got("pointerup")?["t"] as? Double else { return false }
    // A second by the page's own clock, not by ours: on a slow machine its words come late.
    return until(patience, { (page()["said"] as? Double ?? 0) - up >= 1000 }) && got("mousedown") == nil && got("click") == nil
  }
  /// What came of a tap into the text, two taps on the word and, with `bold`, one press on Bold.
  struct Asked { var chose = false, wrote = false, words = "", pages = 0, pressed = 0 }
  /// What a person does: a tap into the text, and when the keyboard is up, two taps on the word, and then Bold. Safari
  /// sometimes takes no word, or lets that press come to nothing. Then all of it is asked again on a new page, at most three
  /// pages, and a line that begins with `again` says so. A fault of ours that does the same every time is wrong on all
  /// three. Never a second press on the same page: that would hide a button that eats its first press.
  func asks(_ page: String, _ name: String, bold: Bool, again: String = "again") -> Asked {
    var a = Asked()
    while a.pages < 3 {
      a.pages += 1; a.chose = false; a.wrote = false
      guard open(page, "word"), let w = button("word") else { a.words = "no word to touch"; break }
      press(w); _ = until(6) { said("focus") == "in the text" && keyboard }; introduction(); pause(1.5); shot("\(name)-tapped")
      let focused = said("focus"), up = keyboard
      guard let second = button("word") else { a.words = "after one tap the word is gone"; break }
      twoTaps(second); a.chose = until(6) { said("chosen") == "Quayside" && keyboard }; pause(1); shot("\(name)-chosen")
      a.words = "a tap into the text (focus \(focused), keyboard \(up)), then two taps choose a word. Chosen: \(said("chosen")), keyboard: \(keyboard)"
      var why = "two taps chose no word"
      if a.chose {
        guard bold, let tool = button("Bold") else { break }
        a.pressed += 1
        let nothing = pressCameToNothing("Bold", tool)
        a.wrote = until(6) { said("value").contains("**Quayside**") }; pause(1.5)
        if a.wrote || !nothing { break }
        why = "the press on Bold gave it no click"
      }
      if a.pages < 3 {
        // A page that has frozen is not left behind as one that took no word.
        guard alive("\(name)-again") else { a.chose = false; a.words = "asked on page \(a.pages)\(trouble)"; break }
        shot("\(name)-again"); mark("\(again) \(name): \(why), so it is asked on a new page, page \(a.pages + 1) of 3")
      }
    }
    return a
  }

  /// A press on a tool must leave the selection, the focus and the keyboard in the text.
  func testEditor() {
    continueAfterFailure = true
    safari.launch(); pause(3)
    // The control first: a text box with none of our code. A wrong answer there is the check's own fault, not the editor's.
    untouched("bare-words.html", "bare text")
    let control = asks("bare-words.html?again", "bare-text", bold: false)
    result(control.chose, "control, a bare text box: \(control.words)")
    untouched("?show=editor", "editor")
    /// Touches a tool, and asks what became of the text, the selection and the keyboard.
    func tool(_ n: String, _ why: String, writes: String, keeps: Bool, pressed: Bool = false) {
      if !pressed {
        guard let b = button(n) else { result(false, "editor, \(why): no \(n)"); return }
        mark("editor, \(why): tap \(n)"); press(b)
      }
      let came = until(6) { said("value").contains(writes) }; pause(1.5); shot("editor-\(why)")
      guard alive("editor-tool") else { result(false, "editor, \(why): a tap\(trouble)"); return }
      result(came, "editor, \(why): \(n) writes it. The text is \(said("value"))")
      result(said("focus") == "in the text" && (!keeps || said("chosen") == "Quayside") && keyboard, "editor, \(why): after \(n) the focus is \(said("focus")), chosen: \(said("chosen")), keyboard: \(keyboard)")
    }
    // A wrong answer here does not hide the others: without a chosen word only Bold has nothing to ask.
    let first = asks("?show=editor&tools", "editor", bold: true)
    let chosen = first.chose
    result(chosen, "editor, rich: \(first.words)")
    if chosen { tool("Bold", "rich", writes: "**Quayside**", keeps: true, pressed: true) } else { mark("seen editor: no word is chosen, so Bold is not asked") }
    guard let md = button("Markdown (MD)") else { result(false, "editor: no MD"); return }
    mark("editor: tap MD"); press(md); let plain = until(6) { said("mode") == "markdown" }; pause(1.5); shot("editor-markdown")
    result(plain && said("focus") == "in the text" && keyboard, "editor: MD shows the Markdown, the focus is \(said("focus")), keyboard: \(keyboard)")
    tool("Bulleted list", "markdown", writes: chosen ? "- **Quayside**" : "- Quayside", keeps: false)
    guard let insert = button("Insert") else { result(false, "editor: no Insert"); return }
    mark("editor: tap Insert"); press(insert); let menu = until(6) { option("Quote") != nil }; pause(1); shot("editor-insert")
    guard menu, let quote = option("Quote") else { result(false, "editor: Insert opens no menu"); return }
    press(quote); let quoted = until(6) { said("value").contains("> ") }; pause(1.5); shot("editor-quoted")
    result(quoted && said("focus") == "in the text", "editor: Quote from Insert writes it, and the focus is \(said("focus")). The text is \(said("value"))")
    mark("seen editor: after a choice from Insert the keyboard is \(keyboard ? "up" : "DOWN")")
    guard let preview = button("Preview") else { result(false, "editor: no Preview"); return }
    mark("editor: tap Preview"); press(preview); let shown = until(6) { said("mode") == "preview" }; pause(1); shot("editor-preview")
    result(shown, "editor: Preview shows the preview, mode: \(said("mode"))")
    if let again = button("Preview") { press(again); result(until(6) { said("mode") == "markdown" }, "editor: and a second tap brings the text back") }
    result(alive("editor-end"), "editor: the page is alive at the end\(trouble)")
  }

  // MARK: the toasts

  func testToast() {
    continueAfterFailure = true
    safari.launch(); pause(3)
    guard open("?show=toast", "Open"), let start = button("Open") else { result(false, "toast: its page did not open"); return }
    shot("toast-page")
    mark("toast, over a dialog: tap Open"); tap(start)
    guard until(patience, { button("Move the boat") != nil }), let move = button("Move the boat") else { result(false, "toast: the dialog did not open"); return }
    pause(1); tap(move)
    guard until(patience, { button("Undo Moved") != nil }) else { result(false, "toast, over a dialog: nothing comes"); return }
    pause(1); shot("toast-over-a-dialog")
    if let u = button("Undo Moved") { tap(u) }
    _ = until(8) { said("Dialog").contains("came") }; pause(1)
    guard alive("toast-undo") else { result(false, "toast, over a dialog: a tap on Undo\(trouble)"); return }
    result(said("Dialog").hasPrefix("It worked") && button("Moved") == nil, "toast, over a dialog: a tap on Undo. The page says: \(said("Dialog"))")
    if let d = button("Done") { tap(d) }
    result(until(8) { button("Done") == nil }, "toast: the dialog closes after it"); pause(1)

    if let one = button("Send one") { tap(one) }
    guard until(patience, { button("Single") != nil }) else { result(false, "toast, a swipe: nothing comes"); return }
    pause(1)
    if let s = button("Single") {
      let from = safari.coordinate(withNormalizedOffset: .zero).withOffset(CGVector(dx: s.x + 60 + shift.dx, dy: s.y + s.h / 2 + shift.dy))
      touching(); from.press(forDuration: 0.05, thenDragTo: from.withOffset(CGVector(dx: 180, dy: 0)))
    }
    let away = until(8) { button("Single") == nil }; pause(1); shot("toast-swiped")
    result(alive("toast-swipe") && away && said("Swipe").hasPrefix("It worked"), "toast: a finger pushes it to the right. The page says: \(said("Swipe"))\(trouble)")

    if let four = button("Send four") { tap(four) }
    guard until(patience, { button("Third") != nil }) else { result(false, "toast, a pile: nothing comes"); return }
    pause(1.5); shot("toast-pile")
    guard let first = button("First"), let front = button("Third"), let failure = button("Failure") else { result(false, "toast, a pile: not all are there"); return }
    result(front.y - first.y > 4 && front.y - first.y < 40 && failure.y + failure.h < first.y, String(format: "toast, a pile: the oldest shows %.0f of its edge, and the failure stands whole, %.0f above it", front.y - first.y, first.y - failure.y - failure.h))
    touch(front.x + 80 + shift.dx, front.y + front.h / 2 + shift.dy)
    let list = until(5) { if let a = button("First"), let b = button("Second"), let c = button("Third") { return a.y + a.h < b.y && b.y + b.h < c.y } else { return false } }; pause(1); shot("toast-pile-open")
    guard alive("toast-pile") else { result(false, "toast, a pile: a tap\(trouble)"); return }
    result(list, "toast, a pile: a tap opens it, and each stands above the next")
    if let e = Box(state()["empty"]) { tap(e) }
    result(until(5) { if let a = button("First"), let c = button("Third") { return c.y - a.y < 40 } else { return false } }, "toast, a pile: a tap beside it closes it"); pause(1)
    result(alive("toast") && (state()["end"] as? String ?? "").hasPrefix("Everything worked"), "toast, the page says: \(state()["end"] ?? "nothing")\(trouble)")
  }

  /// Is the whole dialog in what can be seen of the page, and in the middle of it?
  func inTheMiddle() -> (Bool, String) {
    guard let w = button("Window"), let s = Box(state()["seen"]) else { return (false, "no dialog") }
    let above = w.y - s.y, under = s.y + s.h - w.y - w.h
    return (above >= -1 && under >= -1 && abs(above - under) < 3, String(format: "%.0f under the upper edge and %.0f above the lower one", above, under))
  }
  /// A finger pushes up by 160, from here.
  func push(_ x: Double, _ y: Double) { let c = safari.coordinate(withNormalizedOffset: .zero).withOffset(CGVector(dx: x, dy: y)); touching(); c.press(forDuration: 0.05, thenDragTo: c.withOffset(CGVector(dx: 0, dy: -160))); pause(1.5) }

  /// The dialog: a text field in it with the keyboard up, a press beside it, the page behind, a list in a large one, and an app
  /// that goes elsewhere on the page and closes it.
  func testDialog() {
    continueAfterFailure = true
    safari.launch(); pause(3)
    guard open("?show=dialog", "Rename"), let rename = button("Rename") else { result(false, "dialog: its page did not open"); return }
    shot("dialog-page")
    guard opens("dialog, a field", { tap(rename) }, { button("Name") != nil }) else { result(false, "dialog, a field: a tap opens nothing"); return }
    pause(1.5); shot("dialog-open")
    guard alive("dialog-open") else { result(false, "dialog: a tap that opens it\(trouble)"); return }
    // The first field has the focus from the start, so iOS may show its keyboard at once.
    // The page can hear of it seconds later on a slow phone, and only then the dialog moves up. A finger sent to where the field
    // was before that lands beside the dialog, and closes it.
    let covered = { (Box(self.state()["seen"])?.h ?? 9999) < 560 }
    let up = keyboard, heard = !up || until(patience, covered); pause(1)
    let a = inTheMiddle(); result(a.0 && heard, "dialog: a tap opens it, \(a.1), and the keyboard is \(up ? "up" : "not up")\(heard ? "" : ", but the page never heard of it")")
    if let f = button("Name") { press(f) }
    pause(1); mark("seen dialog, a field, the tap in it: \(state()["said"] ?? "nothing")")
    _ = until(patience) { keyboard && covered() }; introduction(); pause(2); shot("dialog-keyboard")
    guard alive("dialog-field") else { result(false, "dialog, a field: a tap in it\(trouble)"); return }
    let b = inTheMiddle(); result(keyboard && b.0, "dialog, a field: the keyboard is \(keyboard ? "up" : "NOT up"), and the dialog stands \(b.1)")
    _ = type("s"); pause(1); let c = inTheMiddle(); shot("dialog-typed")
    mark("seen dialog, a field, the letter: \(letter())")
    result(text("Name").lowercased() == "s" && c.0, "dialog, a field: a letter arrives, and the dialog stands \(c.1)")
    if let s = button("Save") { press(s) }
    _ = until(8) { !said("Field").hasPrefix("Tap") }; pause(1); shot("dialog-saved")
    guard alive("dialog-save") else { result(false, "dialog, a field: Save\(trouble)"); return }
    result(said("Field").hasPrefix("It worked") && button("Window") == nil, "dialog, a field: one tap on Save above the keyboard. The page says: \(said("Field"))")

    // Loaded again, so that the keyboard is gone and the page stands at its top.
    guard open("?show=dialog&again", "Look"), let look = button("Look") else { result(false, "dialog: its page did not open again"); return }
    tap(look); guard until(patience, { button("Window") != nil }), let behind = button("Behind") else { result(false, "dialog, beside it: a tap opens nothing"); return }
    pause(1.5)
    // Between the dialog and the lower edge of what is seen. Lower lies Safari's own bar, and a finger there proves nothing.
    guard let win = button("Window"), let seen = Box(state()["seen"]) else { result(false, "dialog, beside it: no dialog"); return }
    let at = (win.y + win.h + seen.y + seen.h) / 2, x = behind.x + 40 + shift.dx, y = at + shift.dy
    result(at > behind.y + 5 && at < behind.y + behind.h - 5, "dialog, beside it: the finger goes down \(Int(at - win.y - win.h)) under the dialog, over a button of the page, \(Int(seen.y + seen.h - at)) above the edge")
    push(x, y); shot("dialog-pushed"); mark("seen dialog, beside it: \(state()["said"] ?? "nothing")")
    let felt = state()["said"] as? String ?? ""; result(felt.hasPrefix("pointerdown") && felt.contains("on DIALOG"), "dialog, beside it: the page has felt the finger")
    guard alive("dialog-push") else { result(false, "dialog, beside it: a finger\(trouble)"); return }
    result(state()["scroll"] as? Double == 0 && button("Behind")?.y == behind.y, "dialog, beside it: a finger pushes the page behind, and it moves by \(state()["scroll"] ?? "?")")
    if let w = button("Window") { push(w.x + w.w / 2 + shift.dx, w.y + w.h / 2 + shift.dy) }
    result(state()["scroll"] as? Double == 0 && button("Window") != nil, "dialog: a finger pushes the dialog itself, and the page behind moves by \(state()["scroll"] ?? "?")")
    touch(x, y); _ = until(8) { !said("Beside").hasPrefix("Tap") }; pause(1); shot("dialog-closed"); mark("seen dialog, beside it, a tap: \(state()["said"] ?? "nothing")")
    guard alive("dialog-beside") else { result(false, "dialog, beside it: a tap\(trouble)"); return }
    result(said("Beside").hasPrefix("It worked") && button("Window") == nil, "dialog, beside it: a tap closes it, and goes no further. The page says: \(said("Beside"))")

    guard let list = button("List") else { result(false, "dialog, a large one: no button"); return }
    tap(list); guard until(patience, { button("Boat 1") != nil }), let first = button("Boat 1"), let w = button("Window") else { result(false, "dialog, a large one: a tap opens nothing"); return }
    pause(1.5); shot("dialog-large")
    let d = inTheMiddle(); result(d.0 && w.h > (Box(state()["seen"])?.h ?? 0) * 0.7, "dialog, a large one: a tap opens it, \(Int(w.h)) high, \(d.1)")
    // The dialog is no panel of the page's, so it is set up again by what it shows.
    func again() -> Bool {
      if button("Window") != nil { return true }
      tap(list); let open = until(patience) { button("Boat 1") != nil }; pause(1.5)
      if !open { result(false, "dialog, a large one: it does not open again") }
      return open
    }
    let foot = button("Foot")?.y
    let pushed = scrolled("dialog", "the list", { [button("Boat 1")?.y ?? first.y, pageScroll()] }, again: again) { push(w.x + w.w / 2 + shift.dx, w.y + w.h * 0.6 + shift.dy) }
    shot("dialog-list-pushed")
    if pushed { result((button("Boat 1")?.y ?? 9999) < first.y - 80 && state()["scroll"] as? Double == 0, "dialog, a large one: a finger moves the list by \(Int(first.y - (button("Boat 1")?.y ?? first.y))), and the page behind by \(state()["scroll"] ?? "?")") }
    if pushed { result(foot != nil && button("Foot")?.y == foot, "dialog, a large one: its footer stays where it was") }
    // The cross has no words, so its name here is empty.
    if let cross = button("") { tap(cross) } else { result(false, "dialog, a large one: no cross") }
    _ = until(8) { !said("Large").hasPrefix("Tap") }; pause(1); shot("dialog-large-closed")
    result(alive("dialog-large") && said("Large").hasPrefix("It worked") && button("Window") == nil, "dialog, a large one: a tap on the cross closes it. The page says: \(said("Large"))\(trouble)")

    guard open("?show=dialog&jump", "Jump"), let jump = button("Jump") else { result(false, "dialog: its page did not open a third time"); return }
    tap(jump); guard until(patience, { button("Boat") != nil }) else { result(false, "dialog, the app goes on: a tap opens nothing"); return }
    if keyboard { _ = until(patience, covered) }; pause(1.5)
    if let f = button("Boat") { press(f) }
    _ = until(patience) { keyboard && covered() }; pause(1.5)
    // Its own ground, 8 under its upper edge, while the keyboard holds it up. That is not beside it.
    if var ground = button("Window") { ground.h = 16; press(ground) } else { result(false, "dialog, the app goes on: the tap in its field closed it"); return }
    pause(1.5); shot("dialog-ground"); mark("seen dialog, its own ground: \(state()["said"] ?? "nothing")")
    guard alive("dialog-ground") else { result(false, "dialog, its own ground: a tap\(trouble)"); return }
    result(button("Window") != nil, "dialog, its own ground: a tap there with the keyboard up leaves it open")
    if let f = button("Boat") { press(f) }
    _ = until(patience) { keyboard && covered() }; pause(1.5); let on = keyboard
    if let go = button("Go") { press(go) }
    _ = until(8) { !said("Jump").hasPrefix("Tap") }; pause(1); shot("dialog-jumped")
    result(alive("dialog-jump") && said("Jump").hasPrefix("It worked") && button("Window") == nil, "dialog, the app goes on with the keyboard \(on ? "up" : "not up"). The page says: \(said("Jump"))\(trouble)")
  }

  // MARK: a section of the shell's folded navigation

  /// Its icon opens a small panel beside it. The page is 720 wide, because an upright phone never folds the navigation.
  func testSection() {
    continueAfterFailure = true
    safari.launch(); pause(3)
    guard open("?show=section", "Berths") else { result(false, "section: its page did not open"); return }
    shot("section-page")
    func opened(_ n: String, _ why: String) -> Bool {
      guard let b = button(n) else { result(false, "section, \(why): no icon of \(n)"); return false }
      mark("section, \(why): tap \(n)"); let came = opens("section, \(why)", { tap(b) }) { panel() != nil }; pause(1); shot("section-\(why)")
      guard alive("section-open") else { result(false, "section, \(why): a tap\(trouble)"); return false }
      guard came, let p = panel(), let now = button(n) else { result(false, "section, \(why): a tap opens nothing"); return false }
      let right = p.x - now.x - now.w, down = p.y - now.y
      result(right > 4 && right < 24 && abs(down) < 1.5, String(format: "section, %@: a tap opens it, %.1f right of its icon and %.1f under the icon's top", why, right, down))
      return true
    }
    guard opened("Berths", "a place") else { return }
    guard let place = option("South quay") else { result(false, "section: no South quay in it"); return }
    tap(place); _ = until(8) { said("Place").contains("came") }; pause(1); shot("section-arrived")
    guard alive("section-place") else { result(false, "section: a tap on a place\(trouble)"); return }
    result(panel() == nil && said("Place") == "It worked: South quay came once.", "section: a tap on a place in it. The page says: \(said("Place"))")

    if opened("Repairs", "beside"), let e = Box(state()["empty"]) {
      tap(e); result(until(5) { panel() == nil }, "section: a tap outside closes it"); pause(1)
      result(alive("section-beside") && said("Beside").hasPrefix("It worked"), "section, a tap outside. The page says: \(said("Beside"))\(trouble)")
    }
    if opened("Berths", "twice"), let b = button("Berths") { tap(b); result(until(5) { panel() == nil }, "section: a second tap on the icon closes it"); pause(1) }
    if opened("Berths", "the other"), let r = button("Repairs") {
      tap(r); let other = until(5) { option("Planned") != nil && option("South quay") == nil }; pause(1); shot("section-other")
      result(other && panel() != nil, "section: a tap on another icon closes it and opens that one")
    }
    result(alive("section") && (state()["end"] as? String ?? "").hasPrefix("Everything worked"), "section, the page says: \(state()["end"] ?? "nothing")\(trouble)")
  }

  // MARK: the shell's top frame

  /// "More" and a section open a small panel under their names. The page is 720 wide, because an upright phone has the drawer.
  func testTop() {
    continueAfterFailure = true
    safari.launch(); pause(3)
    // The page is drawn small, and its row of places is at the top: the first finger goes lower, where nothing stands.
    guard open("?show=top", "More", first: [150, 165, 135, 180]) else { result(false, "top: its page did not open"); return }
    // On a slow machine the first touch comes late, and then there are two of them. None may have reached anything.
    result(until(5) { !fingers(0).isEmpty } && fingers(0).allSatisfy { $0 == "nothing" } && panel() == nil, "top: the first finger, which finds the page, touches nothing. It reached \(fingers(0).joined(separator: ", "))")
    shot("top-page")
    func opened(_ n: String, _ why: String) -> Bool {
      guard let b = button(n) else { result(false, "top, \(why): no \(n) in the row"); return false }
      mark("top, \(why): tap \(n)"); let came = opens("top, \(why)", { tap(b) }) { panel() != nil }; pause(1); shot("top-\(why)")
      guard alive("top-open") else { result(false, "top, \(why): a tap\(trouble)"); return false }
      guard came, let p = panel(), let now = button(n) else { result(false, "top, \(why): a tap opens nothing"); return false }
      let down = p.y - now.y - now.h
      result(down > 0 && down < 16, String(format: "top, %@: a tap opens it, %.1f under its button", why, down))
      return true
    }
    guard opened("More", "a place") else { return }
    guard let place = option("Reports") else { result(false, "top: no Reports behind More"); return }
    tap(place); _ = until(8) { said("Place").contains("came") }; pause(1); shot("top-arrived")
    guard alive("top-place") else { result(false, "top: a tap on a place\(trouble)"); return }
    result(panel() == nil && said("Place") == "It worked: Reports came once.", "top: a tap on a place behind More. The page says: \(said("Place"))")

    if opened("More", "beside"), let e = Box(state()["empty"]) {
      tap(e); result(until(5) { panel() == nil }, "top: a tap outside closes More"); pause(1)
      result(alive("top-beside") && said("Beside").hasPrefix("It worked"), "top, a tap outside. The page says: \(said("Beside"))\(trouble)")
    }
    if opened("More", "twice"), let b = button("More") { tap(b); result(until(5) { panel() == nil }, "top: a second tap on More closes it"); pause(1) }
    if opened("Berths", "a section"), let place = option("South quay") {
      tap(place); _ = until(8) { said("Section").contains("came") }; pause(1); shot("top-section-arrived")
      result(alive("top-section") && panel() == nil && said("Section") == "It worked: South quay came once.", "top: a tap on a place in a section. The page says: \(said("Section"))\(trouble)")
    }
    result(alive("top") && (state()["end"] as? String ?? "").hasPrefix("Everything worked"), "top, the page says: \(state()["end"] ?? "nothing")\(trouble)")
  }

  // MARK: the shell's navigation on a phone

  func testDrawer() {
    continueAfterFailure = true
    safari.launch(); pause(3)
    guard open("?show=drawer", "Menu") else { result(false, "drawer: its page did not open"); return }
    shot("drawer-page")
    let closed = { self.button("Close") == nil }, focus = { self.state()["focus"] as? String ?? "nothing" }, scroll = { self.state()["scroll"] as? Double ?? -1 }
    let drawer = { (why: String) -> Bool in
      guard let m = self.button("Menu"), self.opens("drawer, \(why)", { self.tap(m) }, { !closed() }) else { self.result(false, "drawer, \(why): it does not open"); return false }
      self.pause(1); self.shot("drawer-open")
      if !self.alive("drawer-open") { self.result(false, "drawer, \(why): opening it\(self.trouble)"); return false }
      return true
    }
    let drag = { (x: Double, y: Double) in
      let from = self.safari.coordinate(withNormalizedOffset: .zero).withOffset(CGVector(dx: x + self.shift.dx, dy: y + self.shift.dy))
      self.touching(); from.press(forDuration: 0.05, thenDragTo: from.withOffset(CGVector(dx: 0, dy: -160))); self.pause(1.5)
    }

    guard let under = button("Under"), drawer("a first time"), let tides = button("Tides") else { return }
    result(tides.x >= 0 && tides.x < 30 && tides.h >= 44, String(format: "drawer: it stands at the left, and a place is %.0f high", tides.h))
    drag(under.x + under.w / 2, under.y); drag(tides.x + 60, tides.y + 100); shot("drawer-dragged")
    result(!closed() && scroll() == 0, "drawer: a finger that moves on it and beside it does not scroll the page. It stands at \(scroll())")
    tap(under)
    result(until(8, closed), "drawer: a tap beside it closes it"); pause(1.2); shot("drawer-closed")
    guard alive("drawer-beside") else { result(false, "drawer: a tap beside it\(trouble)"); return }
    result(said("Beside").hasPrefix("It worked"), "drawer, beside it. The page says: \(said("Beside"))")
    result(focus() == "Menu", "drawer: then the focus is on the menu button. It is on: \(focus())")

    // The next two questions are about a scrolled page.
    if scrolled("drawer", "the page", { [pageScroll()] }, again: { true }, { drag(under.x, 500) }) {
      let y = scroll()
      result(y > 0 && (button("Menu")?.y ?? -1) >= 0, "drawer: the page scrolls again, to \(y), and the menu button is still in sight")
      guard drawer("a scrolled page"), let x = button("Close") else { return }
      tap(x); result(until(8, closed) && scroll() == y, "drawer: its close button closes it, and the page has not moved"); pause(1)
    }

    guard drawer("a place"), let place = button("Tides") else { return }
    tap(place); _ = until(8) { said("Place").contains("came") }; pause(1)
    guard alive("drawer-place") else { result(false, "drawer: a tap on a place\(trouble)"); return }
    result(closed() && said("Place").hasPrefix("It worked"), "drawer, a place. The page says: \(said("Place"))")

    guard drawer("a toast"), let move = button("Move the boat") else { return }
    tap(move)
    guard until(patience, { button("Undo") != nil }) else { result(false, "drawer: no toast comes over it"); return }
    pause(1); shot("drawer-toast"); if let u = button("Undo") { tap(u) }
    _ = until(8) { said("Toast").contains("came") }
    result(alive("drawer-toast") && said("Toast").hasPrefix("It worked"), "drawer, a toast over it. The page says: \(said("Toast"))\(trouble)")
    if let x = button("Close") { tap(x) }
    _ = until(8, closed); pause(1)

    guard let more = button("More"), opens("drawer, More actions", { tap(more) }, { button("Print") != nil }) else { result(false, "drawer: More actions does not open"); return }
    pause(1); shot("drawer-actions"); if let p = button("Print") { tap(p) }
    _ = until(8) { said("Actions").contains("came") }
    result(alive("drawer-actions") && said("Actions").hasPrefix("It worked"), "drawer, More actions. The page says: \(said("Actions"))\(trouble)")
    result(alive("drawer") && (state()["end"] as? String ?? "").hasPrefix("Everything worked"), "drawer, the page says: \(state()["end"] ?? "nothing")\(trouble)")
  }

  /// Can this check see the faults it is for, and only those? A list that opens three seconds late must be too slow, also when
  /// the page's first messages about it are lost. A page that sleeps is not frozen, and one that turns in a circle is.
  /// On iOS 18.2 a bare page with `popovertarget` freezes, and one without does not.
  func testTheFaultItself() {
    continueAfterFailure = true
    safari.launch(); pause(3)
    if open("?show=find&v=slow", "Country"), let f = button("Country") {
      press(f); _ = until(patience) { opening() != nil }; shot("planted")
      if let o = opening() { result(tooSlow(o), "planted, a list that opens 3 seconds late, and three lost messages: \(words(o)). It must be too slow, or this check is blind") } else { result(false, "planted, a list that opens 3 seconds late, and three lost messages: the page says nothing. \(why(0))") }
    }
    if open("bare-own.html?v=quiet", "start"), let b = button("start") {
      tap(b); arrive(); pause(2); let on = alive("planted-sleep"), gap = page()["gap"] as? Double ?? 0
      result(on && waited && gap > 8000, "planted, a page that sleeps for 9 seconds: it was silent for \(Int(gap)) ms, and it is \(on ? "slow, not frozen" : "called dead")\(trouble)")
    }
    for (path, how) in [("bare-own.html", "its own click"), ("bare-target.html", "popovertarget")] {
      guard open(path, "start"), let b = button("start") else { continue }
      tap(b); arrive(); guard until(4, { Box(state()["field"]) != nil }), let f = Box(state()["field"]) else { result(false, "bare page, \(how): does not open"); continue }
      pause(0.5); tap(f); arrive(); pause(2)
      let on = alive("bare-\(how)"), said = "bare page opened by \(how): a tap in its text field, and the page \(on ? "goes on" : fault)"
      if how == "popovertarget" { env["IOS"] == "18.2" ? result(frozen, said + ". On 18.2 it must freeze, or this check is blind") : mark("seen \(said)") } else { result(on, said) }
    }
    // On the editor's page, after two taps: a fault of ours is wrong also where a question is asked on three pages.
    for (plant, what) in [("deaf", "a Bold that gets its click and does nothing"), ("first", "a Bold that eats its first press")] {
      let a = asks("?show=editor&tools&v=\(plant)", "planted-\(plant)", bold: true, again: "seen planted, again")
      result(a.pressed > 0 && !a.wrote, "planted, \(what): \(a.pressed == 0 ? "Bold was never pressed" : a.wrote ? "it wrote" : "it wrote nothing"), pages asked: \(a.pages), Bold pressed on \(a.pressed). It must write nothing, or this check is blind")
    }
    // Last, because its process must be ended.
    if open("bare-own.html?v=loop", "start"), let b = button("start") {
      tap(b); arrive(); pause(2); _ = alive("planted-circle")
      result(frozen, "planted, a page that turns in a circle\(trouble.isEmpty ? ": it goes on" : trouble). It must freeze, or this check is blind")
    }
  }
}

// MARK: - the iPhone pass: what a finger should try on the pieces that were merged (#582)

/// Each begins with `testZ`, so that they run after all the others: if the time ends, the older questions are answered.
extension PhoneCheck {
  /// No time left for a question is no pass, and it is said. The line begins with `time`, so it says nothing about the part.
  /// The step "Press it" of the workflow has 60 minutes: this leaves ten for the question that runs and for the end.
  func late(_ what: String, _ minutes: Double = 50) -> Bool {
    if Date().timeIntervalSince(PhoneCheck.began) < minutes * 60 { return false }
    result(false, "time, \(what): not asked, the run has no time left")
    return true
  }
  /// Safari is started once: each page is opened by its address. A start at every question takes a minute of the run's time.
  func start() {
    continueAfterFailure = true
    if safari.state != .runningForeground { safari.launch(); pause(3) }
  }
  /// A small picture of the screen, written into the diary in pieces of base64. The run's files cannot be fetched from
  /// everywhere, and its log can. Only where a line has failed, or the tool sees nothing.
  func look(_ name: String) {
    let whole = XCUIScreen.main.screenshot().image
    let format = UIGraphicsImageRendererFormat(); format.scale = 1
    let small = UIGraphicsImageRenderer(size: whole.size, format: format).jpegData(withCompressionQuality: 0.3) { _ in whole.draw(in: CGRect(origin: .zero, size: whole.size)) }
    let text = Array(small.base64EncodedString())
    let parts = stride(from: 0, to: text.count, by: 3000).map { String(text[$0..<min($0 + 3000, text.count)]) }
    for (i, part) in parts.enumerated() { mark("seen picture \(name) \(i + 1)/\(parts.count) \(part)") }
  }
  /// A scene of `pass.tsx`: its page, one press on "start", and the first thing to press is there.
  func scene(_ name: String, _ first: String, _ part: String) -> Bool {
    guard open("?show=pass&scene=\(name)", "start"), let s = button("start") else { result(false, "\(part): the page of \(name) did not open"); return false }
    press(s)
    if until(patience, { button(first) != nil }) { pause(0.8); return true }
    result(false, "\(part): the scene \(name) did not come"); return false
  }
  @discardableResult func pressed(_ n: String, _ part: String) -> Bool {
    guard until(8, { button(n) != nil }), let b = button(n) else { result(false, "\(part): there is no \(n) to press"); return false }
    mark("\(part): tap \(n)"); press(b); pause(0.6); return true
  }
  /// The controls that the last fingers went down on, as the page has them. A tap that has missed is not in it, or is in it
  /// as something else, so a question whose good answer is "nothing happened" asks this too.
  func fingers(_ from: Int) -> [String] { events().dropFirst(from).filter { $0["k"] as? String == "pointerdown" }.map { $0["b"] as? String ?? "" } }
  /// A press at a place across a control, from its left edge.
  func press(_ b: Box, across: Double) { var p = b; p.x = b.x + across; p.w = 0; press(p) }
  func place(_ n: String?) -> String {
    guard let b = n.map({ button($0) }) ?? Box(state()["seen"]) else { return "no place" }
    return "\(Int(b.x)),\(Int(b.y)) by \(Int(b.w))x\(Int(b.h))"
  }
  /// What the page says is open, outermost first.
  func open(_ words: String) -> Bool { until(8) { said("open") == words } }
  func nowOpen() -> String { let o = said("open"); return o.isEmpty ? "nothing" : o }
  func beside() {
    if let e = Box(state()["empty"]) { press(e) } else { result(false, "package: no place beside") }
    pause(0.6)
  }
  /// Is it wholly in what can be seen of the page, above the keyboard?
  func inSight(_ n: String) -> Bool {
    guard let b = button(n), let s = Box(state()["seen"]) else { return false }
    return b.x >= s.x - 1 && b.y >= s.y - 1 && b.x + b.w <= s.x + s.w + 1 && b.y + b.h <= s.y + s.h + 1
  }
  func upTheKeyboard() { if until(patience, { keyboard }) { introduction(); pause(1) } }
  /// Taps one key, and changes to the other layer of the keyboard when it is not on this one.
  @discardableResult func key(_ c: String) -> Bool {
    let find = { () -> XCUIElement in self.safari.keyboards.keys.matching(NSPredicate(format: "label ==[c] %@", c)).firstMatch }
    var k = find()
    if !k.waitForExistence(timeout: 1.5) { let more = safari.keyboards.keys["more"]; if more.exists { more.tap(); pause(0.5) }; k = find() }
    guard k.waitForExistence(timeout: 3) else { mark("the keyboard has no key \(c)"); return false }
    k.tap(); pause(0.4); return true
  }
  func returnKey() {
    let r = safari.keyboards.descendants(matching: .any).matching(NSPredicate(format: "label ==[c] %@", "return")).firstMatch
    if r.waitForExistence(timeout: 3) { r.tap() } else { mark("the keyboard has no key return") }
    pause(0.8)
  }
  /// What became of the letter typed into the dialog's field, as the page's diary has it.
  func letter() -> String {
    let e = events().filter { $0["b"] as? String == "Name" }
    func n(_ k: String) -> Int { e.filter { $0["k"] as? String == k }.count }
    return "keydown \(n("keydown")), beforeinput \(n("beforeinput")), input \(n("input")), focusout \(n("focusout")), and the field holds \"\(text("Name"))\""
  }

  // MARK: a screen's settings (#595)

  func testZa_settings() {
    start()
    let part = "menu, settings"
    if late(part) { return }
    guard scene("settings", "Board settings", part), pressed("Board settings", part) else { return }
    let came = until(patience) { said("open").hasPrefix("menu") }; pause(0.8)
    result(came && (Int(said("rows")) ?? 0) >= 44, "\(part): one tap on the gear opens the menu, and its lowest row is \(said("rows")) high")
    let on = said("checked").contains("Planning details")
    pressed("Planning details", part); let off = until(8) { !said("checked").contains("Planning details") }; pause(0.8)
    result(on && off && said("open").hasPrefix("menu"), "\(part): a tap turns a switch, and the menu stays. On: \(said("checked")), open: \(nowOpen())")
    pressed("Project", part)
    result(open(""), "\(part): a choice of Group by closes the menu. Open: \(nowOpen())")
    pause(0.8); pressed("Board settings", part); _ = until(8) { said("open").hasPrefix("menu") }; pause(0.8)
    result(said("checked").components(separatedBy: ", ").contains("Project"), "\(part): and the choice is made. On: \(said("checked"))")
    // The page is scrolled with the menu open, and then a tap goes beside it.
    let c = safari.coordinate(withNormalizedOffset: CGVector(dx: 0.1, dy: 0.7))
    touching(); c.press(forDuration: 0.05, thenDragTo: c.withOffset(CGVector(dx: 0, dy: -60))); pause(1.5)
    mark("seen \(part): after a scroll of \(pageScroll()) with the menu open, open is: \(nowOpen())")
    if said("open") != "" { touch(Double(safari.frame.width) * 0.1, Double(safari.frame.height) * 0.6); pause(0.8) }
    result(open("") && alive("settings-beside"), "\(part): a tap beside it, after a scroll, closes it. Open: \(nowOpen())\(trouble)")

    guard scene("settings", "Board settings", part), pressed("Board settings", part), pressed("Choose columns", part) else { return }
    result(open("Choose columns"), "\(part): Choose columns opens its dialog. Open: \(nowOpen())")
    pause(1); pressed("Waiting", part); pressed("Done", part)
    result(open("") && said("clicks").hasSuffix("Waiting, Done"), "\(part): a column is turned, and Done closes the dialog. Open: \(nowOpen()), presses: \(said("clicks"))")
    pause(1); pressed("Board settings", part)
    result(until(8) { said("open").hasPrefix("menu") }, "\(part): after it the gear still opens at one tap. Open: \(nowOpen())")

    guard scene("frame", "Board settings", part), let g = button("Board settings"), let n = button("New card") else { result(false, "\(part): the frame has no gear beside New card"); return }
    result(abs(g.y + g.h / 2 - n.y - n.h / 2) < 4 && g.x < n.x && n.x - g.x - g.w < 24, "\(part): in an app's frame the gear stays in the bar beside the main action, \(Int(n.x - g.x - g.w)) left of it")
    pressed("Board settings", part)
    result(until(8) { said("open").hasPrefix("menu") }, "\(part): and there one tap opens it. Open: \(nowOpen())")
  }

  // MARK: popovers and dialogs (#589)

  func testZb_popovers() {
    start()
    let part = "package, popover and dialog"
    for (name, deep) in [("blur", false), ("pair", true)] {
      if late(part) { return }
      let what = deep ? "a popover in a popover" : "a popover with a field"
      guard scene(name, "More", part), pressed("More", part) else { continue }
      if deep { pressed("Shade", part) }
      pause(0.5); pressed("Field", part); upTheKeyboard()
      pressed("Ask", part)
      let asked = until(8) { said("open") == "Keep it?" }; pause(1.2)
      result(asked, "\(part), \(what): a press outside opens the dialog. Open: \(nowOpen())")
      mark("seen \(part), \(what): the field lost the focus \(events().filter { $0["k"] as? String == "focusout" && $0["b"] as? String == "Field" }.count) times that the page heard of")
      pressed("Close it", part); _ = open(""); pause(1.2)
      pressed("More", part)
      let again = open("More"); pause(1)
      result(again && alive("popover-\(name)"), "\(part), \(what): after the dialog the first tap on More opens \(deep ? "only the outer one" : "it"). Open: \(nowOpen())\(trouble)")
    }
    if late(part) { return }
    if scene("with-dialog", "Rename", part), pressed("Rename", part) {
      let both = open("Rename it, Colours"); pause(1.5)
      result(both && said("focus") == "Hex", "\(part), a dialog with a popover open from the start: both are seen, open: \(nowOpen()), and the focus is on \(said("focus"))")
      mark("seen \(part), a popover open from the start: the keyboard is \(keyboard ? "up" : "not up")")
      pressed("Name", part)
      result(open("Rename it"), "\(part), a dialog with a popover: a tap beside closes only the popover. Open: \(nowOpen())")
    }
    if late(part) { return }
    if scene("over-drawer", "Filters", part), pressed("Filters", part), open("Filters"), pressed("Open the navigation", part) {
      let drawer = open("the drawer"); pause(1)
      result(drawer, "drawer, over an open popover: one tap on the menu button opens it. Open: \(nowOpen())")
      pressed("Close the navigation", part); _ = open(""); pause(1)
      pressed("Filters", part)
      result(open("Filters"), "drawer, over an open popover: after it the popover opens at the first tap. Open: \(nowOpen())")
    } else { result(false, "drawer, over an open popover: the popover did not open. Open: \(nowOpen())") }
  }

  // MARK: one press closes one thing (#631)

  func testZc_oneThing() {
    start()
    let part = "package, one press"
    for around in ["page", "dialog", "drawer"] {
      for (inside, trigger, inner) in [("menu", "Sort", "menu Orders"), ("popover", "Shade", "Shades"), ("list", "Country", "listbox Country")] {
        if late(part) { return }
        let what = "\(part), a \(inside) in a popover, \(around == "page" ? "on a page" : "in a \(around)")"
        let path = "press&inside=\(inside)" + (around == "page" ? "" : "&around=\(around)")
        guard scene(path, around == "drawer" ? "Open the navigation" : "Filters", part) else { continue }
        if around == "drawer" { pressed("Open the navigation", part); pause(0.8) }
        let base = around == "dialog" ? "Rename it, " : around == "drawer" ? "the drawer, " : ""
        guard pressed("Filters", part), open("\(base)Filters") else { result(false, "\(what): Filters did not open. Open: \(nowOpen())"); continue }
        pause(0.5)
        // A popover whose first thing is a field may bring the keyboard, and then it moves: its button's place is read after that.
        if inside == "list" { pause(1); if keyboard { introduction(); pause(1.5) } }
        pressed(trigger, part)
        if inside == "list" { upTheKeyboard() }
        guard open("\(base)Filters, \(inner)") else { mark("seen \(what): \(trigger) stands at \(place(trigger)), and what is seen of the page at \(place(nil))"); look("one-\(inside)-\(around)"); result(false, "\(what): the \(inside) did not open. Open: \(nowOpen())"); continue }
        pause(1); beside()
        let one = open("\(base)Filters"); pause(1); let first = nowOpen()
        beside()
        let two = open(around == "dialog" ? "Rename it" : around == "drawer" ? "the drawer" : ""); pause(0.5)
        if !(one && two) { shot("one-\(inside)-\(around)") }
        result(one && two && alive("one-press"), "\(what): the first tap beside leaves \(first), the second leaves \(nowOpen())\(trouble)")
      }
    }
    // The wheel of a date is the phone's own. A tap beside closes it, and only the next one closes the popover.
    if late(part) { return }
    guard scene("press&inside=date", "Filters", part), pressed("Filters", part), open("Filters") else { result(false, "\(part), a date: Filters did not open"); return }
    let wheel = { () -> Bool in self.safari.datePickers.count > 0 || self.safari.buttons["Reset"].exists }
    let away = { self.touch(Double(self.safari.frame.width) * 0.5, Double(self.safari.frame.height) * 0.82); self.pause(1.5) }
    // The popover gives the date the focus when it opens. What a tap does then is written down: it may close a calendar that
    // came by itself, or take the focus away and open nothing.
    pause(0.5); mark("seen \(part), a date: before a finger touches it the wheel is \(wheel() ? "there" : "not there")")
    func due(_ n: String) -> Bool {
      let before = events().count
      pressed("Due", part); let came = until(10, wheel); pause(1)
      let all = events().dropFirst(before).filter { $0["b"] as? String == "Due" }.compactMap { $0["k"] as? String }
      mark("seen \(part), a date: the \(n) tap on it brings \(came ? "the wheel" : "NO wheel"). It got \(all.joined(separator: ", "))")
      return came
    }
    if !due("first"), !due("second") { look("date"); mark("seen \(part), a date: the tool sees no wheel, so the date was not asked. It is for a person"); return }
    away()
    result(!wheel() && said("open") == "Filters", "\(part), a date: a tap beside the wheel closes only the wheel. The wheel is \(wheel() ? "STILL there" : "gone"), open: \(nowOpen())")
    away()
    result(open(""), "\(part), a date: the second tap closes the popover. Open: \(nowOpen())")
    // A slow simulator stands still for many seconds, and the popover comes after it: so this opening is waited for longer.
    func again() -> Bool {
      if said("open") == "Filters" { return true }
      if pressed("Filters", part), until(40, { said("open") == "Filters" }) { return true }
      result(false, "\(part), a date: Filters did not open again"); return false
    }
    for turn in 1...2 {
      // The tap beside may have closed the popover too (#673): then it is opened again. The wheel may then have come by
      // itself, and the first tap takes it away, as above.
      if !again() { return }
      pause(0.5); let came = due("first, turn \(turn),") || due("second, turn \(turn),")
      away()
      result(came && !wheel() && said("open") == "Filters", "\(part), a date, wheel \(turn) of 2: it \(came ? "came" : "did NOT come"), and a tap beside leaves \(nowOpen())")
    }
  }

  // MARK: the editor's link and "More" (#592)

  func testZd_editorLink() {
    start()
    for narrow in [false, true] {
      let part = narrow ? "editor, link behind More" : "editor, link"
      if late(part) { return }
      let a = asks("?show=editor&tools" + (narrow ? "&narrow" : ""), narrow ? "link-narrow" : "link", bold: false)
      guard a.chose else { result(false, "\(part): \(a.words)"); continue }
      pause(1)
      func linkPanel() -> Bool { button("LinkPanel") != nil }
      /// The known one (#554): the first press after two taps gets no click of its own. Only that press is made once more, and
      /// the line begins with `again`, so the run says it also when it passes. Any later press that is lost is wrong.
      var fresh = true
      func pressedOnce(_ name: String) -> Bool {
        let before = events().count, first = fresh
        fresh = false
        if !pressed(name, part) { return false }
        if !first || until(8, { events().dropFirst(before).contains(where: { $0["k"] as? String == "click" && $0["b"] as? String == name }) }) { return true }
        mark("again \(part): the press on \(name) got no click (#554), so it is pressed once more")
        return pressed(name, part)
      }
      func openIt() -> Bool {
        if narrow {
          guard pressedOnce("More"), until(8, { option("Link") != nil }), let o = option("Link") else { result(false, "\(part): More has no Link"); return false }
          pause(0.5)
          let p = onScreen(o)
          mark("seen \(part): Link stands at \(Int(o.y)) of the page and is read \(Int(o.h)) high, what is seen of the page is at \(place(nil)), the finger goes to \(Int(p.x)),\(Int(p.y)) of the screen, the keyboard is \(keyboard ? "up" : "gone")")
          look("more-link"); press(o)
        } else if !pressedOnce("Link") { return false }
        if !until(8, linkPanel) { result(false, "\(part): no panel comes. Open: \(said("focus"))"); return false }
        pause(1.5); return true
      }
      guard openIt() else { continue }
      _ = until(patience) { keyboard }; pause(1)
      result(said("focus") == "in the address" && keyboard && inSight("LinkPanel"), "\(part): the panel comes, the focus is \(said("focus")), the keyboard is \(keyboard ? "up" : "NOT up"), and the panel is \(inSight("LinkPanel") ? "in sight" : "NOT wholly in sight")")
      var typed = true
      for c in "abc.de" where typed { typed = key(String(c)) }
      pause(0.8)
      if said("address") != "abc.de" { look("address") }
      result(said("address") == "abc.de", "\(part): the taps on abc.de leave \(said("address")) in the field: no capital and no correction of the phone's")
      pressed("Apply", part)
      let applied = until(8) { said("value").contains("[Quayside](") }; pause(1.5)
      result(applied && said("focus") == "in the text" && said("chosen") == "Quayside", "\(part): Apply writes \(said("value")), the focus is \(said("focus")), chosen: \(said("chosen"))")
      mark("seen \(part): after Apply the keyboard is \(keyboard ? "up" : "gone")")
      if narrow {
        // Under "More" the chosen words are not the page's own choice, or iOS's bar lies over "Link" (#746). A press beside
        // closes it and leaves the focus where it went, as at a desk. An item of it then finds the chosen words again.
        guard pressed("More", part), until(8, { option("Code") != nil }), let e = Box(state()["empty"]) else { result(false, "\(part): More has no Code, or no empty place"); continue }
        pause(1.5)
        mark("seen \(part): with More open the keyboard is \(keyboard ? "up" : "gone")")
        press(e)
        let beside = until(8) { option("Code") == nil }; pause(1.5)
        result(beside && said("focus") == "elsewhere", "\(part): a tap beside More closes it, and the focus stays where the finger went: \(said("focus"))")
        mark("seen \(part): after a tap beside More the keyboard is \(keyboard ? "up" : "gone")")
        guard pressed("More", part), until(8, { option("Code") != nil }), let code = option("Code") else { result(false, "\(part): More does not open again"); continue }
        pause(0.5); press(code)
        let coded = until(8) { said("value").contains("`Quayside`") }; pause(1.5)
        result(coded && said("focus") == "in the text" && said("chosen") == "Quayside" && keyboard, "\(part): Code from More writes \(said("value")), the focus is \(said("focus")), chosen: \(said("chosen")), and the keyboard is \(keyboard ? "up" : "gone")")
        continue
      }
      guard openIt(), pressed("Remove", part) else { continue }
      let removed = until(8) { !said("value").contains("](") }; pause(1.5)
      result(removed && said("focus") == "in the text" && said("chosen") == "Quayside", "\(part): Remove leaves \(said("value")), the focus is \(said("focus")), chosen: \(said("chosen"))")
      guard openIt(), pressed("Link", part) else { continue }
      let shut = until(8) { !linkPanel() }; pause(1.5)
      result(shut && said("focus") == "in the text" && said("chosen") == "Quayside", "\(part): a second tap on Link closes the panel, the focus is \(said("focus")), chosen: \(said("chosen"))")
      guard openIt() else { continue }
      // Beside the panel: under it, at the page's right margin. (Above it, the panel may lie over the whole top of the page.)
      if let p = button("LinkPanel"), let s = Box(state()["seen"]) { var by = p; by.x = s.x + s.w - 8; by.w = 0; by.y = min(p.y + p.h + 90, s.y + s.h - 12); by.h = 0; press(by) }
      let left = until(8) { !linkPanel() }; pause(1.5)
      if !left { look("link-beside") }
      result(left && alive("link-beside"), "\(part): a tap beside the panel closes it\(trouble)")
      mark("seen \(part): after a tap beside, the focus is \(said("focus")), chosen: \(said("chosen")), and the keyboard is \(keyboard ? "up" : "gone")")
    }
  }

  // MARK: the slash in Rich (#610)

  func testZe_slash() {
    start()
    for inDialog in [false, true] {
      let part = inDialog ? "editor, slash in a dialog" : "editor, slash"
      if late(part) { return }
      guard open("?show=editor&slash" + (inDialog ? "&in=dialog" : ""), inDialog ? "Write" : "text") else { result(false, "\(part): its page did not open"); continue }
      if inDialog { pressed("Write", part); pause(1.5) }
      guard pressed("text", part) else { continue }
      upTheKeyboard()
      guard key("/") else { result(false, "\(part): the keys could not be tapped"); continue }
      let came = until(patience) { button("Slash") != nil }; pause(1.5)
      mark("seen \(part): \(said("where"))")
      let at = said("slash").split(separator: " ")
      let gap = Int(at.first ?? "") ?? 999
      if !(came && gap >= -1 && gap <= 12 && inSight("Slash")) { look(inDialog ? "slash-dialog" : "slash") }
      result(came && gap >= -1 && gap <= 12 && said("slash").hasSuffix("on top") && inSight("Slash"), "\(part): a slash at the start of a line opens the list, \(gap) from the line, \(at.dropFirst().joined(separator: " ")), \(inSight("Slash") ? "above the keyboard" : "NOT wholly above the keyboard")")
      if !came { continue }
      if !inDialog {
        let c = safari.coordinate(withNormalizedOffset: CGVector(dx: 0.98, dy: 0.4))
        let was = pageScroll(); touching(); c.press(forDuration: 0.05, thenDragTo: c.withOffset(CGVector(dx: 0, dy: -50)), withVelocity: .slow, thenHoldForDuration: 0.5); pause(1.5)
        if pageScroll() == was { mark("seen \(part): the finger did not scroll the page, so it was not asked whether the list follows") }
        else {
          let now = Int(said("slash").split(separator: " ").first ?? "") ?? 999
          mark("seen \(part), after the scroll: \(said("where"))")
          if abs(now - gap) > 2 { look("slash-scrolled") }
          result(button("Slash") != nil && abs(now - gap) <= 2, "\(part): the page scrolls from \(was) to \(pageScroll()), and the list is \(button("Slash") == nil ? "GONE" : "\(now) from its line")")
        }
      }
      if button("Slash") == nil { continue }
      pressed("Heading", part)
      let head = until(8) { said("value").contains("#") && button("Slash") == nil }; pause(1.5)
      result(head && said("focus") == "in the text" && keyboard, "\(part): a tap on Heading writes it, \(said("value")), the focus is \(said("focus")), and the keyboard \(keyboard ? "stays" : "is GONE")")
      if inDialog { continue }
      // After an Enter that chose, does the keyboard still begin a line with a capital? After a plain Enter it is asked first.
      returnKey(); key("a"); pause(0.8)
      let before = said("value").contains("A")
      returnKey(); key("/")
      for c in "quo" { key(String(c)) }
      _ = until(8) { button("Slash") != nil }; pause(0.8)
      returnKey()
      let quoted = until(8) { said("value").contains("> ") }
      key("a"); pause(1.5)
      result(quoted && keyboard, "\(part): Return chooses Quote, and the keyboard stays. The text is \(said("value"))")
      // No capital after a plain Enter either: then the phone wrote none by itself here, and the two lines cannot differ.
      if !before && !said("value").contains("> A") { mark("seen \(part): no capital after a plain Enter, and none after the one that chose, so the capitals were not asked. They are for a person") }
      else { result(said("value").contains("> A") == before, "\(part): after an Enter that chose, a new line begins \(said("value").contains("> A") ? "with" : "without") a capital, and after a plain Enter \(before ? "with" : "without") one") }
    }
  }

  // MARK: charts from right to left (#613)

  func testZf_charts() {
    start()
    let part = "chart, right to left"
    if late(part) { return }
    guard scene("charts", "Bars", part) else { return }
    guard let bars = button("Bars"), let pie = button("Pie") else { result(false, "\(part): not both charts are there"); return }
    pause(1)
    var sides: [String] = []
    for (x, number, what) in [(0.72, "-4", "a bar below zero"), (0.43, "9", "a bar above zero"), (0.17, "-7", "another below zero")] {
      var p = bars; p.x = bars.x + bars.w * x; p.w = 0; p.y = bars.y + bars.h * 0.55; p.h = 0
      press(p)
      let tip = until(8) { said("tip").contains(number) }; pause(0.8)
      sides.append(said("unit"))
      result(tip && said("wrong") == "", "\(part): a touch on \(what) says \(said("tip")), and no sign stands on the wrong side\(said("wrong") == "" ? "" : ": \(said("wrong"))")")
    }
    result(Set(sides).count == 1 && sides.first != "", "\(part): the unit stands on one side of its number: \(sides.joined(separator: ", "))")
    var p = pie; p.y = pie.y + pie.h * 0.65; p.h = 0
    press(p)
    let tip = until(8) { said("tip").contains("%") }; pause(0.8)
    result(tip && said("wrong") == "" && said("seen").contains("list"), "\(part): a touch on the pie says \(said("tip")), and in the list with its tiny share no sign stands on the wrong side\(said("wrong") == "" ? "" : ": \(said("wrong"))")")
  }

  // MARK: parts that scroll (#630)

  /// Turns the phone, and learns again where the page stands on the screen.
  func turn(_ to: UIDeviceOrientation) -> Bool {
    XCUIDevice.shared.orientation = to; sideways = to != .portrait; pause(3)
    return learn()
  }
  /// The dialog whose field is below what is seen: no keyboard, at its top, and then a finger and a tap bring the field.
  func farField(_ part: String) {
    guard pressed("Open", part) else { return }
    let came = until(patience) { said("open") == "Berth plan" }; pause(2.5)
    result(came && !keyboard && said("scrolled") == "0,0", "\(part): it opens at its top (\(said("scrolled"))) and no keyboard comes (\(keyboard ? "one CAME" : "none"))")
    for _ in 1...7 {
      guard let n = button("Note"), let f = button("Save"), n.y + n.h > f.y - 8 else { break }
      let c = safari.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.55))
      touching(); c.press(forDuration: 0.05, thenDragTo: c.withOffset(CGVector(dx: 0, dy: sideways ? -110 : -220))); pause(1.2)
    }
    pressed("Note", part); upTheKeyboard(); pause(1)
    result(keyboard && said("focus") == "Note" && inSight("Note"), "\(part): a tap in the field brings the keyboard (\(keyboard ? "up" : "NOT up")), the focus is on \(said("focus")), and the field is \(inSight("Note") ? "in sight" : "NOT wholly in sight")")
  }

  func testZg_scrollParts() {
    start()
    defer { XCUIDevice.shared.orientation = .portrait; sideways = false }
    if late("dialog, a field far down") { return }
    if scene("scroll-dialog", "Open", "dialog, a field far down") { farField("dialog, a field far down") }
    if late("dialog, a field far down, the phone sideways") { return }
    // The page is loaded upright and then turned: the scene's one button is pressed in the new shape.
    if scene("scroll-dialog", "Open", "dialog, a field far down, the phone sideways"), turn(.landscapeLeft) { farField("dialog, a field far down, the phone sideways") }
    XCUIDevice.shared.orientation = .portrait; sideways = false; pause(2)

    let part = "menu, wide table"
    if late(part) { return }
    guard scene("wide", "Row", part), pressed("Row", part) else { return }
    result(until(8) { said("open").hasPrefix("menu") }, "\(part): a tap opens a menu in it. Open: \(nowOpen())")
    pause(0.8); beside()
    result(open(""), "\(part): a tap beside closes it")
    pause(0.8); guard pressed("Row", part), until(8, { button("Release") != nil }) else { result(false, "\(part): no Release in the menu"); return }
    pause(0.5); pressed("Release", part)
    result(open("Release it?"), "\(part): an item opens a confirm dialog. Open: \(nowOpen())")
    pause(1.2); pressed("Keep", part)
    result(open(""), "\(part): a tap on Keep closes it")
    pause(1)
    for (i, stop) in ["stop The plan", "stop The work", "stop Berths"].enumerated() {
      guard let b = button(stop) else { result(false, "\(part): no \(stop)"); continue }
      let p = onScreen(b), c = safari.coordinate(withNormalizedOffset: .zero).withOffset(CGVector(dx: p.x + 60, dy: p.y))
      touching(); c.press(forDuration: 0.05, thenDragTo: c.withOffset(CGVector(dx: -150, dy: 0))); pause(1.5)
      let all = said("scrolled").split(separator: " ")
      result(all.count == 3 && !all[i].hasPrefix("0,") && said("ring") == "" && alive("wide-swipe"), "\(part): a swipe moves \(stop.dropFirst(5)) to \(all.count > i ? String(all[i]) : "?"), and leaves no ring\(said("ring") == "" ? "" : ": one is around \(said("ring"))")")
      let before = events().count
      press(b); arrive(); pause(1)
      result(fingers(before) == [stop] && said("ring") == "" && said("open") == "", "\(part): a tap on \(stop.dropFirst(5)) arrives (on \(fingers(before).joined(separator: ", "))) and leaves no ring\(said("ring") == "" ? "" : ": one is around \(said("ring"))")")
    }
    for link in ["a link", "Redraw"] {
      // The table was swiped: its link is at the other end.
      if link == "Redraw", let b = button("stop The work") { let p = onScreen(b), c = safari.coordinate(withNormalizedOffset: .zero).withOffset(CGVector(dx: p.x - 60, dy: p.y)); touching(); c.press(forDuration: 0.05, thenDragTo: c.withOffset(CGVector(dx: 250, dy: 0))); pause(1.5) }
      let was = said("clicks"); pressed(link, part); pause(0.8)
      result(said("clicks") != was && said("clicks").hasSuffix(link) && said("ring") == "", "\(part): a tap on the link \(link) arrives and leaves no ring\(said("ring") == "" ? "" : ": one is around \(said("ring"))")")
    }
  }

  // MARK: buttons close together (#638)

  func testZh_buttons() {
    start()
    let part = "touch, buttons close together"
    if late(part) { return }
    guard scene("close", "two", part) else { return }
    guard let two = button("two"), let off = button("off") else { result(false, "\(part): not all the buttons are there"); return }
    func clicks() -> [String] { said("clicks").components(separatedBy: ", ").filter { !$0.isEmpty } }
    for x in [two.w / 2, 1, two.w - 1] { press(two, across: x); pause(0.8) }
    result(clicks() == ["two", "two", "two"], "\(part): the second of three small buttons, in the middle and at both edges. The presses went to: \(said("clicks"))")
    var had = clicks().count
    let before = events().count
    for x in [off.w / 2, 1, off.w - 1] { press(off, across: x); arrive(); pause(0.8) }
    result(clicks().count == had && fingers(before).count == 3, "\(part): three taps on a button that is switched off, between two others, press nothing. \(fingers(before).count) of them arrived. All presses: \(said("clicks"))")
    // The same three, bare: what Safari does of itself. This line decides nothing.
    if let bare = button("bare off") {
      let was = clicks().count
      for x in [bare.w / 2, 1, bare.w - 1] { press(bare, across: x); pause(0.8) }
      mark("seen \(part): the same three taps on a switched-off button between two bare ones pressed: \(clicks().dropFirst(was).joined(separator: ", "))")
    }
    had = clicks().count
    let order = ["plus", "minus", "plus", "minus", "plus"]
    let places = order.compactMap { button($0) }
    for p in places { press(p) }
    pause(1.5)
    result(Array(clicks().dropFirst(had)) == order, "\(part): plus and minus tapped in turn without a wait. They came as: \(clicks().dropFirst(had).joined(separator: ", "))")
    pressed("Send a toast", part)
    guard until(patience, { button("Undo it") != nil }) else { result(false, "toast, Undo beside Dismiss: no toast came"); return }
    pause(1.5)
    had = clicks().count
    if let u = button("Undo it") { press(u, across: u.w - 1) }
    pause(1.5)
    result(Array(clicks().dropFirst(had)) == ["Undo it"], "toast: a tap on the right edge of Undo, beside Dismiss. It pressed: \(clicks().dropFirst(had).joined(separator: ", "))")
  }

  // MARK: a dialog's buttons and the text size, and a navigation at the top on a phone that is turned (#615)

  func testZi_dialogs() {
    start()
    defer { XCUIDevice.shared.orientation = .portrait; sideways = false }
    for big in [false, true] {
      let part = big ? "dialog, larger text" : "dialog, confirm"
      if late(part) { return }
      guard scene("confirm" + (big ? "&big" : ""), "Ask", part), pressed("Ask", part), until(patience, { button("Cancel") != nil }) else { result(false, "\(part): no dialog"); continue }
      pause(1.5)
      guard let c = button("Cancel"), let d = button("Delete it") else { result(false, "\(part): not both buttons"); continue }
      if big { result(c.y + c.h <= d.y + 1, "\(part): Cancel stands above the red button, \(Int(d.y - c.y - c.h)) between them") }
      else { result(abs(c.y - d.y) < 1 && c.x + c.w <= d.x, "\(part): one row of buttons, as before") }
      pressed("Cancel", part)
      result(open("") && said("clicks").hasSuffix("Cancel"), "\(part): a tap on Cancel presses it. Presses: \(said("clicks"))")
      if !big { continue }
      pause(1); pressed("Ask", part); _ = until(patience) { button("Delete it") != nil }; pause(1.5); pressed("Delete it", part)
      result(open("") && said("clicks").hasSuffix("Delete it"), "\(part): a tap on the red button presses it. Presses: \(said("clicks"))")
    }
    let part = "top, on a turned phone"
    if late(part) { return }
    guard scene("turn", "Open the navigation", part), pressed("Open the navigation", part) else { return }
    result(open("the drawer"), "\(part): upright, the menu button opens the drawer")
    pause(1); pressed("Close the navigation", part)
    result(open(""), "\(part): and its cross closes it")
    pause(1)
    guard turn(.landscapeLeft) else { return }
    pause(1)
    result(button("Open the navigation") == nil && button("Tides") != nil, "\(part): sideways the navigation is a row")
    guard turn(.portrait) else { return }
    pause(1); pressed("Open the navigation", part)
    result(open("the drawer"), "\(part): upright again, the drawer opens at one tap")
    pause(1); beside()
    result(open(""), "\(part): and a tap beside it closes it. Open: \(nowOpen())")
    pause(1); pressed("Open the navigation", part); _ = open("the drawer"); pause(1)
    XCUIDevice.shared.orientation = .landscapeLeft; sideways = true; pause(3)
    mark("seen \(part): turned with the drawer open, open is: \(nowOpen())")
    guard turn(.portrait) else { return }
    pause(1)
    if said("open") != "" { pressed("Close the navigation", part); pause(1) }
    pressed("Open the navigation", part)
    result(open("the drawer") && alive("turned-drawer"), "\(part): after being turned with the drawer open, it closes and opens again at one tap. Open: \(nowOpen())\(trouble)")
  }

  // MARK: a message that goes under a finger (#719)

  /// The app takes the message away at the tap that puts the cursor in the text. The cursor stays where the finger put it.
  func testZj_message() {
    start()
    let part = "editor, message"
    if late(part) { return }
    guard scene("message", "word", part), let w = button("word") else { return }
    let there = said("message") == "there"
    press(w); upTheKeyboard(); pause(1.5)
    let gone = until(8) { said("message") == "gone" }
    result(there && gone && keyboard && said("focus") == "Words", "\(part): a tap in the text takes the message away (\(said("message"))), the focus is on \(said("focus")), the keyboard is \(keyboard ? "up" : "NOT up")")
    guard key("z") else { result(false, "\(part): the keys could not be tapped"); return }
    pause(1)
    // The finger went on "three". iOS may set the cursor at either end of a word, so the letter may stand at any place from there to the next word.
    let text = said("value"), letter = text.range(of: "z", options: .caseInsensitive), two = text.range(of: "two"), four = text.range(of: "four")
    let placed = letter != nil && two != nil && four != nil && letter!.lowerBound >= two!.upperBound && letter!.upperBound <= four!.lowerBound
    let kept = text.replacingOccurrences(of: "z", with: "", options: .caseInsensitive) == "one two three four five six"
    result(placed && kept, "\(part): the letter goes where the finger put the cursor, and no other letter changes. The text is \(text)")
  }

  // MARK: a row of tabs that does not fit (#616)

  /// A finger swipes the row: the row moves, and nothing is chosen. A swipe upwards from it moves the page.
  func testZk_tabs() {
    start()
    let part = "tabs"
    if late(part) { return }
    guard scene("views", "Today", part), let row = button("row"), let last = button("Files") else { return }
    result(last.x + last.w > row.x + row.w, "\(part): the row does not fit the phone, so there is something to swipe to")
    func moved() -> Double { Double(said("row")) ?? 0 }
    func drag(_ dx: Double, _ dy: Double) {
      let p = onScreen(row), from = safari.coordinate(withNormalizedOffset: .zero).withOffset(CGVector(dx: p.x + (dx < 0 ? 100 : 0), dy: p.y))
      touching(); from.press(forDuration: 0.05, thenDragTo: from.withOffset(CGVector(dx: dx, dy: dy))); pause(1.5)
    }
    drag(-180, 0)
    result(moved() > 40 && said("view") == "Today" && pageScroll() == 0 && alive("tabs-swipe"), "\(part): a swipe on the row moves it by \(Int(moved())), leaves \(said("view")) chosen, and the page at \(Int(pageScroll()))\(trouble)")
    let whole = ["Arrivals", "Departures", "Tide tables", "Repairs", "Files"].first { n in button(n).map { $0.x >= row.x && $0.x + $0.w <= row.x + row.w } ?? false }
    guard let name = whole, let tab = button(name) else { result(false, "\(part): no tab stands whole in the row after the swipe"); return }
    press(tab)
    result(until(8) { said("view") == name }, "\(part): then a tap on \(name) chooses it. Chosen: \(said("view"))")
    pause(0.8); drag(0, -140)
    result(pageScroll() > 40 && said("view") == name, "\(part): a swipe upwards that begins on the row moves the page by \(Int(pageScroll())) and chooses nothing. Chosen: \(said("view"))")
  }

  // MARK: the known ones, counted (#554, #564, and the letter that did not arrive)

  /// These lines decide nothing: the questions themselves are asked above. They say how often each happened in how many tries,
  /// and stop when the time for them is over.
  func testZz_known() {
    start()
    var letters = 0, lost = 0, still = 0, words = 0, none = 0, dead = 0
    for n in 1...10 {
      if Date().timeIntervalSince(PhoneCheck.began) > 46 * 60 { break }
      if open("?show=dialog&known=\(n)", "Rename"), let rename = button("Rename") {
        press(rename); _ = until(patience) { button("Name") != nil }; pause(1.5)
        let covered = { () -> Bool in (Box(self.state()["seen"])?.h ?? 9999) < 560 }
        if keyboard { _ = until(patience, covered) }
        pause(0.5); if let f = button("Name") { press(f) }
        _ = until(patience) { keyboard && covered() }; introduction(); pause(2)
        _ = type("s"); pause(1)
        let told = letter(), arrived = text("Name").lowercased() == "s"
        if let save = button("Save") { press(save) }
        _ = until(8) { !said("Field").hasPrefix("Tap") }; pause(0.5)
        letters += 1; if !arrived { lost += 1 }; if said("Field").contains("STILL THERE") { still += 1 }
        mark("seen known, dialog round \(n): the letter \(arrived ? "arrived" : "did NOT arrive") (\(told)). After Save the page says: \(said("Field"))")
      }
      if Date().timeIntervalSince(PhoneCheck.began) > 46 * 60 { break }
      if open("?show=editor&tools&known=\(n)", "word"), let w = button("word") {
        press(w); _ = until(6) { said("focus") == "in the text" && keyboard }; introduction(); pause(1.5)
        if let again = button("word") { twoTaps(again) }
        if until(6, { said("chosen") == "Quayside" && keyboard }), let bold = button("Bold") {
          pause(1); words += 1
          let nothing = pressCameToNothing("Bold", bold)
          if !until(6, { said("value").contains("**Quayside**") }) && nothing { dead += 1; mark("seen known, editor round \(n): the press on Bold got no click") }
        } else { none += 1 }
      }
    }
    mark("known the letter typed into a dialog's field did not arrive \(lost) times of \(letters)")
    mark("known #564, the dialog was still there after Save, \(still) times of \(letters)")
    mark("known #554, the first press on Bold after two taps got no click \(dead) times of \(words). Two taps chose no word \(none) times of \(words + none)")
  }
}
