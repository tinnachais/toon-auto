import MapKit
import UIKit

/// The map used on the phone's นำทาง screen and on the car screen: the route line, the
/// destination pin, and a card with the next turn while guiding. Follows NavigationEngine.
final class RouteMapView: UIView, MKMapViewDelegate {

    let map = MKMapView()
    private let card = UIView()
    private let arrow = UIImageView()
    private let distanceLabel = UILabel()
    private let instructionLabel = UILabel()
    private let etaLabel = UILabel()
    private var shownRoute: MKRoute?
    private var observer: NSObjectProtocol?
    private let large: Bool

    /// [large]: bigger type for the car screen.
    init(large: Bool) {
        self.large = large
        super.init(frame: .zero)
        backgroundColor = .black

        map.delegate = self
        map.showsUserLocation = true
        map.overrideUserInterfaceStyle = .dark
        map.pointOfInterestFilter = .excludingAll
        map.showsCompass = false

        card.backgroundColor = UIColor(red: 0.05, green: 0.36, blue: 0.24, alpha: 0.96)
        card.layer.cornerRadius = 14
        card.isHidden = true
        arrow.tintColor = .white
        arrow.contentMode = .scaleAspectFit
        distanceLabel.font = .systemFont(ofSize: large ? 26 : 30, weight: .bold)
        distanceLabel.textColor = .white
        instructionLabel.font = .systemFont(ofSize: large ? 17 : 19, weight: .semibold)
        instructionLabel.textColor = .white
        instructionLabel.numberOfLines = 2
        etaLabel.font = .systemFont(ofSize: 14, weight: .medium)
        etaLabel.textColor = UIColor(white: 1, alpha: 0.8)

        let text = UIStackView(arrangedSubviews: [distanceLabel, instructionLabel, etaLabel])
        text.axis = .vertical
        text.spacing = 2
        let row = UIStackView(arrangedSubviews: [arrow, text])
        row.axis = .horizontal
        row.alignment = .center
        row.spacing = 12

        for v in [map, card, row] as [UIView] { v.translatesAutoresizingMaskIntoConstraints = false }
        addSubview(map)
        addSubview(card)
        card.addSubview(row)
        NSLayoutConstraint.activate([
            map.topAnchor.constraint(equalTo: topAnchor),
            map.bottomAnchor.constraint(equalTo: bottomAnchor),
            map.leadingAnchor.constraint(equalTo: leadingAnchor),
            map.trailingAnchor.constraint(equalTo: trailingAnchor),
            card.topAnchor.constraint(equalTo: safeAreaLayoutGuide.topAnchor, constant: 10),
            card.leadingAnchor.constraint(equalTo: safeAreaLayoutGuide.leadingAnchor, constant: 10),
            large ? card.widthAnchor.constraint(equalToConstant: 300)
                  : card.trailingAnchor.constraint(equalTo: safeAreaLayoutGuide.trailingAnchor, constant: -10),
            row.topAnchor.constraint(equalTo: card.topAnchor, constant: 12),
            row.bottomAnchor.constraint(equalTo: card.bottomAnchor, constant: -12),
            row.leadingAnchor.constraint(equalTo: card.leadingAnchor, constant: 14),
            row.trailingAnchor.constraint(equalTo: card.trailingAnchor, constant: -14),
            arrow.widthAnchor.constraint(equalToConstant: large ? 40 : 46),
            arrow.heightAnchor.constraint(equalTo: arrow.widthAnchor),
        ])

        observer = NotificationCenter.default.addObserver(forName: NavigationEngine.didChange, object: nil,
                                                          queue: .main) { [weak self] _ in self?.refresh() }
        refresh()
    }

    required init?(coder: NSCoder) { fatalError("init(coder:) has not been implemented") }

    deinit { if let o = observer { NotificationCenter.default.removeObserver(o) } }

    func recenter() {
        let nav = NavigationEngine.shared
        if nav.isGuiding {
            map.setUserTrackingMode(.followWithHeading, animated: true)
        } else if let r = nav.route {
            map.setVisibleMapRect(r.polyline.boundingMapRect,
                                  edgePadding: UIEdgeInsets(top: 120, left: 50, bottom: 220, right: 50), animated: true)
        } else {
            map.setUserTrackingMode(.follow, animated: true)
        }
    }

    private func refresh() {
        let nav = NavigationEngine.shared
        if nav.route !== shownRoute {
            map.removeOverlays(map.overlays)
            map.removeAnnotations(map.annotations.filter { !($0 is MKUserLocation) })
            if let r = nav.route {
                map.addOverlay(r.polyline, level: .aboveRoads)
                if let d = nav.destination {
                    let pin = MKPointAnnotation()
                    pin.coordinate = d.placemark.coordinate
                    pin.title = d.name
                    map.addAnnotation(pin)
                }
            }
            let firstRoute = shownRoute == nil
            shownRoute = nav.route
            if firstRoute || !nav.isGuiding { recenter() }
        }
        if nav.isGuiding, map.userTrackingMode == .none, shownRoute != nil, !userMovedMap {
            map.setUserTrackingMode(.followWithHeading, animated: true)
        }

        card.isHidden = !nav.isGuiding
        guard nav.isGuiding else { return }
        if let s = nav.nextStep {
            distanceLabel.text = NavigationEngine.formatDistance(nav.distanceToManeuver)
            instructionLabel.text = s.instructions
            arrow.image = UIImage(systemName: Self.symbol(for: s.instructions))
        } else {
            distanceLabel.text = NavigationEngine.formatDistance(nav.distanceToManeuver)
            instructionLabel.text = nav.destination?.name ?? "จุดหมาย"
            arrow.image = UIImage(systemName: "flag.checkered")
        }
        etaLabel.text = "เหลือ \(NavigationEngine.formatDistance(nav.remainingDistance)) · \(NavigationEngine.formatTime(nav.remainingTime))"
    }

    private var userMovedMap = false

    func mapView(_ mapView: MKMapView, didChange mode: MKUserTrackingMode, animated: Bool) {
        userMovedMap = mode == .none && NavigationEngine.shared.isGuiding
    }

    func mapView(_ mapView: MKMapView, rendererFor overlay: MKOverlay) -> MKOverlayRenderer {
        let r = MKPolylineRenderer(overlay: overlay)
        r.strokeColor = UIColor(red: 0.2, green: 0.6, blue: 1, alpha: 1)
        r.lineWidth = large ? 9 : 7
        return r
    }

    /// Turn arrow from the instruction text (Apple Maps routes carry no maneuver type).
    static func symbol(for text: String) -> String {
        let t = text.lowercased()
        if t.contains("กลับรถ") || t.contains("u-turn") { return "arrow.uturn.down" }
        if t.contains("วงเวียน") || t.contains("roundabout") { return "arrow.triangle.turn.up.right.circle" }
        if t.contains("ทางออก") || t.contains("exit") {
            return t.contains("ซ้าย") || t.contains("left") ? "arrow.up.left" : "arrow.up.right"
        }
        if t.contains("ซ้าย") || t.contains("left") { return t.contains("ชิด") || t.contains("keep") ? "arrow.up.left" : "arrow.turn.up.left" }
        if t.contains("ขวา") || t.contains("right") { return t.contains("ชิด") || t.contains("keep") ? "arrow.up.right" : "arrow.turn.up.right" }
        if t.contains("จุดหมาย") || t.contains("destination") || t.contains("arrive") { return "flag.checkered" }
        return "arrow.up"
    }
}
