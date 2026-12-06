import Foundation
import XCTest

private final class SafeXCTestDiagnosticStore: @unchecked Sendable {
    private let lock = NSLock()
    private var stage = "setup"
    private var wroteAny = false
    private var wroteSpecific = false

    func updateStage(_ fixedStage: String) {
        lock.lock()
        defer { lock.unlock() }
        stage = fixedStage
    }

    func writeSpecific(stage fixedStage: String, step fixedStep: String) {
        lock.lock()
        defer { lock.unlock() }
        guard !wroteSpecific else { return }
        if writeLocked(stage: fixedStage, step: fixedStep) {
            wroteAny = true
            wroteSpecific = true
        }
    }

    func writeNativeIssueIfNeeded() {
        lock.lock()
        defer { lock.unlock() }
        guard !wroteAny else { return }
        if writeLocked(stage: stage, step: "native_xctest_issue") {
            wroteAny = true
        }
    }

    // All callers hold the lock. Inputs come only from reviewed fixed enums/literal.
    private func writeLocked(stage: String, step: String) -> Bool {
        let safe: [String: Any] = ["schema": 1, "stage": stage, "step": step]
        let directory = FileManager.default.urls(for: .documentDirectory, in: .userDomainMask)[0]
            .appendingPathComponent("AriSafeDiagnostic", isDirectory: true)
        do {
            try FileManager.default.createDirectory(at: directory, withIntermediateDirectories: true)
            let data = try JSONSerialization.data(withJSONObject: safe, options: [.sortedKeys])
            try data.write(to: directory.appendingPathComponent("failure.json"), options: .atomic)
            return true
        } catch {
            // No error values, UI, issue properties, paths or attachments exported.
            return false
        }
    }
}


// English, normal-UI, isolated-fictional-fixture acceptance only.
// No app arguments, launchEnvironment, auth URLs, token or storage injection.
@MainActor
final class ExistingAriUITests: XCTestCase {
    private let ari = XCUIApplication(bundleIdentifier: "com.pinegrass.ari")
    private var proof: [String: Any] = ["schema": 1, "cases": [String: String]()]
    private var captures = [String]()
    private var email = ""
    private var password = ""

    private enum SafeStage: String { case setup, launch, initial_login, home_capture, reports, ai_entry, cold_retained, logout, cold_signed_out, relogin, final_proof, initial_onboarding, initial_provider_screen, initial_email_fields, initial_submit, initial_home_wait, relogin_onboarding, relogin_provider_screen, relogin_email_fields, relogin_submit, relogin_home_wait, reports_weekly, reports_monthly, reports_return, ai_editor, ai_decline, ai_allow, ai_response, ai_manual_exit, initial_email_query, initial_password_query, initial_email_wait, initial_password_wait, initial_password_count, initial_email_readiness, initial_email_tap, initial_email_type, initial_password_readiness, initial_password_tap, initial_password_type, relogin_email_query, relogin_password_query, relogin_email_wait, relogin_password_wait, relogin_password_count, relogin_email_readiness, relogin_email_tap, relogin_email_type, relogin_password_readiness, relogin_password_tap, relogin_password_type }
    private enum SafeStep: String { case AI_action_did_not_become_usable, AI_entry_did_not_return_control, capture_privacy_guard, credential_fields_missing, entry_editor_missing, expected_action_not_hittable, expected_screen_missing, fictional_fixture_namespace_mismatch, home_not_authenticated, low_confidence_edit_exit_failed, manual_draft_amount_not_preserved, permission_did_not_close, runner_configuration_missing, unexpected_native_AI_alert, unexpected_preexisting_session, non_step_error, native_xctest_issue, app_not_stopped_before_activation, app_did_not_reach_foreground_after_activation, auth_scroll_view_not_unique, auth_scroll_view_not_hittable, auth_field_not_hittable }
    private enum Failure: Error { case step(SafeStep) }
    private nonisolated let safeDiagnostics = SafeXCTestDiagnosticStore()
    private var diagnosticStage: SafeStage = .setup {
        didSet { safeDiagnostics.updateStage(diagnosticStage.rawValue) }
    }

    nonisolated override func record(_ issue: XCTIssue) {
        safeDiagnostics.writeNativeIssueIfNeeded()
        super.record(issue)
    }

    private func writeSafeFailure(_ error: Error) {
        let step: SafeStep
        if let known = error as? Failure {
            switch known { case .step(let value): step = value }
        } else { step = .non_step_error }
        safeDiagnostics.writeSpecific(stage: diagnosticStage.rawValue, step: step.rawValue)
    }

    override func setUpWithError() throws {
        do {
            continueAfterFailure = false
            let env = ProcessInfo.processInfo.environment
            guard env["ARI_CANDIDATE_READY"] == "true",
                  let email = env["ARI_QA_EMAIL"], !email.isEmpty,
                  let password = env["ARI_QA_PASSWORD"], password.count >= 24,
                  let source = env["ARI_PINNED_SOURCE"], source.count == 40 else {
                throw Failure.step(.runner_configuration_missing)
            }
            guard email.range(of: #"^ari-ios-[0-9a-f]{32}@qa\.pinegrass\.in$"#, options: .regularExpression) != nil else {
                throw Failure.step(.fictional_fixture_namespace_mismatch)
            }
            self.email = email
            self.password = password
            proof["sourceCommit"] = source
            proof["financialSaveOrConsentPreferenceActions"] = false
            proof["startupMethod"] = "ACTIVATE_AFTER_VERIFIED_NOT_RUNNING"
            proof["freshGoogleAppleOAuth"] = "NOT_EXERCISED"
            proof["nativeLowConfidence"] = "NOT_EXERCISED"
            proof["positiveAIUiObserved"] = false
        } catch {
            writeSafeFailure(error)
            throw error
        }
    }

    private func elements(_ label: String) -> XCUIElementQuery {
        ari.descendants(matching: .any).matching(NSPredicate(format: "label == %@", label))
    }

    private func exists(_ label: String) -> Bool { elements(label).firstMatch.exists }

    private func wait(_ label: String, seconds: TimeInterval = 30) throws {
        guard elements(label).firstMatch.waitForExistence(timeout: seconds) else {
            // No hierarchy, element value, email, password or input in messages.
            throw Failure.step(.expected_screen_missing)
        }
    }

    private func tap(_ label: String, swipes: Int = 0) throws {
        for attempt in 0...swipes {
            for element in elements(label).allElementsBoundByIndex where element.exists && element.isHittable {
                element.tap()
                return
            }
            if attempt < swipes { ari.swipeUp() }
        }
        throw Failure.step(.expected_action_not_hittable)
    }

    private func waitEnabledAIAction(_ label: String) throws {
        let deadline = Date().addingTimeInterval(20)
        while Date() < deadline {
            if ari.buttons.matching(NSPredicate(format: "label == %@", label))
                .allElementsBoundByIndex.contains(where: { $0.exists && $0.isEnabled && $0.isHittable }) { return }
            Thread.sleep(forTimeInterval: 0.2)
        }
        throw Failure.step(.AI_action_did_not_become_usable)
    }

    private func assertHome() throws {
        try wait("Home", seconds: 45)
        try wait("More")
        guard !exists("Continue with Ari"), !exists("Something went wrong"),
              ari.secureTextFields.count == 0 else { throw Failure.step(.home_not_authenticated) }
    }

    private func casePassed(_ key: String) {
        var cases = proof["cases"] as? [String: String] ?? [:]
        cases[key] = "PASS"
        proof["cases"] = cases
    }

    private var output: URL {
        FileManager.default.urls(for: .documentDirectory, in: .userDomainMask)[0]
            .appendingPathComponent("AriPassedCaptures", isDirectory: true)
    }

    private func writeProof() throws {
        try FileManager.default.createDirectory(at: output, withIntermediateDirectories: true)
        proof["captures"] = captures
        let data = try JSONSerialization.data(withJSONObject: proof, options: [.prettyPrinted, .sortedKeys])
        try data.write(to: output.appendingPathComponent("proof.json"), options: .atomic)
    }

    private func capturePassedCore(_ name: String, marker: String) throws {
        try wait(marker)
        guard ari.secureTextFields.count == 0,
              !ari.textFields.matching(NSPredicate(format: "placeholderValue == %@", "you@example.com")).firstMatch.exists,
              !ari.staticTexts[email].exists,
              !exists("Continue with Ari"), !exists("Something went wrong") else {
            throw Failure.step(.capture_privacy_guard)
        }
        // Only successful explicitly guarded core screens. No failure capture.
        try FileManager.default.createDirectory(at: output, withIntermediateDirectories: true)
        try ari.screenshot().pngRepresentation.write(to: output.appendingPathComponent(name), options: .atomic)
        captures.append(name)
        try writeProof()
    }

    private func makeAuthFieldHittable(_ field: XCUIElement) throws {
        // Only called for the existing email/password form after its field gates.
        // No coordinate taps, focus injection or typing retries.
        for attempt in 0...3 {
            guard field.exists else { throw Failure.step(.credential_fields_missing) }
            let scrolls = ari.scrollViews
            guard scrolls.count == 1 else { throw Failure.step(.auth_scroll_view_not_unique) }
            if field.isHittable { return }
            guard attempt < 3 else { break }
            let scroll = scrolls.element(boundBy: 0)
            guard scroll.exists && scroll.isHittable else {
                throw Failure.step(.auth_scroll_view_not_hittable)
            }
            scroll.swipeUp()
        }
        throw Failure.step(.auth_field_not_hittable)
    }

    private func activateStoppedApp() throws {
        guard ari.wait(for: .notRunning, timeout: 10) else {
            throw Failure.step(.app_not_stopped_before_activation)
        }
        ari.activate()
        guard ari.wait(for: .runningForeground, timeout: 30) else {
            throw Failure.step(.app_did_not_reach_foreground_after_activation)
        }
    }

    private func loginNormally() throws {
        // A fresh install first shows the ordinary local onboarding demo.
        // Wait for its real UI rather than racing asynchronous startup.
        let isRelogin = diagnosticStage == .relogin
        diagnosticStage = isRelogin ? .relogin_onboarding : .initial_onboarding
        let deadline = Date().addingTimeInterval(45)
        var skippedDemo = false
        var openedExistingAccount = false
        while Date() < deadline && !exists("Continue with Ari") {
            guard !exists("More") else { throw Failure.step(.unexpected_preexisting_session) }
            if !skippedDemo && exists("Skip") {
                try tap("Skip")
                skippedDemo = true
            } else if !openedExistingAccount && exists("I already have an account") {
                try tap("I already have an account")
                openedExistingAccount = true
            } else {
                Thread.sleep(forTimeInterval: 0.25)
            }
        }
        try wait("Continue with Ari")
        diagnosticStage = isRelogin ? .relogin_provider_screen : .initial_provider_screen
        try tap("Existing email account? Sign in")
        diagnosticStage = isRelogin ? .relogin_email_fields : .initial_email_fields
        diagnosticStage = isRelogin ? .relogin_email_query : .initial_email_query
        let address = ari.textFields.matching(NSPredicate(format: "placeholderValue == %@", "you@example.com")).firstMatch
        diagnosticStage = isRelogin ? .relogin_password_query : .initial_password_query
        let secret = ari.secureTextFields.firstMatch
        diagnosticStage = isRelogin ? .relogin_email_wait : .initial_email_wait
        guard address.waitForExistence(timeout: 15) else { throw Failure.step(.credential_fields_missing) }
        diagnosticStage = isRelogin ? .relogin_password_wait : .initial_password_wait
        guard secret.waitForExistence(timeout: 15) else { throw Failure.step(.credential_fields_missing) }
        diagnosticStage = isRelogin ? .relogin_password_count : .initial_password_count
        guard ari.secureTextFields.count == 1 else { throw Failure.step(.credential_fields_missing) }
        diagnosticStage = isRelogin ? .relogin_email_readiness : .initial_email_readiness
        try makeAuthFieldHittable(address)
        diagnosticStage = isRelogin ? .relogin_email_tap : .initial_email_tap
        address.tap()
        diagnosticStage = isRelogin ? .relogin_email_type : .initial_email_type
        address.typeText(email)
        diagnosticStage = isRelogin ? .relogin_password_readiness : .initial_password_readiness
        try makeAuthFieldHittable(secret)
        diagnosticStage = isRelogin ? .relogin_password_tap : .initial_password_tap
        secret.tap()
        diagnosticStage = isRelogin ? .relogin_password_type : .initial_password_type
        secret.typeText(password)
        diagnosticStage = isRelogin ? .relogin_submit : .initial_submit
        try tap("Sign In", swipes: 3)
        diagnosticStage = isRelogin ? .relogin_home_wait : .initial_home_wait
        try assertHome()
    }

    private func inspectReports() throws {
        diagnosticStage = .reports_weekly
        try tap("Weekly →", swipes: 5)
        try wait("Money reports")
        try wait("Recorded net cash flow")
        try capturePassedCore("02-weekly.png", marker: "Recorded net cash flow")
        diagnosticStage = .reports_monthly
        try tap("Monthly")
        try wait("Recorded net cash flow")
        // Parent reviews selected-period marker in the captured image too.
        try capturePassedCore("03-monthly.png", marker: "Recorded net cash flow")
        diagnosticStage = .reports_return
        try tap("Go back")
        try assertHome()
        casePassed("weeklyMonthlyReadonlyScreens")
    }

    private func inspectAIEntryWithoutSaving() throws {
        diagnosticStage = .ai_editor
        try tap("Add entry")
        for key in ["4", ".", "2", "5"] { try tap(key) } // Unsaved fictional draft only.
        try tap("Add a note")
        let description = ari.textFields.matching(NSPredicate(format: "placeholderValue == %@", "e.g. groceries, auto, electricity")).firstMatch
        guard description.waitForExistence(timeout: 15) else { throw Failure.step(.entry_editor_missing) }
        description.tap()
        description.typeText("Coffee")
        diagnosticStage = .ai_decline
        try tap("Suggest with AI", swipes: 3)
        try wait("Share with AI?")
        guard ari.alerts.count == 0 else { throw Failure.step(.unexpected_native_AI_alert) }
        // First verify the genuine per-request disclosure and decline without sending.
        try tap("Cancel", swipes: 3)
        try waitEnabledAIAction("Suggest with AI")
        guard !exists("Share with AI?") else { throw Failure.step(.permission_did_not_close) }
        casePassed("nativeAIEntryPermissionDecline")

        if ProcessInfo.processInfo.environment["ARI_ALLOW_PROVIDER_PROBE"] == "true" {
            // One explicit approved request, never retried by this harness.
            diagnosticStage = .ai_allow
            try tap("Suggest with AI", swipes: 3)
            try wait("Share with AI?")
            guard ari.alerts.count == 0 else { throw Failure.step(.unexpected_native_AI_alert) }
            proof["providerAllowAtUtc"] = ISO8601DateFormatter().string(from: Date())
            try tap("Allow this request", swipes: 3)
            diagnosticStage = .ai_response
            let low = elements("Confirm this category?").firstMatch
            let ready = elements("AI suggested these details. Check them before saving.").firstMatch
            let failure = elements("Could not suggest an entry. You can enter it manually.").firstMatch
            let deadline = Date().addingTimeInterval(50)
            while Date() < deadline && !low.exists && !ready.exists && !failure.exists {
                Thread.sleep(forTimeInterval: 0.25)
            }
            if low.exists {
                proof["positiveAIUiObserved"] = true
                diagnosticStage = .ai_manual_exit
                try tap("Edit", swipes: 3)
                guard !low.exists else { throw Failure.step(.low_confidence_edit_exit_failed) }
                proof["nativeLowConfidence"] = "PASS_REAL_RESPONSE_SHOWN_AND_EDIT_EXITED_CONFIRM_NOT_EXERCISED"
            } else if ready.exists {
                proof["positiveAIUiObserved"] = true
                proof["nativeLowConfidence"] = "NOT_EXERCISED_REAL_RESPONSE_WAS_NOT_LOW_CONFIDENCE"
                casePassed("nativeAIEntryHighConfidenceFeedback")
            } else if failure.exists {
                proof["nativeLowConfidence"] = "NOT_EXERCISED_REQUEST_FAILED_OR_TIMED_OUT"
                casePassed("nativeAIEntryFailureManualExit")
            } else { throw Failure.step(.AI_entry_did_not_return_control) }
            proof["providerAllowActions"] = 1
            proof["providerHttpRequestCount"] = "NOT_INSTRUMENTED"
        } else {
            proof["providerAllowActions"] = 0
            proof["providerHttpRequestCount"] = "NOT_INSTRUMENTED"
        }
        diagnosticStage = .ai_manual_exit
        try tap("Done", swipes: 3)
        guard ari.staticTexts.matching(NSPredicate(format: "label CONTAINS %@", "4.25")).firstMatch.exists else {
            throw Failure.step(.manual_draft_amount_not_preserved)
        }
        casePassed("manualAmount425PreservedWithoutSave")
        try tap("Cancel") // Leave Add entry; never press Save entry.
        try assertHome()
        casePassed("nativeAIEntryManualExitNoSave")
    }

    func testExistingAppNormalUI() throws {
        do {
            // No matching Ari build exists in this harness or its target dependencies.
            diagnosticStage = .launch
            try activateStoppedApp()
            guard !exists("More") else { throw Failure.step(.unexpected_preexisting_session) }
            diagnosticStage = .initial_login
            try loginNormally()
            casePassed("normalFixtureEmailLogin")
            diagnosticStage = .home_capture
            try capturePassedCore("01-home.png", marker: "More")
            diagnosticStage = .reports
            try inspectReports()
            diagnosticStage = .ai_entry
            try inspectAIEntryWithoutSaving()
            diagnosticStage = .cold_retained
            ari.terminate()
            try activateStoppedApp()
            try assertHome()
            casePassed("coldRetainedSession")
            diagnosticStage = .logout
            try tap("More")
            try tap("Sign Out", swipes: 12)
            try wait("Continue with Ari")
            diagnosticStage = .cold_signed_out
            ari.terminate()
            try activateStoppedApp()
            try wait("Continue with Ari")
            casePassed("normalLogoutAndColdSignedOut")
            diagnosticStage = .relogin
            try loginNormally()
            casePassed("sameFixtureRelogin")
            diagnosticStage = .final_proof
            proof["status"] = "PASS_NORMAL_UI_BOUNDED_CORE"
            try writeProof()
        } catch {
            writeSafeFailure(error)
            throw error
        }
    }
}
