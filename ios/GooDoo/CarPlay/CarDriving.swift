import CarPlay
import Foundation

/// Is the car moving? Decides whether the car screen may show video.
///
/// Two signals, and either one means "driving":
///  - CarPlay limits the UI (no keyboard) while the car isn't parked
///  - the phone moved faster than a walk within the last two minutes (GPS), so a short stop at
///    a red light or in traffic still counts as driving
/// Without location permission we can't tell, so video stays hidden. Audio always keeps playing.
final class CarDriving: NSObject, CPSessionConfigurationDelegate {

    static let shared = CarDriving()
    /// Posted on the main queue when `isDriving` or `reason` changes.
    static let didChange = Notification.Name("GooDooCarDrivingDidChange")

    enum Reason { case parked, moving, noLocation }

    private var session: CPSessionConfiguration?
    private var connectedScreens = 0
    private var navObserver: NSObjectProtocol?
    private var timer: Timer?
    private(set) var reason: Reason = .noLocation

    var isDriving: Bool { reason != .parked }

    /// How long after the last movement the car still counts as driving.
    private static let stillFor: TimeInterval = 120

    private override init() { super.init() }

    /// A car screen connected or went away.
    func carScreen(connected: Bool) {
        connectedScreens = max(0, connectedScreens + (connected ? 1 : -1))
        let on = connectedScreens > 0
        NavigationEngine.shared.need(.car, on)
        if on, session == nil {
            session = CPSessionConfiguration(delegate: self)
            navObserver = NotificationCenter.default.addObserver(
                forName: NavigationEngine.didChange, object: nil, queue: .main) { [weak self] _ in self?.update() }
            // Re-check while standing still, so video comes back once the car has stopped long enough.
            timer = Timer.scheduledTimer(withTimeInterval: 10, repeats: true) { [weak self] _ in self?.update() }
        } else if !on {
            session = nil
            if let o = navObserver { NotificationCenter.default.removeObserver(o) }
            navObserver = nil
            timer?.invalidate()
            timer = nil
        }
        update()
    }

    func sessionConfiguration(_ sessionConfiguration: CPSessionConfiguration,
                              limitedUserInterfacesChanged limitedUserInterfaces: CPLimitableUserInterface) {
        update()
    }

    private func update() {
        let nav = NavigationEngine.shared
        let limited = session?.limitedUserInterfaces.contains(.keyboard) ?? false
        let movedRecently = nav.lastMovingAt.map { Date().timeIntervalSince($0) < Self.stillFor } ?? false
        let new: Reason
        if limited || movedRecently {
            new = .moving
        } else if !nav.authorized || nav.location == nil {
            new = .noLocation
        } else {
            new = .parked
        }
        guard new != reason else { return }
        reason = new
        NotificationCenter.default.post(name: Self.didChange, object: self)
    }
}
