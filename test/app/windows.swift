// Opens the built course in hidden windows and does what test/app/features.js says. One program, three readers at a time, each with empty data of its own.
//   windows PAGE FEATURES.js [--pictures FOLDER] [--stop] [NAME…]     --stop ends at the first thing that is wrong
import AppKit
import WebKit

struct Step: Decodable { let title: String, reload: Bool, tab: Int, size: [Double]? }
struct Feature: Decodable { let name: String, steps: [Step] }

@MainActor final class Tab: NSObject, WKNavigationDelegate, WKUIDelegate, WKScriptMessageHandlerWithReply, WKDownloadDelegate {
    let view: WKWebView, window: NSWindow, reader: Reader
    var opened: CheckedContinuation<Void, Never>?

    init(_ reader: Reader) {
        self.reader = reader
        let config = WKWebViewConfiguration()
        config.websiteDataStore = reader.store
        config.userContentController.addUserScript(WKUserScript(source: reader.script, injectionTime: .atDocumentStart, forMainFrameOnly: true))
        view = WKWebView(frame: NSRect(origin: .zero, size: reader.size), configuration: config)
        window = NSWindow(contentRect: NSRect(origin: NSPoint(x: -20000, y: -20000), size: reader.size), styleMask: .borderless, backing: .buffered, defer: false)
        super.init()
        // the page must not notice that nobody can see it, or WebKit slows its clock down
        let awake = NSSelectorFromString("_setWindowOcclusionDetectionEnabled:")
        if view.responds(to: awake) { typealias Set = @convention(c) (AnyObject, Selector, Bool) -> Void; unsafeBitCast(view.method(for: awake), to: Set.self)(view, awake, false) }
        config.userContentController.addScriptMessageHandler(self, contentWorld: .page, name: "driver")
        window.isReleasedWhenClosed = false
        window.contentView = view
        window.orderBack(nil)
        view.navigationDelegate = self
        view.uiDelegate = self
    }
    /// Done when the course itself says that it stands.
    func open() async { await withCheckedContinuation { c in opened = c; view.loadFileURL(reader.page, allowingReadAccessTo: reader.page.deletingLastPathComponent()) } }
    func close() { view.configuration.userContentController.removeAllScriptMessageHandlers(); window.close() }

    // answered at once: the page waits for this answer when a link goes to another place in the same page
    func webView(_ v: WKWebView, decidePolicyFor a: WKNavigationAction, decisionHandler: @escaping @MainActor (WKNavigationActionPolicy) -> Void) {
        decisionHandler(a.shouldPerformDownload ? .download : a.request.url?.isFileURL == true ? .allow : .cancel)   // nothing here goes to the internet
    }
    func webView(_ v: WKWebView, navigationAction a: WKNavigationAction, didBecome d: WKDownload) { d.delegate = self }
    func download(_ d: WKDownload, decideDestinationUsing r: URLResponse, suggestedFilename n: String) async -> URL? { reader.saving = reader.folder.appendingPathComponent(n); try? FileManager.default.removeItem(at: reader.saving!); return reader.saving }
    func downloadDidFinish(_ d: WKDownload) { reader.saved.append(reader.saving!); reader.wants?.resume(); reader.wants = nil }
    func webView(_ v: WKWebView, runOpenPanelWith p: WKOpenPanelParameters, initiatedByFrame f: WKFrameInfo) async -> [URL]? { [reader.folder.appendingPathComponent("given.json")] }

    func userContentController(_ c: WKUserContentController, didReceive m: WKScriptMessage) async -> (Any?, String?) {
        guard let a = m.body as? [String], a.count == 2 else { return (nil, "bad message") }
        switch a[0] {
        case "open": opened?.resume(); opened = nil
        // done from here, WebKit takes it for the reader's own press, and only then does it open a file chooser
        case "press": _ = try? await view.evaluateJavaScript("pressed_.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, view: window })); 0")
        case "give": try? a[1].write(to: reader.folder.appendingPathComponent("given.json"), atomically: true, encoding: .utf8)
        case "file":
            if reader.saved.isEmpty { await withCheckedContinuation { reader.wants = $0 } }
            let f = reader.saved.removeFirst()
            return ([f.lastPathComponent, (try? String(contentsOf: f, encoding: .utf8)) ?? ""], nil)
        case "wait": try? await Task.sleep(for: .milliseconds(Int(a[1]) ?? 0))
        case "picture":
            guard let to = Reader.pictures else { break }
            if let image = try? await view.takeSnapshot(configuration: nil), let tiff = image.tiffRepresentation { try? NSBitmapImageRep(data: tiff)?.representation(using: .png, properties: [:])?.write(to: to.appendingPathComponent(a[1] + ".png")) }
        default: return (nil, "unknown message")
        }
        return ("", nil)
    }
}

/// Somebody who opens the course with nothing saved. The windows stay from one feature to the next, and what was saved is thrown away.
@MainActor final class Reader {
    static var pictures: URL?
    let store = WKWebsiteDataStore.nonPersistent(), page: URL, script: String, folder: URL
    var size = NSSize(width: 1280, height: 800), tabs: [Int: Tab] = [:], saved: [URL] = [], saving: URL?, wants: CheckedContinuation<Void, Never>?
    init(_ page: URL, _ script: String, _ number: Int) {
        self.page = page; self.script = script
        folder = FileManager.default.temporaryDirectory.appendingPathComponent("tla-course-\(getpid())-\(number)")
        try? FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
    }
    func leave() { tabs.values.forEach { $0.close() }; try? FileManager.default.removeItem(at: folder) }

    func play(_ f: Feature, _ number: Int) async -> [String] {
        var bad: [String] = []
        size = NSSize(width: 1280, height: 800)
        // a page saves once more when it is left, so it is first told not to
        if let t = tabs[1] { _ = try? await t.view.callAsyncJavaScript("localStorage.clear(); Storage.prototype.setItem = () => {}", contentWorld: .page) }
        // two tabs hear of each other only in windows that are new: WebKit stops telling a page that was loaded again
        for (n, tab) in tabs where n != 1 || f.steps.contains(where: { $0.tab > 1 }) { tab.close(); tabs[n] = nil }
        for (i, s) in f.steps.enumerated() {
            if let z = s.size { size = NSSize(width: z[0], height: z[1]) }
            let fresh = tabs[s.tab] == nil, tab = tabs[s.tab] ?? Tab(self)
            tabs[s.tab] = tab
            if tab.window.contentView!.frame.size != size { tab.window.setContentSize(size) }
            if fresh || s.reload || i == 0 { await tab.open() }
            do {
                let r = try await tab.view.callAsyncJavaScript("return await play_(\(number), \(i))", contentWorld: .page) as? String
                if let r { bad.append("\(f.name): \(s.title)\n    \(r)") }
            } catch { bad.append("\(f.name): \(s.title)\n    \((error as NSError).userInfo["WKJavaScriptExceptionMessage"] ?? error.localizedDescription)") }
            if !bad.isEmpty { if Reader.pictures != nil { _ = await tab.userContentController(WKUserContentController(), didReceive: Picture("failed " + f.name)) }; break }   // what comes later in a feature stands on what came before
        }
        return bad
    }
}
final class Picture: WKScriptMessage { let text: String; init(_ t: String) { text = t }; override var body: Any { ["picture", text] } }

@main struct Main {
    @MainActor static func main() async {
        NSApplication.shared.setActivationPolicy(.prohibited)
        var a = Array(CommandLine.arguments.dropFirst())
        if let i = a.firstIndex(of: "--pictures"), i + 1 < a.count { Reader.pictures = URL(fileURLWithPath: a[i + 1]); try? FileManager.default.createDirectory(at: Reader.pictures!, withIntermediateDirectories: true); a.removeSubrange(i...i + 1) }
        var stop = false; if let i = a.firstIndex(of: "--stop") { stop = true; a.remove(at: i) }
        guard a.count > 1, let script = try? String(contentsOfFile: a[1], encoding: .utf8) else { print("windows PAGE FEATURES.js [--pictures FOLDER] [NAME…]"); exit(2) }
        let began = Date(), page = URL(fileURLWithPath: a[0]), only = a.dropFirst(2)
        let readers = (1...3).map { Reader(page, script, $0) }
        // the list of features comes from the file itself, read by a page
        let first = Tab(readers[0]); readers[0].tabs[1] = first; await first.open()
        guard let list = try? await first.view.callAsyncJavaScript("return JSON.stringify(features_)", contentWorld: .page) as? String, let features = try? JSONDecoder().decode([Feature].self, from: Data(list.utf8)) else { print("I can’t read the features."); exit(2) }
        var todo = features.enumerated().filter { f in only.isEmpty || only.contains { f.element.name.hasPrefix($0) } }, bad: [String] = [], steps = 0, times: [(String, Double)] = []
        let many = todo.count
        if todo.isEmpty { bad.append("There is no such feature.") }
        await withTaskGroup(of: Void.self) { group in
            for r in readers { group.addTask { @MainActor in
                while !todo.isEmpty && !(stop && !bad.isEmpty) { let (n, f) = todo.removeFirst(), t = Date(); bad += await r.play(f, n); steps += f.steps.count; times.append((f.name, Date().timeIntervalSince(t))) }
            } }
        }
        readers.forEach { $0.leave() }
        if ProcessInfo.processInfo.environment["SLOW"] != nil { for (n, t) in times.sorted(by: { $0.1 > $1.1 }) { print(String(format: "%5.0f ms  %@", t * 1000, n)) } }
        bad.forEach { print("WRONG  \($0)") }
        print("app: \(many) features, \(steps) steps, \(bad.count) wrong, \(String(format: "%.2f", Date().timeIntervalSince(began))) s")
        exit(bad.isEmpty ? 0 : 1)
    }
}
