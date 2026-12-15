import Foundation
import UIKit
import WebKit

private let saveKey = "networld.native.save.v3"

@main
final class AppDelegate: UIResponder, UIApplicationDelegate {
    func application(_ application: UIApplication, didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]? = nil) -> Bool {
        return true
    }
    func application(_ application: UIApplication, configurationForConnecting connectingSceneSession: UISceneSession, options: UIScene.ConnectionOptions) -> UISceneConfiguration {
        let config = UISceneConfiguration(name: "NetWorld", sessionRole: connectingSceneSession.role)
        config.delegateClass = GameSceneDelegate.self
        return config
    }
    func application(_ application: UIApplication, supportedInterfaceOrientationsFor window: UIWindow?) -> UIInterfaceOrientationMask {
        return .landscape
    }
}

final class GameSceneDelegate: UIResponder, UIWindowSceneDelegate {
    var window: UIWindow?
    func scene(_ scene: UIScene, willConnectTo session: UISceneSession, options connectionOptions: UIScene.ConnectionOptions) {
        guard let scene = scene as? UIWindowScene else { return }
        let window = UIWindow(windowScene: scene)
        window.rootViewController = GameViewController()
        window.makeKeyAndVisible()
        self.window = window
    }
    func sceneWillResignActive(_ scene: UIScene) {
        (window?.rootViewController as? GameViewController)?.flushGame()
    }
    func sceneDidEnterBackground(_ scene: UIScene) {
        (window?.rootViewController as? GameViewController)?.flushGame()
    }
}

private final class SaveBridge: NSObject, WKScriptMessageHandler {
    weak var controller: GameViewController?
    init(_ controller: GameViewController) { self.controller = controller }
    func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage) {
        guard message.name == "networldSave", message.frameInfo.isMainFrame,
              let payload = message.body as? String, payload.utf8.count <= 256_000,
              let data = payload.data(using: .utf8),
              let decoded = try? JSONSerialization.jsonObject(with: data) as? [String: Any],
              decoded["version"] as? Int == 3,
              decoded["done"] is [Any] else { return }
        UserDefaults.standard.set(payload, forKey: saveKey)
    }
}

final class GameViewController: UIViewController, WKNavigationDelegate, WKUIDelegate {
    private var webView: WKWebView!
    private var gameRoot: URL? { Bundle.main.resourceURL?.appendingPathComponent("Game", isDirectory: true) }
    override var prefersStatusBarHidden: Bool { true }
    override var prefersHomeIndicatorAutoHidden: Bool { true }
    override var preferredScreenEdgesDeferringSystemGestures: UIRectEdge { [.bottom, .left, .right] }
    override var supportedInterfaceOrientations: UIInterfaceOrientationMask { .landscape }
    override var preferredInterfaceOrientationForPresentation: UIInterfaceOrientation { .landscapeRight }

    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = UIColor(red: 17/255, green: 35/255, blue: 36/255, alpha: 1)
        let config = WKWebViewConfiguration()
        config.websiteDataStore = .default()
        config.allowsInlineMediaPlayback = true
        config.mediaTypesRequiringUserActionForPlayback = []
        config.defaultWebpagePreferences.allowsContentJavaScript = true
        config.preferences.isTextInteractionEnabled = false
        let bridge = WKUserContentController()
        bridge.add(SaveBridge(self), name: "networldSave")
        config.userContentController = bridge
        webView = WKWebView(frame: .zero, configuration: config)
        webView.translatesAutoresizingMaskIntoConstraints = false
        webView.isOpaque = false
        webView.backgroundColor = view.backgroundColor
        webView.scrollView.backgroundColor = view.backgroundColor
        webView.scrollView.bounces = false
        webView.scrollView.alwaysBounceVertical = false
        webView.scrollView.alwaysBounceHorizontal = false
        webView.scrollView.contentInsetAdjustmentBehavior = .never
        webView.scrollView.minimumZoomScale = 1
        webView.scrollView.maximumZoomScale = 1
        webView.scrollView.pinchGestureRecognizer?.isEnabled = false
        webView.allowsBackForwardNavigationGestures = false
        webView.allowsLinkPreview = false
        webView.navigationDelegate = self
        webView.uiDelegate = self
        if #available(iOS 16.4, *) { webView.isInspectable = false }
        view.addSubview(webView)
        NSLayoutConstraint.activate([
            webView.leadingAnchor.constraint(equalTo: view.leadingAnchor),
            webView.trailingAnchor.constraint(equalTo: view.trailingAnchor),
            webView.topAnchor.constraint(equalTo: view.topAnchor),
            webView.bottomAnchor.constraint(equalTo: view.bottomAnchor)
        ])
        loadGame()
    }

    private func loadGame() {
        guard let root = gameRoot else { showError("No se encontraron los archivos del juego."); return }
        let startURL = root.appendingPathComponent("index.html")
        guard FileManager.default.fileExists(atPath: startURL.path) else {
            showError("Faltan los archivos del juego dentro de la IPA."); return
        }
        let stored = UserDefaults.standard.string(forKey: saveKey)
        let jsLiteral: String
        if let stored = stored, let data = try? JSONEncoder().encode(stored), let encoded = String(data: data, encoding: .utf8) {
            jsLiteral = encoded
        } else { jsLiteral = "null" }
        let scripts = webView.configuration.userContentController
        scripts.removeAllUserScripts()
        scripts.addUserScript(WKUserScript(source: "window.__NETWORLD_NATIVE_SAVE__ = " + jsLiteral + "; window.__NETWORLD_NATIVE__ = true;", injectionTime: .atDocumentStart, forMainFrameOnly: true))
        webView.loadFileURL(startURL, allowingReadAccessTo: root)
    }
    func flushGame() {
        webView?.evaluateJavaScript("window.__NETWORLD_FLUSH__?.()") { _, _ in }
    }

    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) { loadGame() }
    func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) {
        if (error as NSError).code == NSURLErrorCancelled { return }
        showError("No se pudo iniciar NETWORLD. Puedes volver a intentar.")
    }
    func webView(_ webView: WKWebView, decidePolicyFor navigationAction: WKNavigationAction, decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        guard let requested = navigationAction.request.url else { decisionHandler(.cancel); return }
        if requested.isFileURL, let root = gameRoot, requested.standardizedFileURL.path.hasPrefix(root.standardizedFileURL.path + "/") {
            decisionHandler(.allow)
        } else if requested.absoluteString == "about:blank" {
            decisionHandler(.allow)
        } else { decisionHandler(.cancel) }
    }

    private func showError(_ message: String) {
        guard presentedViewController == nil else { return }
        let dialog = UIAlertController(title: "NETWORLD", message: message, preferredStyle: .alert)
        dialog.addAction(UIAlertAction(title: "Reintentar", style: .default) { [weak self] _ in self?.loadGame() })
        present(dialog, animated: true)
    }
    func webView(_ webView: WKWebView, runJavaScriptConfirmPanelWithMessage message: String, initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping (Bool) -> Void) {
        let dialog = UIAlertController(title: "NETWORLD", message: message, preferredStyle: .alert)
        dialog.addAction(UIAlertAction(title: "Cancelar", style: .cancel) { _ in completionHandler(false) })
        dialog.addAction(UIAlertAction(title: "Confirmar", style: .destructive) { _ in completionHandler(true) })
        present(dialog, animated: true)
    }
    func webView(_ webView: WKWebView, runJavaScriptAlertPanelWithMessage message: String, initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping () -> Void) {
        let dialog = UIAlertController(title: "NETWORLD", message: message, preferredStyle: .alert)
        dialog.addAction(UIAlertAction(title: "Aceptar", style: .default) { _ in completionHandler() })
        present(dialog, animated: true)
    }
}
