import AVFoundation
import CoreLocation
import MapKit

/// Turn-by-turn navigation with Apple Maps routes, shared by the phone's นำทาง screen and the
/// car screen: search a destination, preview the route, then guide with spoken Thai instructions.
///
/// Also the location source for CarDriving (is the car moving?), so it runs location updates
/// for whoever needs them: guidance, the navigation screen, or a connected car.
final class NavigationEngine: NSObject, CLLocationManagerDelegate, AVSpeechSynthesizerDelegate {

    static let shared = NavigationEngine()
    /// Posted on the main queue whenever the route, guidance progress or location changes.
    static let didChange = Notification.Name("GooDooNavigationDidChange")

    enum Need: Hashable { case guidance, screen, car }

    private let manager = CLLocationManager()
    private let speech = AVSpeechSynthesizer()
    private var needs = Set<Need>()

    private(set) var location: CLLocation?
    private(set) var destination: MKMapItem?
    private(set) var route: MKRoute?
    private(set) var isGuiding = false
    /// The step being driven; the next maneuver is `steps[stepIndex + 1]`.
    private(set) var stepIndex = 0
    private(set) var distanceToManeuver: CLLocationDistance = 0
    private(set) var remainingDistance: CLLocationDistance = 0
    private(set) var remainingTime: TimeInterval = 0
    private(set) var lastMovingAt: Date?

    private var announced = Set<String>()
    private var offRouteCount = 0
    private var reroutingSince: Date?

    private override init() {
        super.init()
        manager.delegate = self
        manager.desiredAccuracy = kCLLocationAccuracyBestForNavigation
        manager.activityType = .automotiveNavigation
        manager.pausesLocationUpdatesAutomatically = false
        speech.delegate = self
    }

    // MARK: - Location

    var authorized: Bool {
        [.authorizedWhenInUse, .authorizedAlways].contains(manager.authorizationStatus)
    }

    var authorizationDenied: Bool {
        [.denied, .restricted].contains(manager.authorizationStatus)
    }

    /// Starts or stops location updates for one user of them.
    func need(_ n: Need, _ on: Bool) {
        if on { needs.insert(n) } else { needs.remove(n) }
        updateLocationRunning()
    }

    private func updateLocationRunning() {
        if needs.isEmpty {
            manager.stopUpdatingLocation()
            return
        }
        if manager.authorizationStatus == .notDetermined {
            manager.requestWhenInUseAuthorization()
            return
        }
        guard authorized else { return }
        // Keep guiding (and speaking) with the phone locked; needs the "location" background mode.
        manager.allowsBackgroundLocationUpdates = needs.contains(.guidance)
        manager.showsBackgroundLocationIndicator = needs.contains(.guidance)
        manager.startUpdatingLocation()
    }

    func locationManagerDidChangeAuthorization(_ manager: CLLocationManager) {
        updateLocationRunning()
        changed()
    }

    func locationManager(_ manager: CLLocationManager, didUpdateLocations locations: [CLLocation]) {
        guard let loc = locations.last, loc.horizontalAccuracy >= 0, loc.horizontalAccuracy < 100 else { return }
        location = loc
        // Faster than a walk (~9 km/h): the car is moving.
        if loc.speed > 2.5 { lastMovingAt = Date() }
        if isGuiding { progress(at: loc) }
        changed()
    }

    // MARK: - Route

    /// Plans a driving route from here to [item]. Calls back on the main queue.
    func plan(to item: MKMapItem, completion: @escaping (Error?) -> Void) {
        destination = item
        let req = MKDirections.Request()
        req.source = location.map { MKMapItem(placemark: MKPlacemark(coordinate: $0.coordinate)) } ?? .forCurrentLocation()
        req.destination = item
        req.transportType = .automobile
        MKDirections(request: req).calculate { [weak self] resp, err in
            DispatchQueue.main.async {
                guard let self else { return }
                if let r = resp?.routes.first {
                    self.setRoute(r)
                    completion(nil)
                } else {
                    completion(err ?? MKError(.directionsNotFound))
                }
                self.changed()
            }
        }
    }

    private func setRoute(_ r: MKRoute) {
        route = r
        // Step 0 is "start" (no instruction, no distance): the first maneuver is step 1.
        stepIndex = 0
        remainingDistance = r.distance
        remainingTime = r.expectedTravelTime
        announced = []
        offRouteCount = 0
        if let loc = location { updateDistances(at: loc) }
    }

    func clearRoute() {
        stopGuidance()
        route = nil
        destination = nil
        changed()
    }

    // MARK: - Guidance

    var nextStep: MKRoute.Step? {
        guard let steps = route?.steps, stepIndex + 1 < steps.count else { return nil }
        return steps[stepIndex + 1]
    }

    func startGuidance() {
        guard route != nil else { return }
        isGuiding = true
        need(.guidance, true)
        if let s = nextStep {
            say("เริ่มนำทางไป \(destination?.name ?? "จุดหมาย"). \(phrase(for: s, distance: distanceToManeuver))")
        }
        changed()
    }

    func stopGuidance() {
        guard isGuiding else { return }
        isGuiding = false
        need(.guidance, false)
        speech.stopSpeaking(at: .immediate)
        changed()
    }

    private func progress(at loc: CLLocation) {
        guard let r = route else { return }
        updateDistances(at: loc)

        // Arrived.
        if let dest = destination?.placemark.location, loc.distance(from: dest) < 40 {
            say("ถึงจุดหมายแล้ว")
            isGuiding = false
            need(.guidance, false)
            return
        }

        // Passed the maneuver point: move on to the next step.
        if nextStep != nil, distanceToManeuver < 25 {
            stepIndex += 1
            updateDistances(at: loc)
            if let s = nextStep, distanceToManeuver < 400 { announce(s, "now", distance: distanceToManeuver) }
        }

        // Spoken prompts before the maneuver.
        if let s = nextStep {
            if distanceToManeuver < 700, distanceToManeuver > 350 { announce(s, "far", distance: distanceToManeuver) }
            if distanceToManeuver < 150 { announce(s, "near", distance: distanceToManeuver) }
        }

        // Off the route for a few fixes in a row: plan again from here.
        if distance(from: loc.coordinate, to: r.polyline) > 70 {
            offRouteCount += 1
        } else {
            offRouteCount = 0
        }
        if offRouteCount >= 4, reroutingSince.map({ Date().timeIntervalSince($0) > 15 }) ?? true,
           let dest = destination {
            reroutingSince = Date()
            offRouteCount = 0
            say("กำลังหาเส้นทางใหม่")
            plan(to: dest) { _ in }
        }
    }

    private func updateDistances(at loc: CLLocation) {
        guard let r = route else { return }
        if let s = nextStep, let p = s.polyline.mapPoints.first.map({ $0.coordinate }) {
            distanceToManeuver = loc.distance(from: CLLocation(latitude: p.latitude, longitude: p.longitude))
            let after = r.steps.dropFirst(stepIndex + 1).reduce(0) { $0 + $1.distance }
            remainingDistance = distanceToManeuver + after
        } else if let d = destination?.placemark.location {
            distanceToManeuver = loc.distance(from: d)
            remainingDistance = distanceToManeuver
        }
        if r.distance > 0 { remainingTime = r.expectedTravelTime * remainingDistance / r.distance }
    }

    private func announce(_ step: MKRoute.Step, _ stage: String, distance: CLLocationDistance) {
        let key = "\(stepIndex)-\(stage)"
        guard !announced.contains(key) else { return }
        announced.insert(key)
        say(stage == "near" ? step.instructions : phrase(for: step, distance: distance))
    }

    private func phrase(for step: MKRoute.Step, distance: CLLocationDistance) -> String {
        let d = Self.formatDistance(distance)
        return Self.isThai(step.instructions) ? "อีก \(d) \(step.instructions)" : "In \(d), \(step.instructions)"
    }

    // MARK: - Speech

    private func say(_ text: String) {
        guard !text.isEmpty else { return }
        let u = AVSpeechUtterance(string: text)
        u.voice = AVSpeechSynthesisVoice(language: Self.isThai(text) ? "th-TH" : "en-US")
        u.rate = AVSpeechUtteranceDefaultSpeechRate
        speech.stopSpeaking(at: .word)
        speech.speak(u)
    }

    // MARK: - Helpers

    static func isThai(_ s: String) -> Bool {
        s.unicodeScalars.contains { (0x0E00...0x0E7F).contains($0.value) }
    }

    static func formatDistance(_ m: CLLocationDistance) -> String {
        if m >= 1000 {
            let km = m / 1000
            return km >= 10 ? "\(Int(km.rounded())) กม." : String(format: "%.1f กม.", km)
        }
        let rounded = m >= 100 ? (m / 50).rounded() * 50 : (m / 10).rounded() * 10
        return "\(Int(max(rounded, 10))) ม."
    }

    static func formatTime(_ t: TimeInterval) -> String {
        let min = Int((t / 60).rounded())
        return min >= 60 ? "\(min / 60) ชม. \(min % 60) นาที" : "\(max(min, 1)) นาที"
    }

    /// Shortest distance in meters from [c] to the route line.
    private func distance(from c: CLLocationCoordinate2D, to line: MKPolyline) -> CLLocationDistance {
        let p = MKMapPoint(c)
        let pts = line.mapPoints
        guard line.pointCount > 1 else { return 0 }
        var best = Double.greatestFiniteMagnitude
        for i in 0 ..< line.pointCount - 1 {
            let a = pts[i], b = pts[i + 1]
            let dx = b.x - a.x, dy = b.y - a.y
            let len2 = dx * dx + dy * dy
            var t = len2 > 0 ? ((p.x - a.x) * dx + (p.y - a.y) * dy) / len2 : 0
            t = min(max(t, 0), 1)
            let q = MKMapPoint(x: a.x + t * dx, y: a.y + t * dy)
            best = min(best, p.distance(to: q))
        }
        return best
    }

    private func changed() {
        NotificationCenter.default.post(name: Self.didChange, object: self)
    }
}

private extension MKPolyline {
    var mapPoints: [MKMapPoint] {
        Array(UnsafeBufferPointer(start: points(), count: pointCount))
    }
}
