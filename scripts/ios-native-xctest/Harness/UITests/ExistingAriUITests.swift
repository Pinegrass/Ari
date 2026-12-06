import XCTest

// English, normal-UI, isolated-fictional-fixture acceptance only.
// No app arguments, launchEnvironment, auth URLs, token or storage injection.
@MainActor
final class ExistingAriUITests: XCTestCase {
    private let ari = XCUIApplication(bundleIdentifier: "com.pinegrass.ari")
    private var proof: [String: Any] = ["schema": 1, "cases": [String: String]()]
    private var captures = [String]()
    private var email = ""
    private var password = ""

    private enum Failure: Error { case step(String) }

    override func setUpWithError() throws {
        continueAfterFailure = false
        let env = ProcessInfo.processInfo.environment
        guard env["ARI_CANDIDATE_READY"] == "true",
              let email = env["ARI_QA_EMAIL"], !email.isEmpty,
              let password = env["ARI_QA_PASSWORD"], password.count >= 24,
              let source = env["ARI_PINNED_SOURCE"], source.count == 40 else {
            throw Failure.step("runner_configuration_missing")
        }
        guard email.range(of: #"^ari-ios-[0-9a-f]{32}@qa\.pinegrass\.in$"#, options: .regularExpression) != nil else {
            throw Failure.step("fictional_fixture_namespace_mismatch")
        }
        self.email = email
        self.password = password
        proof["sourceCommit"] = source
        proof["financialSaveOrConsentPreferenceActions"] = false
        proof["freshGoogleAppleOAuth"] = "NOT_EXERCISED"
        proof["nativeLowConfidence"] = "NOT_EXERCISED"
    }

    private func elements(_ label: String) -> XCUIElementQuery {
        ari.descendants(matching: .any).matching(NSPredicate(format: "label == %@", label))
    }

    private func exists(_ label: String) -> Bool { elements(label).firstMatch.exists }

    private func wait(_ label: String, seconds: TimeInterval = 30) throws {
        guard elements(label).firstMatch.waitForExistence(timeout: seconds) else {
            // No hierarchy, element value, email, password or input in messages.
            throw Failure.step("expected_screen_missing")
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
        throw Failure.step("expected_action_not_hittable")
    }

    private func waitEnabledAIAction(_ label: String) throws {
        let deadline = Date().addingTimeInterval(20)
        while Date() < deadline {
            if ari.buttons.matching(NSPredicate(format: "label == %@", label))
                .allElementsBoundByIndex.contains(where: { $0.exists && $0.isEnabled && $0.isHittable }) { return }
            Thread.sleep(forTimeInterval: 0.2)
        }
        throw Failure.step("AI_action_did_not_become_usable")
    }

    private func assertHome() throws {
        try wait("Home", seconds: 45)
        try wait("More")
        guard !exists("Continue with Ari"), !exists("Something went wrong"),
              ari.secureTextFields.count == 0 else { throw Failure.step("home_not_authenticated") }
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
            throw Failure.step("capture_privacy_guard")
        }
        // Only successful explicitly guarded core screens. No failure capture.
        try FileManager.default.createDirectory(at: output, withIntermediateDirectories: true)
        try ari.screenshot().pngRepresentation.write(to: output.appendingPathComponent(name), options: .atomic)
        captures.append(name)
        try writeProof()
    }

    private func loginNormally() throws {
        // A fresh install first shows the ordinary local onboarding demo.
        // Wait for its real UI rather than racing asynchronous startup.
        let deadline = Date().addingTimeInterval(45)
        var skippedDemo = false
        var openedExistingAccount = false
        while Date() < deadline && !exists("Continue with Ari") {
            guard !exists("More") else { throw Failure.step("unexpected_preexisting_session") }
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
        try tap("Existing email account? Sign in")
        let address = ari.textFields.matching(NSPredicate(format: "placeholderValue == %@", "you@example.com")).firstMatch
        let secret = ari.secureTextFields.firstMatch
        guard address.waitForExistence(timeout: 15), secret.waitForExistence(timeout: 15),
              ari.secureTextFields.count == 1 else { throw Failure.step("credential_fields_missing") }
        address.tap()
        address.typeText(email)
        secret.tap()
        secret.typeText(password)
        try tap("Sign In", swipes: 3)
        try assertHome()
    }

    private func inspectReports() throws {
        try tap("Weekly →", swipes: 5)
        try wait("Money reports")
        try wait("Recorded net cash flow")
        try capturePassedCore("02-weekly.png", marker: "Recorded net cash flow")
        try tap("Monthly")
        try wait("Recorded net cash flow")
        // Parent reviews selected-period marker in the captured image too.
        try capturePassedCore("03-monthly.png", marker: "Recorded net cash flow")
        try tap("Go back")
        try assertHome()
        casePassed("weeklyMonthlyReadonlyScreens")
    }

    private func inspectAIEntryWithoutSaving() throws {
        try tap("Add entry")
        for key in ["4", ".", "2", "5"] { try tap(key) } // Unsaved fictional draft only.
        try tap("Add a note")
        let description = ari.textFields.matching(NSPredicate(format: "placeholderValue == %@", "e.g. groceries, auto, electricity")).firstMatch
        guard description.waitForExistence(timeout: 15) else { throw Failure.step("entry_editor_missing") }
        description.tap()
        description.typeText("Coffee")
        try tap("Suggest with AI", swipes: 3)
        try wait("Share with AI?")
        guard ari.alerts.count == 0 else { throw Failure.step("unexpected_native_AI_alert") }
        // First verify the genuine per-request disclosure and decline without sending.
        try tap("Cancel", swipes: 3)
        try waitEnabledAIAction("Suggest with AI")
        guard !exists("Share with AI?") else { throw Failure.step("permission_did_not_close") }
        casePassed("nativeAIEntryPermissionDecline")

        if ProcessInfo.processInfo.environment["ARI_ALLOW_PROVIDER_PROBE"] == "true" {
            // One explicit approved request, never retried by this harness.
            try tap("Suggest with AI", swipes: 3)
            try wait("Share with AI?")
            guard ari.alerts.count == 0 else { throw Failure.step("unexpected_native_AI_alert") }
            proof["providerAllowAtUtc"] = ISO8601DateFormatter().string(from: Date())
            try tap("Allow this request", swipes: 3)
            let low = elements("Confirm this category?").firstMatch
            let ready = elements("AI suggested these details. Check them before saving.").firstMatch
            let failure = elements("Could not suggest an entry. You can enter it manually.").firstMatch
            let deadline = Date().addingTimeInterval(50)
            while Date() < deadline && !low.exists && !ready.exists && !failure.exists {
                Thread.sleep(forTimeInterval: 0.25)
            }
            if low.exists {
                try tap("Edit", swipes: 3)
                guard !low.exists else { throw Failure.step("low_confidence_edit_exit_failed") }
                proof["nativeLowConfidence"] = "PASS_REAL_RESPONSE_SHOWN_AND_EDIT_EXITED_CONFIRM_NOT_EXERCISED"
            } else if ready.exists {
                proof["nativeLowConfidence"] = "NOT_EXERCISED_REAL_RESPONSE_WAS_NOT_LOW_CONFIDENCE"
                casePassed("nativeAIEntryHighConfidenceFeedback")
            } else if failure.exists {
                proof["nativeLowConfidence"] = "NOT_EXERCISED_REQUEST_FAILED_OR_TIMED_OUT"
                casePassed("nativeAIEntryFailureManualExit")
            } else { throw Failure.step("AI_entry_did_not_return_control") }
            proof["providerAllowActions"] = 1
            proof["providerHttpRequestCount"] = "NOT_INSTRUMENTED"
        } else {
            proof["providerAllowActions"] = 0
            proof["providerHttpRequestCount"] = "NOT_INSTRUMENTED"
        }
        try tap("Done", swipes: 3)
        guard ari.staticTexts.matching(NSPredicate(format: "label CONTAINS %@", "4.25")).firstMatch.exists else {
            throw Failure.step("manual_draft_amount_not_preserved")
        }
        casePassed("manualAmount425PreservedWithoutSave")
        try tap("Cancel") // Leave Add entry; never press Save entry.
        try assertHome()
        casePassed("nativeAIEntryManualExitNoSave")
    }

    func testExistingAppNormalUI() throws {
        // No matching Ari build exists in this harness or its target dependencies.
        ari.launch()
        guard !exists("More") else { throw Failure.step("unexpected_preexisting_session") }
        try loginNormally()
        casePassed("normalFixtureEmailLogin")
        try capturePassedCore("01-home.png", marker: "More")
        try inspectReports()
        try inspectAIEntryWithoutSaving()
        ari.terminate()
        ari.launch()
        try assertHome()
        casePassed("coldRetainedSession")
        try tap("More")
        try tap("Sign Out", swipes: 12)
        try wait("Continue with Ari")
        ari.terminate()
        ari.launch()
        try wait("Continue with Ari")
        casePassed("normalLogoutAndColdSignedOut")
        try loginNormally()
        casePassed("sameFixtureRelogin")
        proof["status"] = "PASS_NORMAL_UI_BOUNDED_CORE"
        try writeProof()
    }
}
