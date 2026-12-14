import DeviceActivity
import Foundation

final class ScreenTimeMonitor: DeviceActivityMonitor {
  override func intervalDidStart(for activity: DeviceActivityName) {
    super.intervalDidStart(for: activity)
    restore(activity)
  }

  override func intervalDidEnd(for activity: DeviceActivityName) {
    super.intervalDidEnd(for: activity)
    restore(activity)
  }

  private func restore(_ activity: DeviceActivityName) {
    guard activity == ScreenTimeState.activity else { return }
    // The current expiration is checked again by apply, including after a new break.
    try? ScreenTimeState().apply()
  }
}
