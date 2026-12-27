import XCTest

typealias Json = [String: Any]
struct Box { var x = 0.0, y = 0.0, w = 0.0, h = 0.0
  init?(_ j: Any?) { guard let j = j as? Json, let x = j["x"] as? Double, let y = j["y"] as? Double, let w = j["w"] as? Double, let h = j["h"] as? Double else { return nil }; (self.x, self.y, self.w, self.h) = (x, y, w, h) } }

/// Presses the phone page in Safari with real touches. The page's own listener (server.mjs) says what arrived.
final class PhoneCheck: XCTestCase {
  let safari = XCUIApplication(bundleIdentifier: "com.apple.mobilesafari")
  let env = ProcessInfo.processInfo.environment
  var shift = CGVector.zero, picture = 0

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
  /// Writes the answer down, and fails the check when it is not as it must be.
  func result(_ good: Bool, _ s: String) { mark("\(good ? "good" : "WRONG") \(s)"); XCTAssert(good, s) }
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
  func touch(_ x: Double, _ y: Double) { safari.coordinate(withNormalizedOffset: .zero).withOffset(CGVector(dx: x, dy: y)).tap() }
  func tap(_ b: Box) { touch(b.x + b.w / 2 + shift.dx, b.y + b.h / 2 + shift.dy) }

  func open(_ path: String, _ button: String) -> Bool {
    let old = page()["id"] as? String
    for _ in 1...3 {
      XCUIDevice.shared.system.open(URL(string: "http://\(env["HOST"] ?? "127.0.0.1"):4181/\(path)")!)
      if until(30, { let p = page(); return p["id"] as? String != old && p["at"] as? String == "/\(path)" && self.button(button) != nil }) { pause(1.5); return learn() }
      mark("\(path) did not come, once more"); shot("did-not-come")
    }
    result(false, "\(path) did not open"); return false
  }
  /// One touch on an empty place says where the page stands on the screen.
  func learn() -> Bool {
    let right = safari.frame.width - 6
    for y in [80.0, 95.0, 110.0, 60.0] {
      let before = (page()["down"] as? Json)?["t"] as? Double
      touch(right, y); pause(0.6)
      if let d = page()["down"] as? Json, let dx = d["x"] as? Double, let dy = d["y"] as? Double, d["t"] as? Double != before { shift = CGVector(dx: right - dx, dy: y - dy); return true }
    }
    result(false, "no touch arrived on the page"); return false
  }
  /// Does the page still run its script? If not, the server keeps the stack of its process and ends it.
  func alive(_ name: String) -> Bool {
    if until(4, { (page()["silent"] as? Double ?? 9999) < 1500 }) { return true }
    shot("frozen"); ask("stuck", Data(name.filter { $0.isLetter || $0 == "-" }.utf8), wait: 60); pause(2)
    return false
  }
  func gap(_ b: Box, _ p: Box) -> String { String(format: "%.1f right of and %.1f under its button", p.x - b.x, p.y - b.y - b.h) }
  func below(_ b: Box, _ p: Box, by gap: Double = 4) -> Bool { abs(p.y - b.y - b.h - gap) < 1.5 }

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
      guard alive("\(kit)-\(n)") else { result(false, "\(kit), \(n): a tap FREEZES the page"); return }
      guard opened, let p = panel() else { result(false, "\(kit), \(n): a tap opens nothing"); continue }
      let across = n == "Left" ? p.x - b.x : n == "Right" ? p.x + p.w - b.x - b.w : p.x + p.w / 2 - b.x - b.w / 2
      result(below(b, p) && abs(across) < 1.5, "\(kit), \(n): opens, \(gap(b, p))")
      tap(empty); result(until(4) { panel() == nil }, "\(kit), \(n): a tap outside closes it")
    }
    // The page's own last word, as a person reads it.
    _ = until(5) { !(state()["end"] as? String ?? "Not finished").hasPrefix("Not finished") }
    shot("\(kit)-last-word"); result((state()["end"] as? String ?? "").hasPrefix("Everything worked"), "\(kit), the page says: \(state()["end"] ?? "nothing")")

    if let b = button("Left") {
      tap(b); _ = until(4) { panel() != nil }; pause(0.8)
      if let c = Box(state()["box"]) { tap(c); pause(1); let on = alive("\(kit)-checkbox"); result(on && panel() != nil, "\(kit): a tap on a checkbox in the panel, and page and panel go on"); if !on { return } }
      tap(b); result(until(4) { panel() == nil }, "\(kit): a second tap on the button closes it")
      pause(0.8); tap(b); _ = until(4) { panel() != nil }; pause(0.8)
      let c = safari.coordinate(withNormalizedOffset: CGVector(dx: 0.95, dy: 0.45)); c.press(forDuration: 0.05, thenDragTo: c.withOffset(CGVector(dx: 0, dy: -60))); pause(1.5); shot("\(kit)-scrolled")
      if let n = button("Left"), let p = panel() { result(below(n, p) && abs(p.x - n.x) < 1.5, "\(kit): after a scroll of \(state()["scroll"] ?? "?") it stays open, \(gap(n, p))") } else { result(false, "\(kit): a finger that scrolls closes it") }
    }
    if open("?kit=\(kit)&v=field", "Left"), let b = button("Left") {
      tap(b); _ = until(4) { Box(state()["field"]) != nil }; pause(0.8)
      if let f = Box(state()["field"]) { tap(f); pause(2); shot("\(kit)-text-field"); let on = alive("\(kit)-text-field"); result(on && panel() != nil, "\(kit): a tap in a text field in the panel, and page and panel go on"); if !on { return } } else { result(false, "\(kit): no text field in the panel") }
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
      guard alive("hover-\(n)") else { result(false, "\(it), \(n): a tap FREEZES the page"); return }
      result(panel() == nil && state()["said"] as? String == "\(n): your tap arrived, and nothing opened.", "\(it), \(n): one tap arrives, and nothing opens. The page says: \(state()["said"] ?? "nothing")")
    }
    // Loaded again, so that the keyboard is gone.
    guard open("?show=hover&again", "Show the card"), let b = button("Show the card"), let w = button("Show the words"), let empty = Box(state()["empty"]) else { result(false, "card: its page did not open again"); return }
    tap(b); _ = until(4) { panel() != nil }; pause(1); shot("card-shown")
    if let n = button("The map"), let p = panel() { result(below(n, p, by: 8) && abs(p.x - n.x) < 1.5, "card: the app opens it, \(gap(n, p))") } else { result(false, "card: the app opens it, and nothing comes") }
    let c = safari.coordinate(withNormalizedOffset: CGVector(dx: 0.95, dy: 0.45)); c.press(forDuration: 0.05, thenDragTo: c.withOffset(CGVector(dx: 0, dy: -60))); pause(1.5); shot("card-scrolled")
    if let n = button("The map"), let p = panel() { result(below(n, p, by: 8) && abs(p.x - n.x) < 1.5, "card: after a scroll of \(state()["scroll"] ?? "?") it stays open, \(gap(n, p))") } else { result(false, "card: a finger that scrolls closes it") }
    if let e = Box(state()["empty"]) { tap(e); result(until(4) { panel() == nil }, "card: a tap outside closes it"); let on = alive("card"); if !on { result(false, "card: the page FREEZES") } }

    guard open("?show=hover&hint", "Show the words") else { result(false, "hint: its page did not open again"); return }
    tap(w); _ = until(4) { panel() != nil }; pause(1); shot("hint-shown")
    if let n = button("Save"), let p = panel() { result(abs(n.y - p.y - p.h - 6) < 1.5 && (abs(p.x + p.w / 2 - n.x - n.w / 2) < 1.5 || p.x < 1), "hint: the app opens it, \(String(format: "%.1f", n.y - p.y - p.h)) above its button") } else { result(false, "hint: the app opens it, and nothing comes") }
    tap(empty); result(until(4) { panel() == nil }, "hint: a tap outside closes it")
    pause(0.8); tap(w); _ = until(4) { panel() != nil }; pause(0.8)
    c.press(forDuration: 0.05, thenDragTo: c.withOffset(CGVector(dx: 0, dy: -60))); pause(1.5)
    result(panel() == nil, "hint: a finger that scrolls closes it")

    if open("?show=hover&v=moves", "Show the card"), let was = button("The map") {
      tap(b); _ = until(4) { panel() != nil }; pause(2.5); shot("card-page-moved")
      if let n = button("The map"), let p = panel() { result(n.y - was.y > 20 && below(n, p, by: 8), "card: the page moves by \(n.y - was.y), and the card stands \(gap(n, p))") } else { result(false, "card: the page moves, and the card is gone") }
    }
  }

  /// Can this check see the fault it is for? On iOS 18.2 a bare page with `popovertarget` freezes, and one without does not.
  func testTheFaultItself() {
    continueAfterFailure = true
    safari.launch(); pause(3)
    for (path, how) in [("bare-own.html", "its own click"), ("bare-target.html", "popovertarget")] {
      guard open(path, "start"), let b = button("start") else { continue }
      tap(b); guard until(4, { Box(state()["field"]) != nil }), let f = Box(state()["field"]) else { result(false, "bare page, \(how): does not open"); continue }
      pause(0.5); tap(f); pause(2)
      let on = alive("bare-\(how)"), said = "bare page opened by \(how): a tap in its text field, and the page \(on ? "goes on" : "FREEZES")"
      if how == "popovertarget" { env["IOS"] == "18.2" ? result(!on, said + ". On 18.2 it must freeze, or this check is blind") : mark("seen \(said)") } else { result(on, said) }
    }
  }
}
