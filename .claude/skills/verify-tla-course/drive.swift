// Opens the course in hidden windows and does what a journey says: presses, types, reads, reloads, opens a second tab.
//   drive PAGE JOURNEY.js OUT_FOLDER [WIDTHxHEIGHT]
// A journey is a list of steps. Each starts with a line “//// what happens”, and may end in [reload], [tab 2] or [1280x800].
import AppKit
import WebKit

let helpers = """
const tell = (kind, value) => window.webkit.messageHandlers.driver.postMessage([kind, value])
const sleep = ms => tell('sleep', String(ms))   // a hidden page's own timers are slowed down
const tidy = s => s.replace(/\\s+/g, ' ').trim()
const name = el => tidy(el.getAttribute('aria-label') ?? el.textContent)
const shown = el => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== 'hidden' }
const until = async (what, f, end = performance.now() + 6000) => { for (;;) { const x = f(); if (x) return x; if (performance.now() > end) throw new Error('waited 6 seconds for ' + what); await sleep(50) } }
const ok = (what, x) => { if (!x) throw new Error('not so: ' + what); return true }
const within = sel => sel ? document.querySelector(sel) ?? document.createElement('i') : document
const all = (text, sel, kind = 'a, button, [role=button], summary, input[type=radio]') => [...within(sel).querySelectorAll(kind)].filter(el => shown(el) && (text instanceof RegExp ? text.test(name(el)) : name(el) === text))
// presses what is on top at that place, as a finger would, so a covered button fails
const press = async (text, sel, n = 0) => {
  const el = await until('the button ' + text, () => all(text, sel)[n])
  if (el.disabled) throw new Error(text + ' is switched off')
  el.scrollIntoView({ block: 'center', inline: 'center' }); await sleep(60)
  const r = el.getBoundingClientRect(), top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)
  if (!top || !(el.contains(top) || top.contains(el))) throw new Error(text + ' is covered by ' + (top?.outerHTML.slice(0, 80) ?? 'the edge of the window'))
  if (el.matches('button, a, input')) el.focus()
  window.pressed_ = el.contains(top) ? top : el; await tell('press', ''); await sleep(60)
}
const field = (label, sel) => until('the field ' + label, () => [...within(sel).querySelectorAll('input, textarea')].filter(el => shown(el) && (el.getAttribute('aria-label') ?? tidy(el.closest('label')?.firstChild?.textContent ?? '')) === label)[0])
const type = async (label, text, sel) => { const el = await field(label, sel); el.focus(); el.select(); document.execCommand('insertText', false, text); await sleep(60); if (el.value !== text) throw new Error('typed ' + text + ' and found ' + el.value) }
const key = async (k, more = {}) => { document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true, ...more })); await sleep(80) }
const text = sel => tidy(within(sel).innerText ?? document.body.innerText)
const see = (t, sel) => until('the words ' + t, () => t instanceof RegExp ? t.test(text(sel)) : text(sel).includes(t))
const gone = (t, sel) => until(t + ' to go away', () => !text(sel).includes(t))
// a lesson is ready when its last machine can be moved
const go = async route => { location.hash = route; await sleep(150); await until('the lesson to be ready', () => !document.querySelector('.lesson[aria-busy]')) }
// a hidden page doesn't move its drawings, so they are put where they were going before the picture is taken
const shot = name => { for (const a of document.getAnimations()) try { a.finish() } catch {} return tell('shot', name) }
const give = file => tell('give', file)
const files = () => tell('files', '')
"""

@MainActor final class Tab: NSObject, WKNavigationDelegate, WKUIDelegate, WKScriptMessageHandlerWithReply, WKDownloadDelegate {
    let view: WKWebView, window: NSWindow, out: URL
    var loaded: CheckedContinuation<Void, Never>?
    static var give: URL?

    init(_ store: WKWebsiteDataStore, _ size: NSSize, _ out: URL) {
        let config = WKWebViewConfiguration()
        config.websiteDataStore = store
        config.userContentController.addUserScript(WKUserScript(source: "window.errors_=[];addEventListener('error',e=>errors_.push(String(e.message)));addEventListener('unhandledrejection',e=>errors_.push(String(e.reason)))", injectionTime: .atDocumentStart, forMainFrameOnly: true))
        view = WKWebView(frame: NSRect(origin: .zero, size: size), configuration: config)
        window = NSWindow(contentRect: NSRect(x: -20000, y: -20000, width: size.width, height: size.height), styleMask: .borderless, backing: .buffered, defer: false)
        window.isReleasedWhenClosed = false
        self.out = out
        super.init()
        config.userContentController.addScriptMessageHandler(self, contentWorld: .page, name: "driver")
        window.contentView = view
        window.orderBack(nil)
        view.navigationDelegate = self
        view.uiDelegate = self
    }
    func open(_ page: URL) async {
        await withCheckedContinuation { c in loaded = c; view.loadFileURL(page, allowingReadAccessTo: page.deletingLastPathComponent()) }
        try? await Task.sleep(for: .milliseconds(400))
    }
    func webView(_ v: WKWebView, didFinish n: WKNavigation!) { loaded?.resume(); loaded = nil }
    // answered at once: the page waits for this answer when a link goes to another place in the same page
    func webView(_ v: WKWebView, decidePolicyFor a: WKNavigationAction, decisionHandler: @escaping @MainActor (WKNavigationActionPolicy) -> Void) {
        decisionHandler(a.shouldPerformDownload ? .download : a.request.url?.isFileURL == true ? .allow : .cancel)   // nothing here goes to the internet
    }
    func webView(_ v: WKWebView, navigationAction a: WKNavigationAction, didBecome d: WKDownload) { d.delegate = self }
    func download(_ d: WKDownload, decideDestinationUsing r: URLResponse, suggestedFilename n: String) async -> URL? {
        let to = out.appendingPathComponent(n)
        try? FileManager.default.removeItem(at: to)
        return to
    }
    func webView(_ v: WKWebView, runOpenPanelWith p: WKOpenPanelParameters, initiatedByFrame f: WKFrameInfo) async -> [URL]? { Tab.give.map { [$0] } }
    func userContentController(_ c: WKUserContentController, didReceive m: WKScriptMessage) async -> (Any?, String?) {
        guard let a = m.body as? [String], a.count == 2 else { return (nil, "bad message") }
        switch a[0] {
        case "shot":
            guard let image = try? await view.takeSnapshot(configuration: nil), let tiff = image.tiffRepresentation,
                  let png = NSBitmapImageRep(data: tiff)?.representation(using: .png, properties: [:]) else { return (nil, "no picture") }
            try? png.write(to: out.appendingPathComponent(a[1] + ".png"))
            return (a[1], nil)
        // done from here, WebKit takes it for the reader's own press, and only then does it open a file chooser
        case "press": _ = try? await view.evaluateJavaScript("pressed_.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, view: window })); 0"); return ("", nil)
        case "give": Tab.give = out.appendingPathComponent(a[1]); return (a[1], nil)
        case "sleep": try? await Task.sleep(for: .milliseconds(Int(a[1]) ?? 0)); return ("", nil)
        case "files": return ((try? FileManager.default.contentsOfDirectory(atPath: out.path)) ?? [], nil)
        default: return (nil, "unknown message")
        }
    }
}

@main struct Main {
    @MainActor static func main() async {
        NSApplication.shared.setActivationPolicy(.prohibited)
        setvbuf(stdout, nil, _IOLBF, 0)
        let a = CommandLine.arguments
        guard a.count > 3, let journey = try? String(contentsOfFile: a[2], encoding: .utf8) else { print("drive PAGE JOURNEY.js OUT_FOLDER [WIDTHxHEIGHT]"); exit(2) }
        let page = URL(fileURLWithPath: a[1]), out = URL(fileURLWithPath: a[3])
        func size(_ s: Substring) -> NSSize { let p = s.split(separator: "x").map { Double($0)! }; return NSSize(width: p[0], height: p[1]) }
        var now = size(Substring(a.count > 4 ? a[4] : "1280x800"))
        try? FileManager.default.createDirectory(at: out, withIntermediateDirectories: true)
        let store = WKWebsiteDataStore.nonPersistent()
        var tabs: [Int: Tab] = [:], failed = 0
        for part in journey.components(separatedBy: "\n//// ").dropFirst() {
            let cut = part.firstIndex(of: "\n") ?? part.endIndex
            var title = String(part[..<cut]), which = 1, reload = false
            for m in title.matches(of: /\[([^\]]+)\]/) {
                if m.1 == "reload" { reload = true }
                else if m.1.hasPrefix("tab ") { which = Int(m.1.dropFirst(4))! }
                else { now = size(m.1); tabs[1]?.window.setContentSize(now) }
            }
            title = title.replacing(/\ *\[[^\]]+\]/, with: "")
            if tabs[which] == nil { tabs[which] = Tab(store, now, out); await tabs[which]!.open(page) }
            else if reload { await tabs[which]!.open(page) }
            let tab = tabs[which]!
            var line = ""
            do {
                let r = try await tab.view.callAsyncJavaScript(helpers + part[cut...] + "\n", contentWorld: .page)
                let errors = try await tab.view.callAsyncJavaScript("return errors_.splice(0).join('; ')", contentWorld: .page) as? String ?? ""
                if errors.isEmpty { line = "ok    \(title)" + (r is NSNull || r == nil ? "" : "  → \(r!)") } else { failed += 1; line = "FAIL  \(title)\n      the page threw: \(errors)" }
            } catch {
                failed += 1
                let info = (error as NSError).userInfo
                line = "FAIL  \(title)\n      \(info["WKJavaScriptExceptionMessage"] ?? error.localizedDescription)"
            }
            print(line)
        }
        exit(failed > 0 ? 1 : 0)
    }
}
