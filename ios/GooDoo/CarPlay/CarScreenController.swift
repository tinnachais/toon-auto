import UIKit

/// Everything GooDoo draws on the car screen: the GooDoo web app (CarWebViewController) and the
/// navigation map (RouteMapView), with a button on each to switch. The map comes up by itself
/// when guidance starts.
///
/// Hosted by CarPlaySceneDelegate in a navigation app's CPWindow (com.apple.developer.carplay-maps,
/// Simulator only for now).
final class CarScreenController: UIViewController {

    private let web = CarWebViewController()
    private let mapView = RouteMapView(large: true)
    private let mapLayer = UIView()
    private let mapHint = UILabel()
    private var observers: [NSObjectProtocol] = []
    private var wasGuiding = false

    override func loadView() {
        let root = UIView()
        root.backgroundColor = .black

        addChild(web)
        web.view.translatesAutoresizingMaskIntoConstraints = false
        root.addSubview(web.view)
        web.didMove(toParent: self)
        web.onShowMap = { [weak self] in self?.showMap(true) }

        // Map layer: the map, a "GooDoo" button back to the web, recenter, and a hint when there
        // is no route yet (destinations are searched on the phone: no typing on the car screen).
        mapLayer.isHidden = true
        mapLayer.backgroundColor = .black
        func pill(_ symbol: String, _ title: String?, _ label: String, _ action: @escaping () -> Void) -> UIButton {
            var c = UIButton.Configuration.filled()
            c.cornerStyle = .capsule
            c.baseBackgroundColor = UIColor(white: 0.12, alpha: 0.95)
            c.baseForegroundColor = .white
            c.image = UIImage(systemName: symbol)
            c.title = title
            c.imagePadding = 6
            c.contentInsets = NSDirectionalEdgeInsets(top: 10, leading: 14, bottom: 10, trailing: 14)
            let b = UIButton(configuration: c, primaryAction: UIAction { _ in action() })
            b.accessibilityLabel = label
            return b
        }
        let back = pill("play.rectangle.fill", "GooDoo", "กลับไปหน้า GooDoo") { [weak self] in self?.showMap(false) }
        let recenter = pill("location.fill", nil, "ตำแหน่งของฉัน") { [weak self] in self?.mapView.recenter() }
        let stop = pill("xmark", "หยุดนำทาง", "หยุดนำทาง") { NavigationEngine.shared.stopGuidance() }
        stop.tag = 1

        mapHint.text = "ค้นหาปลายทางในแอป GooDoo บนไอโฟน (แท็บนำทาง) แล้วเส้นทางจะขึ้นที่นี่"
        mapHint.textColor = .white
        mapHint.font = .systemFont(ofSize: 15, weight: .semibold)
        mapHint.numberOfLines = 0
        mapHint.textAlignment = .center
        mapHint.backgroundColor = UIColor(white: 0, alpha: 0.75)
        mapHint.layer.cornerRadius = 12
        mapHint.clipsToBounds = true

        let buttons = UIStackView(arrangedSubviews: [stop, recenter, back])
        buttons.spacing = 8

        for v in [web.view!, mapLayer, mapView, buttons, mapHint] as [UIView] { v.translatesAutoresizingMaskIntoConstraints = false }
        root.addSubview(mapLayer)
        mapLayer.addSubview(mapView)
        mapLayer.addSubview(mapHint)
        mapLayer.addSubview(buttons)

        let safe = root.safeAreaLayoutGuide
        NSLayoutConstraint.activate([
            web.view.topAnchor.constraint(equalTo: root.topAnchor),
            web.view.bottomAnchor.constraint(equalTo: root.bottomAnchor),
            web.view.leadingAnchor.constraint(equalTo: root.leadingAnchor),
            web.view.trailingAnchor.constraint(equalTo: root.trailingAnchor),
            mapLayer.topAnchor.constraint(equalTo: root.topAnchor),
            mapLayer.bottomAnchor.constraint(equalTo: root.bottomAnchor),
            mapLayer.leadingAnchor.constraint(equalTo: root.leadingAnchor),
            mapLayer.trailingAnchor.constraint(equalTo: root.trailingAnchor),
            mapView.topAnchor.constraint(equalTo: mapLayer.topAnchor),
            mapView.bottomAnchor.constraint(equalTo: mapLayer.bottomAnchor),
            mapView.leadingAnchor.constraint(equalTo: mapLayer.leadingAnchor),
            mapView.trailingAnchor.constraint(equalTo: mapLayer.trailingAnchor),
            buttons.trailingAnchor.constraint(equalTo: safe.trailingAnchor, constant: -10),
            buttons.bottomAnchor.constraint(equalTo: safe.bottomAnchor, constant: -10),
            mapHint.centerXAnchor.constraint(equalTo: safe.centerXAnchor),
            mapHint.topAnchor.constraint(equalTo: safe.topAnchor, constant: 14),
            mapHint.widthAnchor.constraint(lessThanOrEqualTo: safe.widthAnchor, constant: -40),
            mapHint.heightAnchor.constraint(greaterThanOrEqualToConstant: 44),
        ])
        view = root
    }

    override func viewDidLoad() {
        super.viewDidLoad()
        let nc = NotificationCenter.default
        observers = [
            nc.addObserver(forName: CarDriving.didChange, object: nil, queue: .main) { [weak self] _ in self?.updateDriving() },
            nc.addObserver(forName: NavigationEngine.didChange, object: nil, queue: .main) { [weak self] _ in self?.updateNavigation() },
        ]
        CarDriving.shared.carScreen(connected: true)
        updateDriving()
        updateNavigation()
    }

    /// Call when the car screen goes away.
    func disconnect() {
        observers.forEach(NotificationCenter.default.removeObserver)
        observers = []
        CarDriving.shared.carScreen(connected: false)
    }

    private func updateDriving() {
        let d = CarDriving.shared
        web.setDriving(d.isDriving, reason: d.reason)
    }

    private func updateNavigation() {
        let nav = NavigationEngine.shared
        mapHint.isHidden = nav.route != nil
        mapLayer.viewWithTag(1)?.isHidden = !nav.isGuiding
        if nav.isGuiding, !wasGuiding { showMap(true) }
        wasGuiding = nav.isGuiding
    }

    private func showMap(_ on: Bool) {
        mapLayer.isHidden = !on
        if on { mapView.recenter() }
    }
}
