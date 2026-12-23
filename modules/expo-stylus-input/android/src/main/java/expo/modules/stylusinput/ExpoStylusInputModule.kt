package expo.modules.stylusinput

import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class ExpoStylusInputModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("ExpoStylusInputModule")

    View(ExpoStylusInputView::class) {
      Events(
        "onStylusDown",
        "onStylusMove",
        "onStylusUp",
        "onStylusCancel"
      )
    }
  }
}
