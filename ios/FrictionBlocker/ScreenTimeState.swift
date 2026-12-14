import DeviceActivity
import FamilyControls
import Foundation
import ManagedSettings

@available(iOS 16.0, *)
struct ScreenTimeState {
  static let activity = DeviceActivityName("mindful-break")
  private let defaults: UserDefaults
  private let store = ManagedSettingsStore(named: .init("mindful-pause"))

  init() throws {
    guard let identifier = Bundle.main.object(forInfoDictionaryKey: "MindfulAppGroup") as? String,
          FileManager.default.containerURL(
            forSecurityApplicationGroupIdentifier: identifier
          ) != nil,
          let defaults = UserDefaults(suiteName: identifier) else {
      throw ScreenTimeError.appGroup
    }
    self.defaults = defaults
  }

  var selection: FamilyActivitySelection {
    guard let data = defaults.data(forKey: "selection"),
          let selection = try? JSONDecoder().decode(FamilyActivitySelection.self, from: data) else {
      return FamilyActivitySelection()
    }
    return selection
  }

  var count: Int {
    selection.applicationTokens.count + selection.categoryTokens.count + selection.webDomainTokens.count
  }

  var enabled: Bool { defaults.bool(forKey: "enabled") }
  var until: Double { defaults.double(forKey: "until") }
  var pauseSeconds: Int { defaults.object(forKey: "pause") as? Int ?? 5 }
  var snoozeMinutes: Int { defaults.object(forKey: "snooze") as? Int ?? 5 }

  func select(_ selection: FamilyActivitySelection) throws {
    defaults.set(try JSONEncoder().encode(selection), forKey: "selection")
    if count == 0 {
      setEnabled(false)
    } else {
      apply()
    }
  }

  func configure(pause: Int, snooze: Int) {
    defaults.set(pause, forKey: "pause")
    defaults.set(snooze, forKey: "snooze")
  }

  func setEnabled(_ enabled: Bool) {
    defaults.set(enabled, forKey: "enabled")
    endBreak()
  }

  func allowBreak() throws {
    let end = Date(timeIntervalSince1970: ceil(Date().timeIntervalSince1970) + Double(snoozeMinutes * 60))
    let components: Set<Calendar.Component> = [.year, .month, .day, .hour, .minute, .second]
    let calendar = Calendar.current
    // Schedule reapplying the shield at the start of a valid monitoring interval.
    let schedule = DeviceActivitySchedule(
      intervalStart: calendar.dateComponents(components, from: end),
      intervalEnd: calendar.dateComponents(components, from: end.addingTimeInterval(16 * 60)),
      repeats: false
    )
    try DeviceActivityCenter().startMonitoring(Self.activity, during: schedule)
    defaults.set(end.timeIntervalSince1970, forKey: "until")
    apply()
  }

  func endBreak() {
    defaults.removeObject(forKey: "until")
    DeviceActivityCenter().stopMonitoring([Self.activity])
    apply()
  }

  func apply() {
    guard enabled, AuthorizationCenter.shared.authorizationStatus == .approved,
          until <= Date().timeIntervalSince1970 else {
      store.clearAllSettings()
      return
    }

    let selection = self.selection
    store.shield.applications = selection.applicationTokens.isEmpty ? nil : selection.applicationTokens
    store.shield.applicationCategories = selection.categoryTokens.isEmpty ? nil : .specific(selection.categoryTokens)
    store.shield.webDomains = selection.webDomainTokens.isEmpty ? nil : selection.webDomainTokens
    store.shield.webDomainCategories = selection.categoryTokens.isEmpty ? nil : .specific(selection.categoryTokens)
  }
}

enum ScreenTimeError: LocalizedError {
  case appGroup, authorization, selection, pause, options, picker

  var errorDescription: String? {
    switch self {
    case .appGroup: return "The Mindful Pause App Group is missing from this build’s provisioning profile."
    case .authorization: return "Authorize Screen Time to use app shielding."
    case .selection: return "Choose items and turn on shields first."
    case .pause: return "Complete the breathing pause before continuing."
    case .options: return "Choose a duration of 5, 10, or 15."
    case .picker: return "The app picker couldn’t open."
    }
  }
}
