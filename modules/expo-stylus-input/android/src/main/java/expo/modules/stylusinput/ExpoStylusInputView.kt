package expo.modules.stylusinput

import android.annotation.SuppressLint
import android.content.Context
import android.view.InputDevice
import android.view.MotionEvent
import expo.modules.kotlin.AppContext
import expo.modules.kotlin.records.Field
import expo.modules.kotlin.records.Record
import expo.modules.kotlin.viewevent.EventDispatcher
import expo.modules.kotlin.viewevent.ViewEventCallback
import expo.modules.kotlin.views.ExpoView

data class StylusInputEventRecord(
  @Field val x: Double,
  @Field val y: Double,
  @Field val pressure: Double,
  @Field val isStylus: Boolean,
  @Field val timestamp: Double
) : Record

@SuppressLint("ViewConstructor")
class ExpoStylusInputView(
  context: Context,
  appContext: AppContext
) : ExpoView(context, appContext) {

  private val onStylusDown by EventDispatcher<StylusInputEventRecord>()
  private val onStylusMove by EventDispatcher<StylusInputEventRecord>()
  private val onStylusUp by EventDispatcher<StylusInputEventRecord>()
  private val onStylusCancel by EventDispatcher<StylusInputEventRecord>()

  private var activePointerId: Int = MotionEvent.INVALID_POINTER_ID

  init {
    isClickable = true
    isFocusable = false
    setWillNotDraw(true)
  }

  override fun dispatchTouchEvent(event: MotionEvent): Boolean {
    handleTouchEvent(event)
    return true
  }

  private fun handleTouchEvent(event: MotionEvent) {
    when (event.actionMasked) {
      MotionEvent.ACTION_DOWN -> {
        activePointerId = event.getPointerId(0)
        parent?.requestDisallowInterceptTouchEvent(true)
        emit(onStylusDown, event, 0)
      }

      MotionEvent.ACTION_MOVE -> {
        val pointerIndex = event.findPointerIndex(activePointerId)
        if (pointerIndex < 0) {
          return
        }

        for (historyIndex in 0 until event.historySize) {
          emitHistorical(onStylusMove, event, pointerIndex, historyIndex)
        }

        emit(onStylusMove, event, pointerIndex)
      }

      MotionEvent.ACTION_UP -> {
        val pointerIndex = event.findPointerIndex(activePointerId)
        if (pointerIndex >= 0) {
          emit(onStylusUp, event, pointerIndex)
        }
        clearPointer()
      }

      MotionEvent.ACTION_CANCEL -> {
        val pointerIndex = event.findPointerIndex(activePointerId)
        if (pointerIndex >= 0) {
          emit(onStylusCancel, event, pointerIndex)
        }
        clearPointer()
      }

      MotionEvent.ACTION_POINTER_UP -> {
        val actionIndex = event.actionIndex
        if (event.getPointerId(actionIndex) == activePointerId) {
          emit(onStylusUp, event, actionIndex)
          clearPointer()
        }
      }
    }
  }

  private fun clearPointer() {
    activePointerId = MotionEvent.INVALID_POINTER_ID
    parent?.requestDisallowInterceptTouchEvent(false)
  }

  private fun emit(
    dispatcher: ViewEventCallback<StylusInputEventRecord>,
    event: MotionEvent,
    pointerIndex: Int
  ) {
    dispatcher(
      buildPayload(
        event,
        pointerIndex,
        event.getX(pointerIndex),
        event.getY(pointerIndex),
        event.getPressure(pointerIndex),
        event.eventTime
      )
    )
  }

  private fun emitHistorical(
    dispatcher: ViewEventCallback<StylusInputEventRecord>,
    event: MotionEvent,
    pointerIndex: Int,
    historyIndex: Int
  ) {
    dispatcher(
      buildPayload(
        event,
        pointerIndex,
        event.getHistoricalX(pointerIndex, historyIndex),
        event.getHistoricalY(pointerIndex, historyIndex),
        event.getHistoricalPressure(pointerIndex, historyIndex),
        event.getHistoricalEventTime(historyIndex)
      )
    )
  }

  private fun buildPayload(
    event: MotionEvent,
    pointerIndex: Int,
    rawX: Float,
    rawY: Float,
    rawPressure: Float,
    timestamp: Long
  ): StylusInputEventRecord {
    val density = resources.displayMetrics.density.coerceAtLeast(1f)
    val toolType = event.getToolType(pointerIndex)
    val isStylus =
      toolType == MotionEvent.TOOL_TYPE_STYLUS ||
        toolType == MotionEvent.TOOL_TYPE_ERASER ||
        (event.source and InputDevice.SOURCE_STYLUS) == InputDevice.SOURCE_STYLUS

    val normalizedPressure = rawPressure.toDouble().coerceIn(0.0, 1.0)
    val pressure =
      if (isStylus && normalizedPressure <= 0.001) {
        0.5
      } else {
        normalizedPressure
      }

    return StylusInputEventRecord(
      x = (rawX / density).toDouble(),
      y = (rawY / density).toDouble(),
      pressure = pressure,
      isStylus = isStylus,
      timestamp = timestamp.toDouble()
    )
  }
}
