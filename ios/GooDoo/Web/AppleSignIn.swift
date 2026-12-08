import AuthenticationServices
import UIKit

/// Apple's native "Sign in with Apple" sheet, started by the web app's login screen
/// (`GooDooNative.signInWithApple(nonce)`). The result goes back to the page as
/// `window.goodooAppleResult({...})`; the page posts it to the server (/auth/apple), which checks
/// the identity token with Apple and signs the user in.
final class AppleSignIn: NSObject, ASAuthorizationControllerDelegate, ASAuthorizationControllerPresentationContextProviding {

    private let anchor: UIWindow?
    private let done: ([String: Any]) -> Void
    private var keepAlive: AppleSignIn?

    private init(anchor: UIWindow?, done: @escaping ([String: Any]) -> Void) {
        self.anchor = anchor
        self.done = done
    }

    /// Shows the sheet. [nonce] comes from the server and ends up inside the identity token.
    static func start(nonce: String, from host: UIViewController?, done: @escaping ([String: Any]) -> Void) {
        let request = ASAuthorizationAppleIDProvider().createRequest()
        request.requestedScopes = [.fullName, .email]
        request.nonce = nonce
        let me = AppleSignIn(anchor: host?.view.window, done: done)
        me.keepAlive = me          // the controller holds its delegate weakly
        let controller = ASAuthorizationController(authorizationRequests: [request])
        controller.delegate = me
        controller.presentationContextProvider = me
        controller.performRequests()
    }

    func presentationAnchor(for controller: ASAuthorizationController) -> ASPresentationAnchor {
        anchor ?? ASPresentationAnchor()
    }

    func authorizationController(controller: ASAuthorizationController,
                                 didCompleteWithAuthorization authorization: ASAuthorization) {
        defer { keepAlive = nil }
        guard let cred = authorization.credential as? ASAuthorizationAppleIDCredential,
              let tokenData = cred.identityToken, let token = String(data: tokenData, encoding: .utf8) else {
            done(["error": "no_token"])
            return
        }
        var result: [String: Any] = ["identityToken": token]
        if let code = cred.authorizationCode, let s = String(data: code, encoding: .utf8) {
            result["authorizationCode"] = s
        }
        // Name only arrives the first time the user signs in to GooDoo.
        if let n = cred.fullName {
            let name = PersonNameComponentsFormatter.localizedString(from: n, style: .default)
            if !name.isEmpty { result["name"] = name }
        }
        done(result)
    }

    func authorizationController(controller: ASAuthorizationController, didCompleteWithError error: Error) {
        defer { keepAlive = nil }
        let cancelled = (error as? ASAuthorizationError)?.code == .canceled
        done(["error": cancelled ? "cancelled" : "failed"])
    }
}
