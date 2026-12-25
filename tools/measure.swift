// Opens pages the way a reader's browser does, in a hidden window with nothing cached, one after the other in turns.
// Prints how long each took to show its first text, and how much memory its web process holds three seconds later.
//   swiftc -O -parse-as-library tools/measure.swift -o work/measure
//   work/measure RUNS 1280x800 PAGE.html [PAGE.html#lesson/13] …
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
            view.loadFileURL(url, allowingReadAccessTo: url.deletingLastPathComponent())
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
        let a = CommandLine.arguments, runs = Int(a[1])!, wh = a[2].split(separator: "x").map { Double($0)! }
        let pages = a[3...].map { p in
            let part = p.split(separator: "#", maxSplits: 1).map(String.init), file = URL(fileURLWithPath: part[0])
            return (p, part.count > 1 ? URL(string: "#" + part[1], relativeTo: file)!.absoluteURL : file)
        }
        var rows: [String: [[String: Double]]] = [:]
        // the pages take turns, so a busy moment falls on all of them; the first round only warms the disk cache
        for i in 0...runs {
            for (name, url) in pages {
                let r = await Run(url, NSSize(width: wh[0], height: wh[1])).once()
                if i > 0 { rows[name, default: []].append(r) }
            }
        }
        for (name, _) in pages {
            print(name)
            for key in ["paint", "load", "nodes", "memory"] {
                let v = rows[name]!.compactMap { $0[key] }.sorted()
                if v.isEmpty { print("  \(key): nothing was measured"); continue }
                print("  \(key): median \(String(format: "%.1f", v[v.count / 2])), from \(String(format: "%.1f", v.first!)) to \(String(format: "%.1f", v.last!)), \(v.count) runs")
            }
        }
    }
}
