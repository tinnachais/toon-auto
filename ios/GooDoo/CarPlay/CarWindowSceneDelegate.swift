import UIKit

/// The car screen as a plain window scene (`UIWindowSceneSessionRoleCarPlay`), so GooDoo draws
/// the whole car screen itself: the web app and the navigation map (CarScreenController).
///
/// This scene role is not in Apple's public SDK (UIKit only exports `_UIWindowSceneSessionRoleCarPlay`
/// privately); other App Store apps use it, but Apple may stop it in any iOS update, and App Review
/// may reject an app that relies on it (guideline 2.5.1). Without it, CarPlay uses the audio
/// templates in CarPlaySceneDelegate. See ios/README.md.
final class CarWindowSceneDelegate: UIResponder, UIWindowSceneDelegate {

    static let role = UISceneSession.Role(rawValue: "UIWindowSceneSessionRoleCarPlay")

    var window: UIWindow?
    private var screen: CarScreenController?

    func scene(_ scene: UIScene, willConnectTo session: UISceneSession,
               options connectionOptions: UIScene.ConnectionOptions) {
        guard let windowScene = scene as? UIWindowScene else { return }
        let window = UIWindow(windowScene: windowScene)
        let screen = CarScreenController()
        window.rootViewController = screen
        window.overrideUserInterfaceStyle = .dark
        window.makeKeyAndVisible()
        self.window = window
        self.screen = screen
    }

    func sceneDidDisconnect(_ scene: UIScene) {
        screen?.disconnect()
        screen = nil
        window = nil
    }
}
