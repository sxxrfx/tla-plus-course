// Opens a page the way a reader's browser does, in a hidden window with nothing cached, and
// prints how long it took to show text and how much memory its web process holds.
//   swiftc -O -parse-as-library tools/measure.swift -o work/measure
//   work/measure dist/index.html 7 [WIDTHxHEIGHT]
import AppKit
import WebKit

func footprint(_ pid: pid_t) -> Double {
    var info = rusage_info_v4()
    let ok = withUnsafeMutablePointer(to: &info) {
        $0.withMemoryRebound(to: rusage_info_t?.self, capacity: 1) { proc_pid_rusage(pid, RUSAGE_INFO_V4, $0) }
    }
    return ok == 0 ? Double(info.ri_phys_footprint) / 1_048_576 : .nan
}

@MainActor final class Run: NSObject, WKNavigationDelegate {
    let url: URL, size: NSSize
    var done: CheckedContinuation<Void, Never>?
    init(_ url: URL, _ size: NSSize) { self.url = url; self.size = size }
    func webView(_ v: WKWebView, didFinish n: WKNavigation!) { done?.resume(); done = nil }

    func once() async -> [String: Double] {
        let config = WKWebViewConfiguration()
        config.websiteDataStore = .nonPersistent()
        let view = WKWebView(frame: NSRect(origin: .zero, size: size), configuration: config)
        let window = NSWindow(contentRect: NSRect(x: -20000, y: -20000, width: size.width, height: size.height),
                              styleMask: .borderless, backing: .buffered, defer: false)
        window.isReleasedWhenClosed = false
        window.contentView = view
        window.orderBack(nil)
        view.navigationDelegate = self
        await withCheckedContinuation { c in
            done = c
            if url.isFileURL { view.loadFileURL(url, allowingReadAccessTo: url.deletingLastPathComponent()) }
            else { view.load(URLRequest(url: url)) }
        }
        try? await Task.sleep(for: .seconds(3))
        let js = """
        const nav = performance.getEntriesByType('navigation')[0] || {}
        const paint = performance.getEntriesByName('first-contentful-paint')[0]
        return { paint: paint ? paint.startTime : -1, ready: nav.domContentLoadedEventEnd || -1, load: nav.loadEventEnd || -1,
                 nodes: document.getElementsByTagName('*').length }
        """
        var out = (try? await view.callAsyncJavaScript(js, contentWorld: .page)) as? [String: Double] ?? [:]
        if let pid = view.value(forKey: "_webProcessIdentifier") as? pid_t { out["memory"] = footprint(pid) }
        window.close()
        return out
    }
}

@main struct Main {
    @MainActor static func main() async {
        NSApplication.shared.setActivationPolicy(.prohibited)
        let a = CommandLine.arguments
        let url = a[1].hasPrefix("http") ? URL(string: a[1])! : URL(fileURLWithPath: a[1])
        let runs = Int(a[2])!
        let wh = (a.count > 3 ? a[3] : "1280x800").split(separator: "x").map { Double($0)! }
        var rows: [[String: Double]] = []
        for i in 0...runs {
            let r = await Run(url, NSSize(width: wh[0], height: wh[1])).once()
            if i > 0 { rows.append(r) }   // the first run warms the disk cache for both pages alike
        }
        for key in ["paint", "ready", "load", "nodes", "memory"] {
            let v = rows.compactMap { $0[key] }.sorted()
            guard !v.isEmpty else { continue }
            print("\(key): median \(String(format: "%.1f", v[v.count / 2])) from \(String(format: "%.1f", v.first!)) to \(String(format: "%.1f", v.last!)) (\(v.count) runs)")
        }
    }
}
