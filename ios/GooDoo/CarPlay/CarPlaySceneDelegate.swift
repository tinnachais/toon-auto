import CarPlay
import UIKit

/// CarPlay audio app: Thai radio, international, recent and favourite stations -> Now Playing.
/// Uses only audio-app templates (tab bar, list, now playing), as Apple requires
/// for the com.apple.developer.carplay-audio entitlement.
///
/// With the navigation entitlement (com.apple.developer.carplay-maps) CarPlay instead hands the
/// app a window to draw in, and GooDoo's car screen is shown there (CarScreenController: the web
/// app and the navigation map), like on Android Auto. Our team doesn't hold that entitlement yet,
/// so only Simulator builds get this mode (GooDoo/GooDoo-CarSim.entitlements).
final class CarPlaySceneDelegate: UIResponder, CPTemplateApplicationSceneDelegate {

    private var interfaceController: CPInterfaceController?
    private var thaiTemplate: CPListTemplate?
    private var intlTemplate: CPListTemplate?
    private var recentTemplate: CPListTemplate?
    private var favoriteTemplate: CPListTemplate?
    private var libraryObserver: NSObjectProtocol?
    private var playerObserver: NSObjectProtocol?
    /// Every station row on screen, to move the playing indicator when the station changes.
    private let stationItems = NSHashTable<CPListItem>.weakObjects()
    private var carWindow: CPWindow?
    private var carScreen: CarScreenController?

    // MARK: - Full GooDoo web on the car screen (navigation-app window)

    func templateApplicationScene(_ templateApplicationScene: CPTemplateApplicationScene,
                                  didConnect interfaceController: CPInterfaceController, to window: CPWindow) {
        self.interfaceController = interfaceController
        let screen = CarScreenController()
        window.rootViewController = screen
        carWindow = window
        carScreen = screen

        // A navigation app's root template must be a map template; it only carries buttons here.
        let map = CPMapTemplate()
        // CarPlay asks the map's delegate about route sharing (iOS 26.4+) as the map loads; with
        // no delegate the CarPlay host crashes on it, so answer it here (no sharing).
        map.mapDelegate = self
        map.automaticallyHidesNavigationBar = false
        let radio = CPBarButton(title: "วิทยุ") { [weak self] _ in self?.showRadioList() }
        map.trailingNavigationBarButtons = [radio]
        interfaceController.setRootTemplate(map, animated: false, completion: nil)

        resumeIfInterrupted()
    }

    func templateApplicationScene(_ templateApplicationScene: CPTemplateApplicationScene,
                                  didDisconnect interfaceController: CPInterfaceController, from window: CPWindow) {
        rememberIfInterrupted()
        carScreen?.disconnect()
        window.rootViewController = nil
        carWindow = nil
        carScreen = nil
        self.interfaceController = nil
        thaiTemplate = nil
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

        let intl = CPListTemplate(title: "ต่างประเทศ", sections: [loadingSection()])
        intl.tabTitle = "ต่างประเทศ"
        intl.tabImage = UIImage(systemName: "globe")
        intlTemplate = intl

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
        playerObserver = NotificationCenter.default.addObserver(
            forName: AudioPlayer.didChangeStation, object: nil, queue: .main
        ) { [weak self] _ in self?.updatePlayingIndicators() }
        reloadLibrary()
        loadThaiStations()
        loadIntlStations()
        resumeIfInterrupted()
    }

    func templateApplicationScene(_ templateApplicationScene: CPTemplateApplicationScene,
                                  didDisconnectInterfaceController interfaceController: CPInterfaceController) {
        rememberIfInterrupted()
        self.interfaceController = nil
        thaiTemplate = nil
        intlTemplate = nil
        recentTemplate = nil
        favoriteTemplate = nil
        for o in [libraryObserver, playerObserver].compactMap({ $0 }) { NotificationCenter.default.removeObserver(o) }
        libraryObserver = nil
        playerObserver = nil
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
            let sections = await RadioBrowser.thaiSections()
            await MainActor.run {
                guard let thai = self.thaiTemplate else { return }
                if sections.isEmpty {
                    let retry = CPListItem(text: "โหลดสถานีไม่สำเร็จ", detailText: "แตะเพื่อลองใหม่")
                    retry.handler = { [weak self] _, done in
                        self?.thaiTemplate?.updateSections([self?.loadingSection() ?? CPListSection(items: [])])
                        self?.loadThaiStations()
                        done()
                    }
                    thai.updateSections([CPListSection(items: [retry])])
                } else {
                    thai.updateSections(self.listSections(sections))
                }
            }
        }
    }

    /// SomaFM by style; its own fallback list if the channel list can't be loaded.
    private func loadIntlStations() {
        Task {
            let sections = await SomaFM.sections()
            await MainActor.run { self.intlTemplate?.updateSections(self.listSections(sections)) }
        }
    }

    /// Titled sections, cut to what the car allows (CarPlay caps sections and rows per list).
    private func listSections(_ sections: [StationSection]) -> [CPListSection] {
        var rowsLeft = Int(CPListTemplate.maximumItemCount)
        var out: [CPListSection] = []
        for s in sections.prefix(Int(CPListTemplate.maximumSectionCount)) where rowsLeft > 0 {
            let stations = Array(s.stations.prefix(rowsLeft))
            rowsLeft -= stations.count
            out.append(section(for: stations, title: s.title))
        }
        return out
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

    private func section(for stations: [Station], title: String? = nil) -> CPListSection {
        let playing = AudioPlayer.shared.current?.url
        let items: [CPListItem] = stations.map { station in
            let item = CPListItem(text: station.name, detailText: station.subtitle,
                                  image: StationArt.image(for: station))
            item.userInfo = station.url
            item.playingIndicatorLocation = .trailing
            item.isPlaying = station.url == playing
            item.handler = { [weak self] _, completion in
                AudioPlayer.shared.play(station)
                self?.showNowPlaying()
                completion()
            }
            stationItems.add(item)
            if station.favicon != nil {
                Task { [weak item] in
                    guard let logo = await StationArt.load(station) else { return }
                    await MainActor.run { item?.setImage(logo) }
                }
            }
            return item
        }
        return CPListSection(items: items, header: title, sectionIndexTitle: nil)
    }

    /// Moves the playing indicator to the station that just started, in every tab.
    private func updatePlayingIndicators() {
        let playing = AudioPlayer.shared.current?.url
        for item in stationItems.allObjects {
            item.isPlaying = (item.userInfo as? URL) == playing
        }
        updateFavoriteButton()
    }

    private func showNowPlaying() {
        guard let ic = interfaceController else { return }
        let nowPlaying = CPNowPlayingTemplate.shared
        if ic.topTemplate !== nowPlaying {
            ic.pushTemplate(nowPlaying, animated: true, completion: nil)
        }
    }
}

extension CarPlaySceneDelegate: CPMapTemplateDelegate {
    func mapTemplateShouldProvideRouteSharing(_ mapTemplate: CPMapTemplate) -> Bool { false }
    func mapTemplateShouldProvideNavigationMetadata(_ mapTemplate: CPMapTemplate) -> Bool { false }
}
