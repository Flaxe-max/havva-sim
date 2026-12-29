import UIKit
import WebKit

private final class HavvaSchemeHandler: NSObject, WKURLSchemeHandler {
    private lazy var htmlData: Data = {
        if let url = Bundle.main.url(forResource: "HavvaSimulator", withExtension: "html"),
           let data = try? Data(contentsOf: url) {
            return data
        }
        return Data("<html><body style='background:#050911;color:#ffd547;font-family:-apple-system;display:grid;place-items:center;height:100vh'>HavvaSimulator.html bulunamadi</body></html>".utf8)
    }()

    func webView(_ webView: WKWebView, start urlSchemeTask: WKURLSchemeTask) {
        guard let url = urlSchemeTask.request.url else { return }
        let response = HTTPURLResponse(
            url: url,
            statusCode: 200,
            httpVersion: "HTTP/1.1",
            headerFields: [
                "Content-Type": "text/html; charset=utf-8",
                "Content-Length": "\(htmlData.count)",
                "Cache-Control": "no-cache"
            ]
        )!
        urlSchemeTask.didReceive(response)
        urlSchemeTask.didReceive(htmlData)
        urlSchemeTask.didFinish()
    }

    func webView(_ webView: WKWebView, stop urlSchemeTask: WKURLSchemeTask) {}
}

final class GameViewController: UIViewController, WKNavigationDelegate, UIScrollViewDelegate {
    private var webView: WKWebView!
    private let schemeHandler = HavvaSchemeHandler()

    override var prefersStatusBarHidden: Bool { true }
    override var prefersHomeIndicatorAutoHidden: Bool { true }
    override var preferredScreenEdgesDeferringSystemGestures: UIRectEdge { .all }
    override var supportedInterfaceOrientations: UIInterfaceOrientationMask { .landscape }

    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = UIColor(red: 5.0/255.0, green: 9.0/255.0, blue: 17.0/255.0, alpha: 1.0)

        let config = WKWebViewConfiguration()
        config.setURLSchemeHandler(schemeHandler, forURLScheme: "havva")
        config.allowsInlineMediaPlayback = true
        config.mediaTypesRequiringUserActionForPlayback = []
        config.allowsAirPlayForMediaPlayback = false
        config.preferences.setValue(true, forKey: "allowFileAccessFromFileURLs")

        let wv = WKWebView(frame: view.bounds, configuration: config)
        wv.autoresizingMask = [.flexibleWidth, .flexibleHeight]
        wv.isOpaque = false
        wv.backgroundColor = view.backgroundColor
        wv.scrollView.backgroundColor = view.backgroundColor
        wv.scrollView.isScrollEnabled = false
        wv.scrollView.bounces = false
        wv.scrollView.contentInsetAdjustmentBehavior = .never
        wv.scrollView.delegate = self
        wv.allowsBackForwardNavigationGestures = false
        wv.allowsLinkPreview = false
        wv.navigationDelegate = self

        view.addSubview(wv)
        self.webView = wv

        if let url = URL(string: "havva://app/index.html") {
            wv.load(URLRequest(url: url))
        }
    }

    func viewForZooming(in scrollView: UIScrollView) -> UIView? { nil }

    func webView(
        _ webView: WKWebView,
        decidePolicyFor navigationAction: WKNavigationAction,
        decisionHandler: @escaping (WKNavigationActionPolicy) -> Void
    ) {
        if navigationAction.request.url?.scheme == "havva" {
            decisionHandler(.allow)
        } else {
            decisionHandler(.cancel)
        }
    }
}
