import UIKit
import AVFoundation

@main
final class AppDelegate: UIResponder, UIApplicationDelegate {

    func application(_ application: UIApplication,
                     didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]?) -> Bool {
        // Keep web/radio audio playing in the background and alongside CarPlay.
        try? AVAudioSession.sharedInstance().setCategory(.playback, mode: .default)
        // Register the play/pause remote commands now, so the car's Play button works even
        // before anything has been played in this launch (it plays the last station).
        _ = AudioPlayer.shared
        return true
    }

    func application(_ application: UIApplication,
                     configurationForConnecting connectingSceneSession: UISceneSession,
                     options: UIScene.ConnectionOptions) -> UISceneConfiguration {
        if connectingSceneSession.role == CarWindowSceneDelegate.role {
            let config = UISceneConfiguration(name: "CarScreen", sessionRole: connectingSceneSession.role)
            config.delegateClass = CarWindowSceneDelegate.self
            return config
        }
        if connectingSceneSession.role == .carTemplateApplication {
            let config = UISceneConfiguration(name: "CarPlay", sessionRole: connectingSceneSession.role)
            config.delegateClass = CarPlaySceneDelegate.self
            return config
        }
        let config = UISceneConfiguration(name: "Default", sessionRole: connectingSceneSession.role)
        config.delegateClass = SceneDelegate.self
        return config
    }
}
