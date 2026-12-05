import CarPlay
import UIKit

/// CarPlay audio app: Thai radio + international stations -> Now Playing.
/// Uses only audio-app templates (tab bar, list, now playing), as Apple requires
/// for the com.apple.developer.carplay-audio entitlement.
final class CarPlaySceneDelegate: UIResponder, CPTemplateApplicationSceneDelegate {

    private var interfaceController: CPInterfaceController?
    private var thaiTemplate: CPListTemplate?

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

        let tabs = CPTabBarTemplate(templates: [thai, intl])
        interfaceController.setRootTemplate(tabs, animated: true, completion: nil)

        loadThaiStations()
    }

    func templateApplicationScene(_ templateApplicationScene: CPTemplateApplicationScene,
                                  didDisconnectInterfaceController interfaceController: CPInterfaceController) {
        self.interfaceController = nil
        thaiTemplate = nil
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
