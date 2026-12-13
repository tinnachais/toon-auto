import AVFoundation
import MediaPlayer
import UIKit

/// Native audio player used by CarPlay. Publishes Now Playing info + remote controls.
final class AudioPlayer {
    static let shared = AudioPlayer()
    /// Posted on the main queue when a different station starts (CarPlay's playing indicator).
    static let didChangeStation = Notification.Name("AudioPlayerDidChangeStation")

    private let player = AVPlayer()
    private(set) var current: Station?
    private var statusObservation: NSKeyValueObservation?
    /// When the listener last pressed pause (on the phone, the car or the lock screen).
    private(set) var lastUserPause: Date?

    private init() {
        let rc = MPRemoteCommandCenter.shared()
        rc.playCommand.addTarget { [weak self] _ in self?.resume(); return .success }
        rc.pauseCommand.addTarget { [weak self] _ in self?.pause(); return .success }
        rc.togglePlayPauseCommand.addTarget { [weak self] _ in self?.toggle(); return .success }
        // Live radio: no seeking / skipping.
        rc.skipForwardCommand.isEnabled = false
        rc.skipBackwardCommand.isEnabled = false
        rc.changePlaybackPositionCommand.isEnabled = false

        // Report what the player is really doing (buffering, playing, stalled), so the
        // CarPlay Now Playing button shows pause while audio plays.
        statusObservation = player.observe(\.timeControlStatus, options: [.new]) { [weak self] p, _ in
            DispatchQueue.main.async { self?.updateNowPlaying(playing: p.timeControlStatus == .playing) }
        }
    }

    var isPlaying: Bool { player.timeControlStatus != .paused }

    func play(_ station: Station) {
        let session = AVAudioSession.sharedInstance()
        try? session.setCategory(.playback, mode: .default)
        try? session.setActive(true)
        player.replaceCurrentItem(with: AVPlayerItem(url: station.url))
        player.play()
        current = station
        updateNowPlaying(playing: true)
        StationLibrary.addRecent(station)
        NotificationCenter.default.post(name: Self.didChangeStation, object: nil)
        // Swap the badge for the station's logo once it loads.
        Task { [weak self] in
            guard await StationArt.load(station) != nil else { return }
            await MainActor.run {
                guard let self, self.current == station else { return }
                self.updateNowPlaying(playing: self.player.timeControlStatus == .playing)
            }
        }
    }

    /// Play pressed (car, steering wheel, lock screen, Siri). With nothing loaded yet, e.g. right
    /// after launch, plays the most recent station instead of doing nothing.
    func resume() {
        guard current != nil, player.currentItem != nil else {
            if let last = StationLibrary.recents.first { play(last) }
            return
        }
        player.play()
        updateNowPlaying(playing: true)
    }

    func pause() {
        lastUserPause = Date()
        player.pause()
        updateNowPlaying(playing: false)
    }
    func toggle() { isPlaying ? pause() : resume() }

    private func updateNowPlaying(playing: Bool) {
        guard let s = current else { return }
        var info: [String: Any] = [
            MPMediaItemPropertyTitle: s.name,
            MPMediaItemPropertyArtist: s.subtitle ?? "GooDoo",
            MPNowPlayingInfoPropertyIsLiveStream: true,
            MPNowPlayingInfoPropertyPlaybackRate: playing ? 1.0 : 0.0,
            MPNowPlayingInfoPropertyElapsedPlaybackTime: 0.0,
        ]
        let art = StationArt.image(for: s)
        info[MPMediaItemPropertyArtwork] = MPMediaItemArtwork(boundsSize: art.size) { _ in art }
        MPNowPlayingInfoCenter.default().nowPlayingInfo = info
    }
}
