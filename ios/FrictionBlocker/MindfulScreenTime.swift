import FamilyControls
import SwiftUI
import UIKit

@objc(MindfulScreenTime)
@MainActor
final class MindfulScreenTime: NSObject {
  private static let appearanceKey = "mindfulAppearance"
  private var pauseDeadline: TimeInterval?

  @objc func getAppearance() -> String {
    UserDefaults.standard.string(forKey: Self.appearanceKey) ?? "system"
  }

  @objc func setAppearance(_ mode: String) {
    guard ["system", "light", "dark"].contains(mode) else { return }
    UserDefaults.standard.set(mode, forKey: Self.appearanceKey)
  }

  @objc func perform(
    _ operation: String,
    options: [NSNumber],
    completion: @escaping (Any?, NSError?) -> Void
  ) {
    Task {
      do {
        completion(try await run(operation, options: options), nil)
      } catch {
        completion(nil, error as NSError)
      }
    }
  }

  private func run(_ operation: String, options: [NSNumber]) async throws -> Any? {
    let authorized = AuthorizationCenter.shared.authorizationStatus == .approved
    if operation == "authorize" {
      _ = try ScreenTimeState()
      try await AuthorizationCenter.shared.requestAuthorization(for: .individual)
      return nil
    }

    let state = try ScreenTimeState()
    if operation == "getState" {
      if authorized { state.apply() }
      return [
        "authorized": authorized,
        "enabled": authorized && state.enabled,
        "count": authorized ? state.count : 0,
        "pauseSeconds": state.pauseSeconds,
        "snoozeMinutes": state.snoozeMinutes,
        "until": state.until * 1000,
      ] as [String: Any]
    }
    guard authorized else { throw ScreenTimeError.authorization }

    switch operation {
    case "pickApps":
      if let selection = try await pick(state.selection) {
        try state.select(selection)
        pauseDeadline = nil
      }
    case "setEnabled":
      let enabled = options[0].boolValue
      guard !enabled || state.count > 0 else { throw ScreenTimeError.selection }
      state.setEnabled(enabled)
      pauseDeadline = nil
    case "configure":
      let durations = options.map(\.intValue)
      guard durations.allSatisfy({ [5, 10, 15].contains($0) }) else {
        throw ScreenTimeError.options
      }
      state.configure(pause: durations[0], snooze: durations[1])
    case "beginPause":
      guard state.enabled, state.count > 0,
            state.until <= Date().timeIntervalSince1970 else { throw ScreenTimeError.selection }
      pauseDeadline = ProcessInfo.processInfo.systemUptime + Double(state.pauseSeconds)
      return state.pauseSeconds
    case "allowBreak":
      guard state.enabled, state.count > 0 else { throw ScreenTimeError.selection }
      guard let pauseDeadline, ProcessInfo.processInfo.systemUptime >= pauseDeadline else {
        throw ScreenTimeError.pause
      }
      try state.allowBreak()
      self.pauseDeadline = nil
    case "endBreak":
      state.endBreak()
      pauseDeadline = nil
    default:
      throw ScreenTimeError.options
    }
    return nil
  }

  private func pick(_ selection: FamilyActivitySelection) async throws -> FamilyActivitySelection? {
    let scenes = UIApplication.shared.connectedScenes.compactMap { $0 as? UIWindowScene }
    guard var presenter = scenes.first(where: { $0.activationState == .foregroundActive })?
      .windows.first(where: \.isKeyWindow)?.rootViewController else {
      throw ScreenTimeError.picker
    }
    while let top = presenter.presentedViewController { presenter = top }
    guard !presenter.isBeingDismissed else { throw ScreenTimeError.picker }

    return await withCheckedContinuation { continuation in
      let picker = MindfulActivityPicker(selection: selection) { result in
        presenter.dismiss(animated: true) { continuation.resume(returning: result) }
      }
      let controller = UIHostingController(rootView: picker)
      switch UserDefaults.standard.string(forKey: Self.appearanceKey) {
      case "dark": controller.overrideUserInterfaceStyle = .dark
      case "light": controller.overrideUserInterfaceStyle = .light
      default: controller.overrideUserInterfaceStyle = .unspecified
      }
      controller.isModalInPresentation = true
      presenter.present(controller, animated: true)
    }
  }
}

private struct MindfulActivityPicker: View {
  @State var selection: FamilyActivitySelection
  let finish: (FamilyActivitySelection?) -> Void

  var body: some View {
    NavigationStack {
      FamilyActivityPicker(selection: $selection)
        .navigationTitle("Choose what to shield")
        .navigationBarTitleDisplayMode(.inline)
        .toolbar {
          ToolbarItem(placement: .cancellationAction) {
            Button("Cancel") { finish(nil) }
          }
          ToolbarItem(placement: .confirmationAction) {
            Button("Done") { finish(selection) }
          }
        }
    }
  }
}
