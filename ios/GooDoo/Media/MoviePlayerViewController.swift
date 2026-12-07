import AVKit
import UIKit

/// Full-screen player for a movie from the picked media folder ("หนังในรถ").
/// Remembers where each file was stopped and resumes from there (like the Android PlayerActivity).
final class MoviePlayerViewController: AVPlayerViewController {

    private let fileURL: URL
    private var folderAccess: URL?
    private var endObserver: NSObjectProtocol?
    private static let resumeKey = "goodooResume"

    init(url: URL, title: String) {
        fileURL = url
        super.init(nibName: nil, bundle: nil)
        modalPresentationStyle = .fullScreen

        // Keep the security-scoped folder open for as long as the movie plays.
        if let dir = LocalMedia.folder(), dir.startAccessingSecurityScopedResource() { folderAccess = dir }

        let item = AVPlayerItem(url: url)
        let titleItem = AVMutableMetadataItem()
        titleItem.identifier = .commonIdentifierTitle
        titleItem.value = title as NSString
        item.externalMetadata = [titleItem]
        player = AVPlayer(playerItem: item)

        let resumeAt = Self.positions[url.path] ?? 0
        if resumeAt > 0 { player?.seek(to: CMTime(seconds: resumeAt, preferredTimescale: 600)) }

        // Finished: forget the position so it starts from the beginning next time.
        endObserver = NotificationCenter.default.addObserver(
            forName: .AVPlayerItemDidPlayToEndTime, object: item, queue: .main
        ) { [weak self] _ in
            guard let self else { return }
            Self.setPosition(nil, for: self.fileURL)
        }
    }

    required init?(coder: NSCoder) { fatalError("init(coder:) has not been implemented") }

    override func viewDidAppear(_ animated: Bool) {
        super.viewDidAppear(animated)
        UIApplication.shared.isIdleTimerDisabled = true
        player?.play()
    }

    override func viewWillDisappear(_ animated: Bool) {
        super.viewWillDisappear(animated)
        UIApplication.shared.isIdleTimerDisabled = false
        guard let p = player else { return }
        p.pause()
        let t = p.currentTime().seconds
        let total = p.currentItem?.duration.seconds ?? .nan
        let finished = total.isFinite && t >= total - 1
        if !finished && t > 5 { Self.setPosition(t, for: fileURL) }
    }

    deinit {
        if let o = endObserver { NotificationCenter.default.removeObserver(o) }
        folderAccess?.stopAccessingSecurityScopedResource()
    }

    private static var positions: [String: Double] {
        UserDefaults.standard.dictionary(forKey: resumeKey) as? [String: Double] ?? [:]
    }

    private static func setPosition(_ seconds: Double?, for url: URL) {
        var all = positions
        all[url.path] = seconds
        UserDefaults.standard.set(all, forKey: resumeKey)
    }
}
