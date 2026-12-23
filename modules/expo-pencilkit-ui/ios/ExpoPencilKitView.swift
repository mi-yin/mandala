import Foundation
import ExpoModulesCore
import PencilKit
import UIKit

public class ExpoPencilKitView: ExpoView, PKCanvasViewDelegate, PKToolPickerObserver, UIScrollViewDelegate {
    private let scrollView = UIScrollView()
    private let contentView = UIView()
    private let backgroundImageView = UIImageView()
    private let canvasView = PKCanvasView()
    private var interactionMode = "draw"
    private var imageTintColor: UIColor?

    // Static reference to module for communication
    private static weak var moduleInstance: ExpoPencilKitModule?

    // Event handlers
    let onDrawStart = EventDispatcher()
    let onDrawEnd = EventDispatcher()
    let onDrawChange = EventDispatcher()
    let onCanUndoChanged = EventDispatcher()
    let onCanRedoChanged = EventDispatcher()

    required init(appContext: AppContext? = nil) {
        super.init(appContext: appContext)
        setupCanvasView()
    }

    private func setupCanvasView() {
        scrollView.delegate = self
        scrollView.minimumZoomScale = 0.5
        scrollView.maximumZoomScale = 4.0
        scrollView.bounces = true
        scrollView.bouncesZoom = true
        scrollView.showsHorizontalScrollIndicator = false
        scrollView.showsVerticalScrollIndicator = false
        scrollView.alwaysBounceHorizontal = false
        scrollView.alwaysBounceVertical = false
        scrollView.panGestureRecognizer.minimumNumberOfTouches = 2

        addSubview(scrollView)
        scrollView.translatesAutoresizingMaskIntoConstraints = false
        NSLayoutConstraint.activate([
            scrollView.topAnchor.constraint(equalTo: topAnchor),
            scrollView.leadingAnchor.constraint(equalTo: leadingAnchor),
            scrollView.trailingAnchor.constraint(equalTo: trailingAnchor),
            scrollView.bottomAnchor.constraint(equalTo: bottomAnchor)
        ])

        scrollView.addSubview(contentView)
        contentView.frame = bounds
        contentView.backgroundColor = .white

        backgroundImageView.contentMode = .scaleAspectFit
        backgroundImageView.clipsToBounds = true
        backgroundImageView.frame = contentView.bounds
        contentView.addSubview(backgroundImageView)

        canvasView.frame = contentView.bounds
        canvasView.drawingPolicy = .anyInput
        canvasView.overrideUserInterfaceStyle = .light
        canvasView.isMultipleTouchEnabled = true
        canvasView.isOpaque = false
        canvasView.backgroundColor = UIColor.clear
        canvasView.delegate = self
        canvasView.isScrollEnabled = false
        canvasView.isUserInteractionEnabled = true
        canvasView.drawing = PKDrawing()
        contentView.addSubview(canvasView)

        applyInteractionMode()
    }

    public override func layoutSubviews() {
        super.layoutSubviews()

        scrollView.frame = bounds
        contentView.frame = CGRect(origin: .zero, size: bounds.size)
        backgroundImageView.frame = contentView.bounds
        canvasView.frame = contentView.bounds
        scrollView.contentSize = contentView.bounds.size
        updateContentInset()
    }

    public override func didMoveToSuperview() {
        super.didMoveToSuperview()

        if superview != nil {
            // Register canvas view with the module
            ExpoPencilKitView.moduleInstance?.registerCanvasView(canvasView)

        } else {
            // Unregister when removed from superview
            ExpoPencilKitView.moduleInstance?.unregisterCanvasView()

        }
    }

    // Static method for module to register itself
    static func setModuleInstance(_ module: ExpoPencilKitModule) {
        moduleInstance = module
    }

    // MARK: - Props

    func setImagePath(_ imagePath: [String: Any]?) {
        guard let imagePath = imagePath,
              let uriString = imagePath["uri"] as? String,
              let url = URL(string: uriString) else {
            return
        }

        imageTintColor = (imagePath["tintColor"] as? String).flatMap(colorFromHexString)

        DispatchQueue.global(qos: .userInitiated).async { [weak self] in
            guard let data = try? Data(contentsOf: url),
                  let image = UIImage(data: data) else {
                return
            }

            DispatchQueue.main.async {
                self?.setBackgroundImage(image)
            }
        }
    }

    private func setBackgroundImage(_ image: UIImage) {
        if let imageTintColor {
            backgroundImageView.image = image.withRenderingMode(.alwaysTemplate)
            backgroundImageView.tintColor = imageTintColor
        } else {
            backgroundImageView.image = image.withRenderingMode(.alwaysOriginal)
            backgroundImageView.tintColor = nil
        }
    }

    private func colorFromHexString(_ hexString: String) -> UIColor? {
        let sanitized = hexString
            .trimmingCharacters(in: .whitespacesAndNewlines)
            .replacingOccurrences(of: "#", with: "")

        guard sanitized.count == 6, let rgb = UInt64(sanitized, radix: 16) else {
            return nil
        }

        return UIColor(
            red: CGFloat((rgb & 0xFF0000) >> 16) / 255.0,
            green: CGFloat((rgb & 0x00FF00) >> 8) / 255.0,
            blue: CGFloat(rgb & 0x0000FF) / 255.0,
            alpha: 1
        )
    }

    func setInteractionMode(_ mode: String?) {
        interactionMode = mode == "move" ? "move" : "draw"
        applyInteractionMode()
    }

    private func applyInteractionMode() {
        let isMoveMode = interactionMode == "move"

        scrollView.panGestureRecognizer.minimumNumberOfTouches = isMoveMode ? 1 : 2
        canvasView.isUserInteractionEnabled = !isMoveMode

        if !isMoveMode {
            canvasView.becomeFirstResponder()
        }
    }

    // MARK: - PKCanvasViewDelegate

    public func canvasViewDidBeginUsingTool(_ canvasView: PKCanvasView) {
        let data = canvasView.drawing.dataRepresentation().base64EncodedString()
        onDrawStart([
            "data": data
        ])
    }

    public func canvasViewDidEndUsingTool(_ canvasView: PKCanvasView) {
        let data = canvasView.drawing.dataRepresentation().base64EncodedString()
        onDrawEnd([
            "data": data
        ])
        emitUndoRedoStateChanges()
    }

    public func canvasViewDrawingDidChange(_ canvasView: PKCanvasView) {
        let data = canvasView.drawing.dataRepresentation().base64EncodedString()
        onDrawChange([
            "data": data
        ])
        emitUndoRedoStateChanges()
    }

    // MARK: - UIScrollViewDelegate

    public func viewForZooming(in scrollView: UIScrollView) -> UIView? {
        return contentView
    }

    public func scrollViewDidZoom(_ scrollView: UIScrollView) {
        updateContentInset()
    }

    // MARK: - PKToolPickerObserver

    public func toolPickerFramesObscuredDidChange(_ toolPicker: PKToolPicker) {
        // Handle tool picker frame changes if needed
    }

    public func toolPickerVisibilityDidChange(_ toolPicker: PKToolPicker) {
        // Handle tool picker visibility changes if needed
    }

    public func toolPickerIsRulerActiveDidChange(_ toolPicker: PKToolPicker) {
        // Handle ruler state changes if needed
    }

    public func toolPickerSelectedToolDidChange(_ toolPicker: PKToolPicker) {
        // Handle tool selection changes if needed
    }

    // MARK: - Helper Methods

    private func updateContentInset() {
        let horizontalInset = max((scrollView.bounds.width - scrollView.contentSize.width) * 0.5, 0.0)
        let verticalInset = max((scrollView.bounds.height - scrollView.contentSize.height) * 0.5, 0.0)

        scrollView.contentInset = UIEdgeInsets(
            top: verticalInset,
            left: horizontalInset,
            bottom: verticalInset,
            right: horizontalInset
        )
    }

    private func emitUndoRedoStateChanges() {
        guard let undoManager = canvasView.undoManager else { return }

        let canUndo = undoManager.canUndo
        let canRedo = undoManager.canRedo

        onCanUndoChanged([
            "canUndo": canUndo
        ])
        onCanRedoChanged([
            "canRedo": canRedo
        ])
    }

    // Override to allow becoming first responder
    public override var canBecomeFirstResponder: Bool {
        return canvasView.canBecomeFirstResponder
    }

    public override func becomeFirstResponder() -> Bool {
        return canvasView.becomeFirstResponder()
    }

    public override func resignFirstResponder() -> Bool {
        return canvasView.resignFirstResponder()
    }



    // MARK: - Helper Methods

    private func colorFromHexString(_ hexString: String) -> UIColor {
        var hexSanitized = hexString.trimmingCharacters(in: .whitespacesAndNewlines)
        hexSanitized = hexSanitized.replacingOccurrences(of: "#", with: "")

        var rgb: UInt64 = 0
        Scanner(string: hexSanitized).scanHexInt64(&rgb)

        let red, green, blue, alpha: CGFloat

        if hexSanitized.count <= 6 {
            // RGB format
            red = CGFloat((rgb & 0xFF0000) >> 16) / 255.0
            green = CGFloat((rgb & 0x00FF00) >> 8) / 255.0
            blue = CGFloat(rgb & 0x0000FF) / 255.0
            alpha = 1.0
        } else {
            // RGBA format
            red = CGFloat((rgb & 0xFF000000) >> 24) / 255.0
            green = CGFloat((rgb & 0x00FF0000) >> 16) / 255.0
            blue = CGFloat((rgb & 0x0000FF00) >> 8) / 255.0
            alpha = CGFloat(rgb & 0x000000FF) / 255.0
        }

        return UIColor(red: red, green: green, blue: blue, alpha: alpha)
    }

    private func hexStringFromColor(_ color: UIColor) -> String {
        var red: CGFloat = 0
        var green: CGFloat = 0
        var blue: CGFloat = 0
        var alpha: CGFloat = 0

        color.getRed(&red, green: &green, blue: &blue, alpha: &alpha)

        let redInt = Int(red * 255.0)
        let greenInt = Int(green * 255.0)
        let blueInt = Int(blue * 255.0)

        return String(format: "%02X%02X%02X", redInt, greenInt, blueInt)
    }
}

// MARK: - Color Picker Delegate Helper Class for Ref Methods

private class ColorPickerDelegate: NSObject, UIColorPickerViewControllerDelegate {
    private let onColorSelected: (UIColor) -> Void

    init(onColorSelected: @escaping (UIColor) -> Void) {
        self.onColorSelected = onColorSelected
        super.init()
    }

    func colorPickerViewControllerDidFinish(_ viewController: UIColorPickerViewController) {
        onColorSelected(viewController.selectedColor)
        viewController.dismiss(animated: true)
    }

    func colorPickerViewControllerDidSelectColor(_ viewController: UIColorPickerViewController) {
        onColorSelected(viewController.selectedColor)
    }
}
