import Foundation
import ExpoModulesCore
import PencilKit
import UIKit

public class ExpoPencilKitModule: Module {
    // Single canvas view approach like the working example
    private var canvasView: PKCanvasView?
    private var toolPicker: PKToolPicker?
    private var undoManager: UndoManager?
    private var colorPickerViewController: UIColorPickerViewController?
    private var colorPickerDelegate: ColorPickerDelegate?
    private var toolPickerObserver: ToolPickerObserver?

    public func definition() -> ModuleDefinition {
        Name("ExpoPencilKitModule")

        // Module lifecycle
        OnCreate {
            // Register this module instance with the view
            ExpoPencilKitView.setModuleInstance(self)
        }



        // View manager for PencilKit canvas
        View(ExpoPencilKitView.self) {
            Events("onDrawStart", "onDrawEnd", "onDrawChange", "onCanUndoChanged", "onCanRedoChanged")

            Prop("imagePath") { (view: ExpoPencilKitView, imagePath: [String: Any]?) in
                view.setImagePath(imagePath)
            }

            Prop("interactionMode") { (view: ExpoPencilKitView, interactionMode: String?) in
                view.setInteractionMode(interactionMode)
            }
        }

        // Setup tool picker for a specific canvas
        AsyncFunction("setupToolPicker") { (viewTag: Int) in
            await MainActor.run {
                self.setupToolPicker(for: viewTag)
            }
        }

        // Clear drawing from canvas
        AsyncFunction("clearDrawing") { (viewTag: Int) in
            await MainActor.run {
                self.clearDrawing()
            }
        }

        // Undo last drawing action
        AsyncFunction("undo") { (viewTag: Int) in
            await MainActor.run {
                self.undoDrawing()
            }
        }

        // Redo last undone drawing action
        AsyncFunction("redo") { (viewTag: Int) in
            await MainActor.run {
                self.redoDrawing()
            }
        }

        // Capture drawing as PNG image
        AsyncFunction("captureDrawing") { (viewTag: Int) -> String in
            return await MainActor.run {
                return self.captureDrawing()
            }
        }

        // Get canvas data as base64
        AsyncFunction("getCanvasDataAsBase64") { (viewTag: Int) -> String in
            return await MainActor.run {
                return self.getCanvasDataAsBase64()
            }
        }

        // Analyze the current PencilKit strokes and return the dominant color group.
        AsyncFunction("analyzeDrawingColors") { (viewTag: Int) -> [String: Any]? in
            return await MainActor.run {
                return self.analyzeDrawingColors()
            }
        }

        // Export PencilKit stroke paths as readable JSON-compatible data.
        AsyncFunction("exportDrawingStrokes") { (viewTag: Int) -> [String: Any] in
            return await MainActor.run {
                return self.exportDrawingStrokes()
            }
        }

        // Set canvas data from base64
        AsyncFunction("setCanvasDataFromBase64") { (viewTag: Int, base64String: String) -> Bool in
            return await MainActor.run {
                return self.setCanvasDataFromBase64(base64String: base64String)
            }
        }

        // Check if undo is possible
        AsyncFunction("canUndo") { (viewTag: Int) -> Bool in
            return await MainActor.run {
                return self.canPerformUndo()
            }
        }

        // Check if redo is possible
        AsyncFunction("canRedo") { (viewTag: Int) -> Bool in
            return await MainActor.run {
                return self.canPerformRedo()
            }
        }

        // Show color picker
        AsyncFunction("showColorPicker") { (viewTag: Int) in
            await MainActor.run {
                self.showColorPicker()
            }
        }

        // Switch PencilKit ink type / tool
        AsyncFunction("setInkingTool") { (viewTag: Int, inkType: String, colorString: String?, width: Double?) in
            await MainActor.run {
                self.setInkingTool(inkType: inkType, colorString: colorString, width: width)
            }
        }

        // Set canvas background color
        AsyncFunction("setCanvasBackgroundColor") { (viewTag: Int, colorString: String) in
            await MainActor.run {
                self.setCanvasBackgroundColor(colorString)
            }
        }

        // Get canvas background color
        AsyncFunction("getCanvasBackgroundColor") { (viewTag: Int) -> String in
            return await MainActor.run {
                return self.getCanvasBackgroundColor()
            }
        }
    }

    // MARK: - Canvas Registration

    func registerCanvasView(_ canvas: PKCanvasView) {
        self.canvasView = canvas
    }

    func unregisterCanvasView() {
        self.canvasView = nil
        self.toolPicker = nil
        self.undoManager = nil
    }

    // MARK: - Private Methods

    private func setupToolPicker(for viewTag: Int) {
        guard let canvasView = self.canvasView else {
            return
        }

        toolPicker = PKToolPicker()

        // Configure tool picker
        toolPicker?.setVisible(true, forFirstResponder: canvasView)
        toolPicker?.addObserver(canvasView)

        // Create and add tool picker observer
        toolPickerObserver = ToolPickerObserver()
        toolPicker?.addObserver(toolPickerObserver!)

        // Make canvas view first responder
        canvasView.becomeFirstResponder()

        // Get the undo manager from canvas view
        undoManager = canvasView.undoManager
    }

    private func clearDrawing() {
        canvasView?.drawing = PKDrawing()
    }

    private func undoDrawing() {
        guard let undoManager = undoManager else {
            return
        }

        if undoManager.canUndo {
            undoManager.undo()
        }
    }

    private func redoDrawing() {
        guard let undoManager = undoManager else {
            return
        }

        if undoManager.canRedo {
            undoManager.redo()
        }
    }

    private func captureDrawing() -> String {
        guard let canvasView = canvasView else {
            return ""
        }

        let sourceSize = canvasView.bounds.size
        guard sourceSize.width > 0, sourceSize.height > 0 else {
            return ""
        }

        let maxPreviewSide: CGFloat = 512
        let scale = min(maxPreviewSide / sourceSize.width, maxPreviewSide / sourceSize.height)
        let previewSize = CGSize(width: sourceSize.width * scale, height: sourceSize.height * scale)
        let rendererFormat = UIGraphicsImageRendererFormat()
        rendererFormat.scale = 1

        let renderer = UIGraphicsImageRenderer(size: previewSize, format: rendererFormat)
        let image = renderer.image { context in
            context.cgContext.scaleBy(x: scale, y: scale)
            canvasView.drawHierarchy(in: canvasView.bounds, afterScreenUpdates: false)
        }

        guard let imageData = image.pngData() else {
            return ""
        }

        let base64String = imageData.base64EncodedString()
        return base64String
    }

    private func getCanvasDataAsBase64() -> String {
        guard let canvasView = canvasView else {
            return ""
        }

        let drawingData = canvasView.drawing.dataRepresentation()
        let base64String = drawingData.base64EncodedString()
        return base64String
    }

    private func analyzeDrawingColors() -> [String: Any]? {
        guard let canvasView = canvasView else {
            return nil
        }

        let strokes = canvasView.drawing.strokes
        if strokes.isEmpty {
            return nil
        }

        var groupWeights: [String: Double] = [
            "warm": 0,
            "cool": 0,
            "soft": 0,
            "greenBlue": 0,
            "neutral": 0
        ]
        var colorWeights: [String: Double] = [:]
        var totalWeight = 0.0

        for stroke in strokes {
            let components = rgbaComponents(from: stroke.ink.color)
            if components.alpha < 0.05 {
                continue
            }

            let pointWeight = Double(max(stroke.path.count, 1))
            let weight = pointWeight * Double(components.alpha)
            if weight <= 0 {
                continue
            }

            let color = UIColor(
                red: components.red,
                green: components.green,
                blue: components.blue,
                alpha: 1
            )
            let hex = "#\(hexStringFromColor(color))"
            let groupKey = colorGroupKey(for: color)

            groupWeights[groupKey, default: 0] += weight
            colorWeights[hex, default: 0] += weight
            totalWeight += weight
        }

        if totalWeight <= 0 {
            return nil
        }

        let dominantGroup = groupWeights.max { first, second in
            first.value < second.value
        }?.key

        guard let dominantGroup = dominantGroup else {
            return nil
        }

        let dominantColor = colorWeights.max { first, second in
            first.value < second.value
        }?.key ?? "#000000"

        var groupRatios: [String: Double] = [:]
        for (key, value) in groupWeights {
            groupRatios[key] = value / totalWeight
        }

        let palette = colorWeights
            .sorted { first, second in first.value > second.value }
            .prefix(6)
            .map { item -> [String: Any] in
                let color = colorFromHexString(item.key)
                return [
                    "color": item.key,
                    "group": colorGroupKey(for: color),
                    "weight": item.value / totalWeight
                ]
            }

        return [
            "dominantGroup": dominantGroup,
            "dominantColor": dominantColor,
            "groups": groupRatios,
            "palette": Array(palette)
        ]
    }

    private func exportDrawingStrokes() -> [String: Any] {
        guard let canvasView = canvasView else {
            return [
                "version": 1,
                "coordinateSpace": ["width": 0, "height": 0],
                "strokes": []
            ]
        }

        let strokes = canvasView.drawing.strokes.enumerated().map { index, stroke -> [String: Any] in
            let components = rgbaComponents(from: stroke.ink.color)
            let color = UIColor(
                red: components.red,
                green: components.green,
                blue: components.blue,
                alpha: components.alpha
            )
            let bounds = stroke.renderBounds
            let points = stroke.path.map { point -> [String: Any] in
                return [
                    "x": Double(point.location.x),
                    "y": Double(point.location.y),
                    "timeOffset": point.timeOffset,
                    "force": Double(point.force),
                    "altitude": Double(point.altitude),
                    "azimuth": Double(point.azimuth),
                    "size": [
                        "width": Double(point.size.width),
                        "height": Double(point.size.height)
                    ],
                    "opacity": Double(point.opacity)
                ]
            }

            return [
                "id": "stroke-\(index)",
                "inkType": String(describing: stroke.ink.inkType),
                "color": "#\(hexStringFromColor(color))",
                "alpha": Double(components.alpha),
                "bounds": [
                    "x": Double(bounds.origin.x),
                    "y": Double(bounds.origin.y),
                    "width": Double(bounds.size.width),
                    "height": Double(bounds.size.height)
                ],
                "points": points
            ]
        }

        return [
            "version": 1,
            "coordinateSpace": [
                "width": Double(canvasView.bounds.width),
                "height": Double(canvasView.bounds.height)
            ],
            "strokes": strokes
        ]
    }

    private func setCanvasDataFromBase64(base64String: String) -> Bool {
        guard let canvasView = canvasView else {
            return false
        }

        guard let drawingData = Data(base64Encoded: base64String) else {
            return false
        }

        do {
            let drawing = try PKDrawing(data: drawingData)
            canvasView.drawing = drawing
            return true
        } catch {
            return false
        }
    }

    private func canPerformUndo() -> Bool {
        guard let undoManager = undoManager else {
            return false
        }

        return undoManager.canUndo
    }

    private func canPerformRedo() -> Bool {
        guard let undoManager = undoManager else {
            return false
        }

        return undoManager.canRedo
    }

    private func setInkingTool(inkType: String, colorString: String?, width: Double?) {
        guard let canvasView = canvasView else {
            return
        }

        let currentTool = canvasView.tool as? PKInkingTool
        let color = colorString
            .flatMap { colorFromHexString($0) }
            ?? currentTool?.color
            ?? UIColor.black
        let resolvedWidth = CGFloat(width ?? Double(currentTool?.width ?? 6))

        let resolvedInk: PKInk.InkType

        switch inkType {
        case "pencil":
            resolvedInk = .pencil
        case "watercolor":
            if #available(iOS 17.0, *) {
                resolvedInk = .watercolor
            } else {
                resolvedInk = .marker
            }
        case "marker":
            resolvedInk = .marker
        case "fountainPen":
            if #available(iOS 17.0, *) {
                resolvedInk = .fountainPen
            } else {
                resolvedInk = .pen
            }
        case "crayon":
            if #available(iOS 17.0, *) {
                resolvedInk = .crayon
            } else {
                resolvedInk = .pencil
            }
        default:
            resolvedInk = .pen
        }

        canvasView.tool = PKInkingTool(
            inkType: resolvedInk,
            color: color,
            width: resolvedWidth
        )
    }

    private func showColorPicker() {
        // Get the key window scene and root view controller
        guard let windowScene = UIApplication.shared.connectedScenes.first as? UIWindowScene,
              let rootViewController = windowScene.windows.first?.rootViewController else {
            return
        }

        // Find the topmost presented view controller
        var topViewController = rootViewController
        while let presentedViewController = topViewController.presentedViewController {
            topViewController = presentedViewController
        }

        colorPickerViewController = UIColorPickerViewController()
        colorPickerDelegate = ColorPickerDelegate(module: self)
        colorPickerViewController?.delegate = colorPickerDelegate

        topViewController.present(colorPickerViewController!, animated: true)
    }

    private func setCanvasBackgroundColor(_ colorString: String) {
        let color = colorFromHexString(colorString)
        canvasView?.backgroundColor = color
    }

    private func getCanvasBackgroundColor() -> String {
        guard let canvasView = canvasView else {
            return "FFFFFF" // Default to white
        }

        return hexStringFromColor(canvasView.backgroundColor ?? UIColor.white)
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

    private func rgbaComponents(from color: UIColor) -> (red: CGFloat, green: CGFloat, blue: CGFloat, alpha: CGFloat) {
        var red: CGFloat = 0
        var green: CGFloat = 0
        var blue: CGFloat = 0
        var alpha: CGFloat = 0

        if color.getRed(&red, green: &green, blue: &blue, alpha: &alpha) {
            return (red, green, blue, alpha)
        }

        var white: CGFloat = 0
        if color.getWhite(&white, alpha: &alpha) {
            return (white, white, white, alpha)
        }

        return (0, 0, 0, 1)
    }

    private func colorGroupKey(for color: UIColor) -> String {
        var hue: CGFloat = 0
        var saturation: CGFloat = 0
        var brightness: CGFloat = 0
        var alpha: CGFloat = 0

        if !color.getHue(&hue, saturation: &saturation, brightness: &brightness, alpha: &alpha) {
            return "neutral"
        }

        let hueDegrees = hue * 360.0

        if saturation < 0.15 ||
            brightness < 0.12 ||
            (brightness > 0.94 && saturation < 0.25) {
            return "neutral"
        }

        if hueDegrees >= 15 && hueDegrees < 45 && brightness < 0.62 {
            return "neutral"
        }

        if hueDegrees >= 345 || hueDegrees < 65 {
            return "warm"
        }

        if hueDegrees >= 65 && hueDegrees < 185 {
            return "greenBlue"
        }

        if hueDegrees >= 185 && hueDegrees < 270 {
            return "cool"
        }

        return "soft"
    }

    // MARK: - Color Picker Delegate Methods

    internal func colorPickerDidFinish(with color: UIColor) {
        canvasView?.backgroundColor = color
    }

    internal func colorPickerDidSelectColor(_ color: UIColor) {
        canvasView?.backgroundColor = color
    }


}

// MARK: - Tool Picker Observer Helper Class

private class ToolPickerObserver: NSObject, PKToolPickerObserver {

    func toolPickerFramesObscuredDidChange(_ toolPicker: PKToolPicker) {
        // Tool picker frames obscured changed
    }

    func toolPickerVisibilityDidChange(_ toolPicker: PKToolPicker) {
        // Tool picker visibility changed
    }

    func toolPickerIsRulerActiveDidChange(_ toolPicker: PKToolPicker) {
        // Tool picker ruler active changed
    }

    func toolPickerSelectedToolDidChange(_ toolPicker: PKToolPicker) {
        // Tool picker selected tool changed
    }
}

// MARK: - Color Picker Delegate Helper Class

private class ColorPickerDelegate: NSObject, UIColorPickerViewControllerDelegate {
    weak var module: ExpoPencilKitModule?

    init(module: ExpoPencilKitModule) {
        self.module = module
        super.init()
    }

    func colorPickerViewControllerDidFinish(_ viewController: UIColorPickerViewController) {
        module?.colorPickerDidFinish(with: viewController.selectedColor)
        viewController.dismiss(animated: true)
    }

    func colorPickerViewControllerDidSelectColor(_ viewController: UIColorPickerViewController) {
        module?.colorPickerDidSelectColor(viewController.selectedColor)
    }
}
