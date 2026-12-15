#if DEBUG
import UIKit

/// Debug builds only: the car screen (CarScreenController, the same code CarPlay shows in a
/// navigation app's window) full screen on the phone in landscape, to try the left menu, the
/// web app's car layout and the map before Apple grants com.apple.developer.carplay-maps.
/// Opened from the "จอรถ" button on the phone (WebViewController).
final class CarPreviewController: UIViewController {

    private let car = CarScreenController()

    override func loadView() {
        let root = UIView()
        root.backgroundColor = .black

        addChild(car)
        car.view.translatesAutoresizingMaskIntoConstraints = false
        root.addSubview(car.view)
        car.didMove(toParent: self)

        var c = UIButton.Configuration.filled()
        c.cornerStyle = .capsule
        c.baseBackgroundColor = UIColor(white: 0.15, alpha: 0.9)
        c.baseForegroundColor = .white
        c.image = UIImage(systemName: "xmark")
        c.title = "ปิดจอรถ"
        c.imagePadding = 6
        c.contentInsets = NSDirectionalEdgeInsets(top: 8, leading: 12, bottom: 8, trailing: 12)
        let close = UIButton(configuration: c, primaryAction: UIAction { [weak self] _ in self?.close() })
        close.translatesAutoresizingMaskIntoConstraints = false
        root.addSubview(close)

        let safe = root.safeAreaLayoutGuide
        NSLayoutConstraint.activate([
            car.view.topAnchor.constraint(equalTo: safe.topAnchor),
            car.view.bottomAnchor.constraint(equalTo: safe.bottomAnchor),
            car.view.leadingAnchor.constraint(equalTo: safe.leadingAnchor),
            car.view.trailingAnchor.constraint(equalTo: safe.trailingAnchor),
            close.topAnchor.constraint(equalTo: safe.topAnchor, constant: 8),
            close.trailingAnchor.constraint(equalTo: safe.trailingAnchor, constant: -8),
        ])
        view = root
    }

    override var supportedInterfaceOrientations: UIInterfaceOrientationMask { .landscape }
    override var prefersStatusBarHidden: Bool { true }
    override var prefersHomeIndicatorAutoHidden: Bool { true }

    override func viewDidAppear(_ animated: Bool) {
        super.viewDidAppear(animated)
        rotate(to: .landscapeRight)
    }

    private func close() {
        car.disconnect()
        let scene = view.window?.windowScene
        dismiss(animated: true) {
            scene?.requestGeometryUpdate(.iOS(interfaceOrientations: .portrait))
        }
    }

    private func rotate(to mask: UIInterfaceOrientationMask) {
        setNeedsUpdateOfSupportedInterfaceOrientations()
        view.window?.windowScene?.requestGeometryUpdate(.iOS(interfaceOrientations: mask))
    }
}
#endif
