import CarPlay
import UIKit

/// CarPlay audio app: Thai radio, international, recent and favourite stations -> Now Playing.
/// Uses only audio-app templates (tab bar, list, now playing), as Apple requires
/// for the com.apple.developer.carplay-audio entitlement.
///
/// With the navigation entitlement (com.apple.developer.carplay-maps) CarPlay instead hands the
/// app a window to draw in, and the whole GooDoo web app is shown there (CarWebViewController),
/// like on Android Auto. Our team doesn't hold that entitlement yet, so only Simulator builds
/// get this mode (GooDoo/GooDoo-CarSim.entitlements).
final class CarPlaySceneDelegate: UIResponder, CPTemplateApplicationSceneDelegate, CPSessionConfigurationDelegate {

    private var interfaceController: CPInterfaceController?
    private var thaiTemplate: CPListTemplate?
    private var recentTemplate: CPListTemplate?
    private var favoriteTemplate: CPListTemplate?
    private var libraryObserver: NSObjectProtocol?
    private var carWindow: CPWindow?
    private var carWeb: CarWebViewController?
    private var session: CPSessionConfiguration?

    // MARK: - Full GooDoo web on the car screen (navigation-app window)

    func templateApplicationScene(_ templateApplicationScene: CPTemplateApplicationScene,
                                  didConnect interfaceController: CPInterfaceController, to window: CPWindow) {
        self.interfaceController = interfaceController
        let web = CarWebViewController()
        window.rootViewController = web
        carWindow = window
        carWeb = web

        // A navigation app's root template must be a map template; it only carries buttons here.
        let map = CPMapTemplate()
        map.automaticallyHidesNavigationBar = false
        let radio = CPBarButton(title: "วิทยุ") { [weak self] _ in self?.showRadioList() }
        map.trailingNavigationBarButtons = [radio]
        interfaceController.setRootTemplate(map, animated: false, completion: nil)

        session = CPSessionConfiguration(delegate: self)
        updateDriving()
        resumeIfInterrupted()
    }

    func templateApplicationScene(_ templateApplicationScene: CPTemplateApplicationScene,
                                  didDisconnect interfaceController: CPInterfaceController, from window: CPWindow) {
        rememberIfInterrupted()
        window.rootViewController = nil
        carWindow = nil
        carWeb = nil
        session = nil
        self.interfaceController = nil
        thaiTemplate = nil
    }

    /// CarPlay limits keyboards and long lists while the car is moving: treat that as driving.
    private func updateDriving() {
        let limited = session?.limitedUserInterfaces ?? []
        carWeb?.setDriving(limited.contains(.keyboard))
    }

    func sessionConfiguration(_ sessionConfiguration: CPSessionConfiguration,
                              limitedUserInterfacesChanged limitedUserInterfaces: CPLimitableUserInterface) {
        updateDriving()
    }

    /// Thai radio as a CarPlay list on top of the web screen (the web's ฟังในรถ works too).
    private func showRadioList() {
        let thai = CPListTemplate(title: "วิทยุไทย", sections: [loadingSection()])
        thaiTemplate = thai
        interfaceController?.pushTemplate(thai, animated: true, completion: nil)
        loadThaiStations()
    }

    func templateApplicationScene(_ templateApplicationScene: CPTemplateApplicationScene,
                                  didConnect interfaceController: CPInterfaceController) {
        self.interfaceController = interfaceController

        let thai = CPListTemplate(title: "วิทยุไทย", sections: [loadingSection()])
        thai.tabTitle = "วิทยุไทย"
        thai.tabImage = UIImage(systemName: "dot.radiowaves.left.and.right")
        thaiTemplate = thai

        let intl = CPListTemplate(title: "ต่างประเทศ", sections: [section(for: Config.intlStations)])
        intl.tabTitle = "ต่างประเทศ"
        intl.tabImage = UIImage(systemName: "globe")

        let recent = CPListTemplate(title: "ล่าสุด", sections: [])
        recent.tabTitle = "ล่าสุด"
        recent.tabImage = UIImage(systemName: "clock")
        recent.emptyViewTitleVariants = ["ยังไม่มีสถานีที่ฟัง"]
        recent.emptyViewSubtitleVariants = ["สถานีที่เปิดฟังจะขึ้นที่นี่"]
        recentTemplate = recent

        let favorite = CPListTemplate(title: "โปรด", sections: [])
        favorite.tabTitle = "โปรด"
        favorite.tabImage = UIImage(systemName: "star")
        favorite.emptyViewTitleVariants = ["ยังไม่มีสถานีโปรด"]
        favorite.emptyViewSubtitleVariants = ["แตะ ☆ ในหน้ากำลังเล่นเพื่อเพิ่ม"]
        favoriteTemplate = favorite

        // CarPlay audio apps get at most 4 tabs (CPTabBarTemplate.maximumTabCount).
        let tabs = CPTabBarTemplate(templates: [thai, intl, recent, favorite])
        interfaceController.setRootTemplate(tabs, animated: true, completion: nil)

        libraryObserver = NotificationCenter.default.addObserver(
            forName: StationLibrary.didChange, object: nil, queue: .main
        ) { [weak self] _ in self?.reloadLibrary() }
        reloadLibrary()
        loadThaiStations()
        resumeIfInterrupted()
    }

    func templateApplicationScene(_ templateApplicationScene: CPTemplateApplicationScene,
                                  didDisconnectInterfaceController interfaceController: CPInterfaceController) {
        rememberIfInterrupted()
        self.interfaceController = nil
        thaiTemplate = nil
        recentTemplate = nil
        favoriteTemplate = nil
        if let o = libraryObserver { NotificationCenter.default.removeObserver(o) }
        libraryObserver = nil
    }

    // MARK: - Resume on connect

    /// Set when the car disconnected while a station was playing.
    private static let resumeKey = "carResumeOnConnect"

    /// Apple's CarPlay guidelines allow starting audio on our own only to resume audio that was
    /// interrupted, so this is only for "the car was switched off mid-listen". A pause the
    /// listener pressed before leaving keeps it quiet next time. Some cars send pause as they
    /// disconnect, so a pause in the last few seconds still counts as interrupted.
    private func rememberIfInterrupted() {
        let player = AudioPlayer.shared
        let pausedJustNow = player.lastUserPause.map { Date().timeIntervalSince($0) < 5 } ?? false
        let interrupted = player.current != nil && (player.isPlaying || pausedJustNow)
        UserDefaults.standard.set(interrupted, forKey: Self.resumeKey)
    }

    /// Plays the last station again if the previous drive ended while it was playing.
    private func resumeIfInterrupted() {
        guard UserDefaults.standard.bool(forKey: Self.resumeKey) else { return }
        UserDefaults.standard.set(false, forKey: Self.resumeKey)
        let player = AudioPlayer.shared
        guard !player.isPlaying, let last = player.current ?? StationLibrary.recents.first else { return }
        player.play(last)
        showNowPlaying()
    }

    // MARK: - Content

    private func loadThaiStations() {
        Task {
            let stations = await RadioBrowser.thaiStations()
            await MainActor.run {
                guard let thai = self.thaiTemplate else { return }
                if stations.isEmpty {
                    let retry = CPListItem(text: "โหลดสถานีไม่สำเร็จ", detailText: "แตะเพื่อลองใหม่")
                    retry.handler = { [weak self] _, done in
                        self?.thaiTemplate?.updateSections([self?.loadingSection() ?? CPListSection(items: [])])
                        self?.loadThaiStations()
                        done()
                    }
                    thai.updateSections([CPListSection(items: [retry])])
                } else {
                    thai.updateSections([self.section(for: stations)])
                }
            }
        }
    }

    /// Refreshes the ล่าสุด / โปรด tabs and the Now Playing star.
    private func reloadLibrary() {
        let recents = StationLibrary.recents, favorites = StationLibrary.favorites
        recentTemplate?.updateSections(recents.isEmpty ? [] : [section(for: recents)])
        favoriteTemplate?.updateSections(favorites.isEmpty ? [] : [section(for: favorites)])
        updateFavoriteButton()
    }

    /// ☆ / ★ on the Now Playing screen: adds or removes the playing station from โปรด.
    private func updateFavoriteButton() {
        guard interfaceController != nil else { return }
        let on = AudioPlayer.shared.current.map(StationLibrary.isFavorite) ?? false
        let image = UIImage(systemName: on ? "star.fill" : "star") ?? UIImage()
        let star = CPNowPlayingImageButton(image: image) { _ in
            guard let station = AudioPlayer.shared.current else { return }
            StationLibrary.toggleFavorite(station)
        }
        CPNowPlayingTemplate.shared.updateNowPlayingButtons([star])
    }

    private func loadingSection() -> CPListSection {
        CPListSection(items: [CPListItem(text: "กำลังโหลดสถานี…", detailText: nil)])
    }

    private func section(for stations: [Station]) -> CPListSection {
        let items: [CPListItem] = stations.map { station in
            let item = CPListItem(text: station.name, detailText: station.subtitle)
            item.handler = { [weak self] _, completion in
                AudioPlayer.shared.play(station)
                self?.showNowPlaying()
                completion()
            }
            return item
        }
        return CPListSection(items: items)
    }

    private func showNowPlaying() {
        guard let ic = interfaceController else { return }
        let nowPlaying = CPNowPlayingTemplate.shared
        if ic.topTemplate !== nowPlaying {
            ic.pushTemplate(nowPlaying, animated: true, completion: nil)
        }
    }
}
