import UIKit
import WebKit

private final class HavvaSchemeHandler: NSObject, WKURLSchemeHandler {
    private lazy var htmlData: Data = {
        if let url = Bundle.main.url(forResource: "HavvaSimulator", withExtension: "html"),
           let data = try? Data(contentsOf: url, options: .mappedIfSafe) {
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

// Custom WKWebView that completely suppresses iOS Copy/Paste/Lookup/Edit callouts
private final class GameWebView: WKWebView {
    override func canPerformAction(_ action: Selector, withSender sender: Any?) -> Bool {
        return false
    }

    override func buildMenu(with builder: UIMenuBuilder) {
        if #available(iOS 16.0, *) {
            builder.remove(menu: .lookup)
            builder.remove(menu: .share)
            builder.remove(menu: .standardEdit)
            builder.remove(menu: .replace)
        }
        super.buildMenu(with: builder)
    }
}

final class GameViewController: UIViewController, WKNavigationDelegate, UIScrollViewDelegate {
    private var webView: GameWebView!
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
        if #available(iOS 15.0, *) {
            config.preferences.isTextInteractionEnabled = false
        }

        // Inject native touch-callout & text-selection lock before document parses
        let lockJS = """
        (function(){
          var s=document.createElement('style');
          s.textContent='html,body,*,button,div,span,p,h1,h2,h3,img,svg,canvas{-webkit-user-select:none!important;user-select:none!important;-webkit-touch-callout:none!important;-webkit-user-drag:none!important;-webkit-tap-highlight-color:transparent!important}input[type=range]{-webkit-user-select:auto!important}';
          (document.head||document.documentElement).appendChild(s);
          ['contextmenu','selectstart','dragstart','gesturestart','gesturechange','gestureend'].forEach(function(ev){
            window.addEventListener(ev,function(e){if(!e.target||e.target.tagName!=='INPUT')e.preventDefault();},{passive:false,capture:true});
          });
        })();
        """
        let script = WKUserScript(source: lockJS, injectionTime: .atDocumentStart, forMainFrameOnly: false)
        config.userContentController.addUserScript(script)

        let wv = GameWebView(frame: view.bounds, configuration: config)
        wv.autoresizingMask = [.flexibleWidth, .flexibleHeight]
        wv.isOpaque = false
        wv.backgroundColor = view.backgroundColor
        wv.scrollView.backgroundColor = view.backgroundColor
        wv.scrollView.isScrollEnabled = false
        wv.scrollView.bounces = false
        wv.scrollView.bouncesZoom = false
        wv.scrollView.minimumZoomScale = 1.0
        wv.scrollView.maximumZoomScale = 1.0
        wv.scrollView.zoomScale = 1.0
        wv.scrollView.delaysContentTouches = false
        wv.scrollView.canCancelContentTouches = false
        wv.scrollView.contentInsetAdjustmentBehavior = .never
        wv.scrollView.panGestureRecognizer.isEnabled = false
        wv.scrollView.pinchGestureRecognizer?.isEnabled = false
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

    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        disableSelectionGestures(in: webView)
    }

    private func disableSelectionGestures(in view: UIView) {
        if let recognizers = view.gestureRecognizers {
            for gr in recognizers {
                let name = String(describing: type(of: gr))
                if gr is UILongPressGestureRecognizer || name.contains("Highlight") || name.contains("Selection") || name.contains("Loupe") {
                    gr.isEnabled = false
                }
            }
        }
        for sub in view.subviews {
            disableSelectionGestures(in: sub)
        }
    }

    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
        // Reload cleanly only once on memory termination; avoid aggressive loop
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.25) {
            if let url = URL(string: "havva://app/index.html") {
                webView.load(URLRequest(url: url))
            }
        }
    }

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
