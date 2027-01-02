import ARKit
import Capacitor
import QuickLook

/// Opens 3D models in AR Quick Look, and keeps the screen on in a VR viewer. See immersive.ts.
@objc(ImmersivePlugin)
public class ImmersivePlugin: CAPPlugin, CAPBridgedPlugin, QLPreviewControllerDataSource {
    public let identifier = "ImmersivePlugin"
    public let jsName = "Immersive"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "openModel", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "setVrMode", returnType: CAPPluginReturnPromise)
    ]
    private var model: URL?

    /// The .usdz is inside the app, so this works without a connection.
    @objc func openModel(_ call: CAPPluginCall) {
        let file = call.getString("file") ?? ""
        guard !file.contains(".."), let model = Bundle.main.url(forResource: "public/" + file, withExtension: nil) else {
            call.reject("Model not found")
            return
        }
        DispatchQueue.main.async {
            guard let screen = self.bridge?.viewController else {
                call.resolve(["opened": false])
                return
            }
            self.model = model
            let preview = QLPreviewController()
            preview.dataSource = self
            screen.present(preview, animated: true) { call.resolve(["opened": true]) }
        }
    }

    /// iOS has no supported way to turn the screen for one page, so the app asks the buyer to turn the phone.
    @objc func setVrMode(_ call: CAPPluginCall) {
        let on = call.getBool("on") ?? false
        DispatchQueue.main.async {
            UIApplication.shared.isIdleTimerDisabled = on
            call.resolve()
        }
    }

    public func numberOfPreviewItems(in controller: QLPreviewController) -> Int { model == nil ? 0 : 1 }

    public func previewController(_ controller: QLPreviewController, previewItemAt index: Int) -> QLPreviewItem {
        let item = ARQuickLookPreviewItem(fileAt: model!)
        item.allowsContentScaling = false
        return item
    }
}
