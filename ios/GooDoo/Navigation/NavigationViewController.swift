import MapKit
import UIKit

/// The phone's นำทาง screen (opened from the web app's tab bar through GooDooNative):
/// search a place, preview the route with distance and time, then start spoken guidance.
/// Guidance keeps running after this screen closes, and shows on the car screen.
final class NavigationViewController: UIViewController, UISearchTextFieldDelegate, MKLocalSearchCompleterDelegate,
                                      UITableViewDataSource, UITableViewDelegate {

    private let mapView = RouteMapView(large: false)
    private let search = UISearchTextField()
    private let results = UITableView(frame: .zero, style: .plain)
    private let completer = MKLocalSearchCompleter()
    private var completions: [MKLocalSearchCompletion] = []
    private let panel = UIView()
    private let panelTitle = UILabel()
    private let panelInfo = UILabel()
    private let goButton = UIButton(type: .system)
    private let clearButton = UIButton(type: .system)
    private var observer: NSObjectProtocol?
    /// Shown in the panel while there is no route (searching, nothing found).
    private var message: (String, String)?
    private static let bg = UIColor(red: 0.03, green: 0.03, blue: 0.04, alpha: 1)

    init() {
        super.init(nibName: nil, bundle: nil)
        modalPresentationStyle = .fullScreen
    }

    required init?(coder: NSCoder) { fatalError("init(coder:) has not been implemented") }

    override var preferredStatusBarStyle: UIStatusBarStyle { .lightContent }

    override func loadView() {
        let root = UIView()
        root.backgroundColor = Self.bg
        root.overrideUserInterfaceStyle = .dark

        // Top: ✕, title, search.
        let top = UIView()
        top.backgroundColor = Self.bg
        let title = UILabel()
        title.text = "นำทาง"
        title.font = .systemFont(ofSize: 20, weight: .bold)
        title.textColor = .white
        let close = UIButton(type: .system)
        close.setImage(UIImage(systemName: "xmark", withConfiguration: UIImage.SymbolConfiguration(pointSize: 17, weight: .semibold)), for: .normal)
        close.tintColor = .white
        close.accessibilityLabel = "ปิด"
        close.addAction(UIAction { [weak self] _ in self?.dismiss(animated: true) }, for: .touchUpInside)

        search.placeholder = "ค้นหาปลายทาง"
        search.returnKeyType = .search
        search.delegate = self
        search.backgroundColor = UIColor(white: 1, alpha: 0.1)
        search.textColor = .white
        search.font = .systemFont(ofSize: 17)
        search.addAction(UIAction { [weak self] _ in self?.queryChanged() }, for: .editingChanged)

        results.dataSource = self
        results.delegate = self
        results.backgroundColor = Self.bg
        results.isHidden = true
        results.keyboardDismissMode = .onDrag

        completer.delegate = self
        completer.resultTypes = [.address, .pointOfInterest]
        // Thailand unless we know where the phone is.
        completer.region = MKCoordinateRegion(center: CLLocationCoordinate2D(latitude: 13.75, longitude: 100.5),
                                              latitudinalMeters: 1_500_000, longitudinalMeters: 1_500_000)

        // Bottom panel: destination, distance/time, start/stop.
        panel.backgroundColor = UIColor(red: 0.09, green: 0.09, blue: 0.11, alpha: 1)
        panel.layer.cornerRadius = 18
        panel.layer.maskedCorners = [.layerMinXMinYCorner, .layerMaxXMinYCorner]
        panelTitle.font = .systemFont(ofSize: 19, weight: .bold)
        panelTitle.textColor = .white
        panelTitle.numberOfLines = 2
        panelInfo.font = .systemFont(ofSize: 16, weight: .medium)
        panelInfo.textColor = UIColor(white: 1, alpha: 0.7)
        panelInfo.numberOfLines = 0

        var go = UIButton.Configuration.filled()
        go.cornerStyle = .large
        go.baseBackgroundColor = UIColor(red: 0.1, green: 0.55, blue: 0.35, alpha: 1)
        go.contentInsets = NSDirectionalEdgeInsets(top: 14, leading: 18, bottom: 14, trailing: 18)
        goButton.configuration = go
        goButton.addAction(UIAction { [weak self] _ in self?.toggleGuidance() }, for: .touchUpInside)
        var clear = UIButton.Configuration.gray()
        clear.cornerStyle = .large
        clear.image = UIImage(systemName: "xmark")
        clear.contentInsets = NSDirectionalEdgeInsets(top: 14, leading: 16, bottom: 14, trailing: 16)
        clearButton.configuration = clear
        clearButton.accessibilityLabel = "ยกเลิกเส้นทาง"
        clearButton.addAction(UIAction { [weak self] _ in NavigationEngine.shared.clearRoute() }, for: .touchUpInside)

        let buttons = UIStackView(arrangedSubviews: [goButton, clearButton])
        buttons.spacing = 10
        let panelStack = UIStackView(arrangedSubviews: [panelTitle, panelInfo, buttons])
        panelStack.axis = .vertical
        panelStack.spacing = 10

        let recenter = UIButton(type: .system)
        var rc = UIButton.Configuration.filled()
        rc.cornerStyle = .capsule
        rc.baseBackgroundColor = UIColor(white: 0.15, alpha: 0.95)
        rc.baseForegroundColor = .white
        rc.image = UIImage(systemName: "location.fill")
        rc.contentInsets = NSDirectionalEdgeInsets(top: 14, leading: 14, bottom: 14, trailing: 14)
        recenter.configuration = rc
        recenter.accessibilityLabel = "ตำแหน่งของฉัน"
        recenter.addAction(UIAction { [weak self] _ in self?.mapView.recenter() }, for: .touchUpInside)

        let views: [UIView] = [top, title, close, search, mapView, panel, panelStack, results, recenter]
        for v in views { v.translatesAutoresizingMaskIntoConstraints = false }
        root.addSubview(mapView)
        root.addSubview(top)
        top.addSubview(title)
        top.addSubview(close)
        top.addSubview(search)
        root.addSubview(recenter)
        root.addSubview(panel)
        panel.addSubview(panelStack)
        root.addSubview(results)

        let safe = root.safeAreaLayoutGuide
        NSLayoutConstraint.activate([
            top.topAnchor.constraint(equalTo: root.topAnchor),
            top.leadingAnchor.constraint(equalTo: root.leadingAnchor),
            top.trailingAnchor.constraint(equalTo: root.trailingAnchor),
            title.topAnchor.constraint(equalTo: safe.topAnchor, constant: 8),
            title.centerXAnchor.constraint(equalTo: top.centerXAnchor),
            close.centerYAnchor.constraint(equalTo: title.centerYAnchor),
            close.leadingAnchor.constraint(equalTo: safe.leadingAnchor, constant: 8),
            close.widthAnchor.constraint(equalToConstant: 44),
            close.heightAnchor.constraint(equalToConstant: 44),
            search.topAnchor.constraint(equalTo: title.bottomAnchor, constant: 14),
            search.leadingAnchor.constraint(equalTo: safe.leadingAnchor, constant: 16),
            search.trailingAnchor.constraint(equalTo: safe.trailingAnchor, constant: -16),
            search.heightAnchor.constraint(equalToConstant: 48),
            top.bottomAnchor.constraint(equalTo: search.bottomAnchor, constant: 12),

            mapView.topAnchor.constraint(equalTo: top.bottomAnchor),
            mapView.leadingAnchor.constraint(equalTo: root.leadingAnchor),
            mapView.trailingAnchor.constraint(equalTo: root.trailingAnchor),
            mapView.bottomAnchor.constraint(equalTo: root.bottomAnchor),

            results.topAnchor.constraint(equalTo: top.bottomAnchor),
            results.leadingAnchor.constraint(equalTo: root.leadingAnchor),
            results.trailingAnchor.constraint(equalTo: root.trailingAnchor),
            results.bottomAnchor.constraint(equalTo: root.bottomAnchor),

            panel.leadingAnchor.constraint(equalTo: root.leadingAnchor),
            panel.trailingAnchor.constraint(equalTo: root.trailingAnchor),
            panel.bottomAnchor.constraint(equalTo: root.bottomAnchor),
            panelStack.topAnchor.constraint(equalTo: panel.topAnchor, constant: 18),
            panelStack.leadingAnchor.constraint(equalTo: safe.leadingAnchor, constant: 20),
            panelStack.trailingAnchor.constraint(equalTo: safe.trailingAnchor, constant: -20),
            panelStack.bottomAnchor.constraint(equalTo: safe.bottomAnchor, constant: -12),

            recenter.trailingAnchor.constraint(equalTo: safe.trailingAnchor, constant: -16),
            recenter.bottomAnchor.constraint(equalTo: panel.topAnchor, constant: -16),
        ])
        view = root
    }

    override func viewDidLoad() {
        super.viewDidLoad()
        NavigationEngine.shared.need(.screen, true)
        observer = NotificationCenter.default.addObserver(forName: NavigationEngine.didChange, object: nil,
                                                          queue: .main) { [weak self] _ in self?.refresh() }
        refresh()
    }

    override func viewDidDisappear(_ animated: Bool) {
        super.viewDidDisappear(animated)
        if isBeingDismissed || presentingViewController == nil {
            NavigationEngine.shared.need(.screen, false)
            if let o = observer { NotificationCenter.default.removeObserver(o) }
            observer = nil
        }
    }

    private func refresh() {
        let nav = NavigationEngine.shared
        if let loc = nav.location, completer.region.span.latitudeDelta > 1 {
            completer.region = MKCoordinateRegion(center: loc.coordinate, latitudinalMeters: 300_000, longitudinalMeters: 300_000)
        }
        if nav.authorizationDenied {
            panel.isHidden = false
            panelTitle.text = "ยังไม่ได้เปิดสิทธิ์ตำแหน่ง"
            panelInfo.text = "ไปที่ การตั้งค่า › GooDoo › ตำแหน่ง แล้วเลือก \"ขณะใช้แอป\""
            goButton.configuration?.title = "เปิดการตั้งค่า"
            goButton.isHidden = false
            clearButton.isHidden = true
            return
        }
        guard let r = nav.route else {
            panel.isHidden = false
            panelTitle.text = message?.0 ?? "ไปไหนดี"
            panelInfo.text = message?.1 ?? "ค้นหาปลายทางด้านบน เพื่อดูเส้นทางแล้วเริ่มนำทาง"
            goButton.isHidden = true
            clearButton.isHidden = true
            return
        }
        panel.isHidden = false
        goButton.isHidden = false
        clearButton.isHidden = nav.isGuiding
        panelTitle.text = nav.destination?.name ?? "จุดหมาย"
        let dist = NavigationEngine.formatDistance(nav.isGuiding ? nav.remainingDistance : r.distance)
        let time = NavigationEngine.formatTime(nav.isGuiding ? nav.remainingTime : r.expectedTravelTime)
        panelInfo.text = "\(dist) · \(time)" + (nav.isGuiding ? " · เปิดเพลงในแอปต่อได้ เสียงนำทางจะพูดแทรก" : "")
        goButton.configuration?.title = nav.isGuiding ? "หยุดนำทาง" : "เริ่มนำทาง"
        goButton.configuration?.baseBackgroundColor = nav.isGuiding
            ? UIColor(red: 0.75, green: 0.18, blue: 0.18, alpha: 1)
            : UIColor(red: 0.1, green: 0.55, blue: 0.35, alpha: 1)
    }

    private func toggleGuidance() {
        let nav = NavigationEngine.shared
        if nav.authorizationDenied {
            if let url = URL(string: UIApplication.openSettingsURLString) { UIApplication.shared.open(url) }
        } else if nav.isGuiding {
            nav.stopGuidance()
        } else {
            nav.startGuidance()
            mapView.recenter()
        }
    }

    // MARK: - Search

    private func queryChanged() {
        let q = search.text ?? ""
        results.isHidden = q.isEmpty
        if q.isEmpty { completions = []; results.reloadData() } else { completer.queryFragment = q }
    }

    func completerDidUpdateResults(_ completer: MKLocalSearchCompleter) {
        completions = completer.results
        results.reloadData()
    }

    func completer(_ completer: MKLocalSearchCompleter, didFailWithError error: Error) {
        completions = []
        results.reloadData()
    }

    func textFieldShouldReturn(_ textField: UITextField) -> Bool {
        if let first = completions.first { choose(MKLocalSearch.Request(completion: first)) } else if let q = textField.text, !q.isEmpty {
            let req = MKLocalSearch.Request()
            req.naturalLanguageQuery = q
            req.region = completer.region
            choose(req)
        }
        return true
    }

    func tableView(_ tableView: UITableView, numberOfRowsInSection section: Int) -> Int { completions.count }

    func tableView(_ tableView: UITableView, cellForRowAt indexPath: IndexPath) -> UITableViewCell {
        let cell = tableView.dequeueReusableCell(withIdentifier: "c") ?? UITableViewCell(style: .subtitle, reuseIdentifier: "c")
        let c = completions[indexPath.row]
        cell.backgroundColor = .clear
        cell.textLabel?.text = c.title
        cell.textLabel?.textColor = .white
        cell.textLabel?.font = .systemFont(ofSize: 17, weight: .semibold)
        cell.detailTextLabel?.text = c.subtitle
        cell.detailTextLabel?.textColor = UIColor(white: 1, alpha: 0.6)
        cell.imageView?.image = UIImage(systemName: "mappin.circle.fill")
        cell.imageView?.tintColor = .systemRed
        return cell
    }

    func tableView(_ tableView: UITableView, didSelectRowAt indexPath: IndexPath) {
        tableView.deselectRow(at: indexPath, animated: true)
        choose(MKLocalSearch.Request(completion: completions[indexPath.row]))
    }

    private func choose(_ request: MKLocalSearch.Request) {
        search.resignFirstResponder()
        results.isHidden = true
        let nav = NavigationEngine.shared
        message = ("กำลังหาเส้นทาง…", "")
        nav.clearRoute()
        MKLocalSearch(request: request).start { [weak self] resp, _ in
            guard let self else { return }
            guard let item = resp?.mapItems.first else {
                self.message = ("ไม่พบสถานที่นี้", "ลองพิมพ์ชื่ออื่น หรือเลือกจากรายการ")
                self.refresh()
                return
            }
            nav.plan(to: item) { [weak self] err in
                self?.message = err == nil ? nil
                    : ("หาเส้นทางไป \(item.name ?? "ที่นี่") ไม่ได้", "ลองเลือกสถานที่อื่น หรือตรวจอินเทอร์เน็ต")
                self?.refresh()
            }
        }
    }
}
