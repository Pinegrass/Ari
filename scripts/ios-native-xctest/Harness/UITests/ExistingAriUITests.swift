import XCTest
import Foundation

// No global actor and no XCUI calls: record(_:) may be invoked outside MainActor.
// The lock protects the one-attempt sink; failed diagnostics never create XCTest issues.
private final class NativeIssueSink: @unchecked Sendable {
    private let lock = NSLock()
    private var didAttempt = false

    func recordFirstFailure(_ issue: XCTIssue) {
        // Xcode26 introduced isFailure; actual pinned simulator is26.5, target remains17.
        if #available(iOS 26.0, *) { guard issue.isFailure else { return } }
        guard lock.try() else { return }
        defer { lock.unlock() }
        guard !didAttempt else { return }
        didAttempt = true // Reserve before Foundation/serialization; no recursive diagnostic loop.
        let kind: String
        switch issue.type {
        case .system: kind = "SYSTEM"
        case .assertionFailure: kind = "ASSERTION"
        case .thrownError: kind = "THROWN_ERROR"
        case .uncaughtException: kind = "UNCAUGHT_EXCEPTION"
        case .performanceRegression: kind = "PERFORMANCE"
        case .unmatchedExpectedFailure: kind = "UNMATCHED_EXPECTED"
        @unknown default: kind = "OTHER"
        }
        var domain = "NONE"
        var codePresent = false
        var posixCode = 0
        let hasError = issue.associatedError != nil
        if let associated = issue.associatedError {
            let error = associated as NSError
            switch error.domain {
            case NSPOSIXErrorDomain:
                domain = "POSIX"
                if (0...255).contains(error.code) { codePresent = true; posixCode = error.code }
            case XCTestErrorDomain: domain = "XCTEST_EXPECTATION" // Public expectation-wait domain only, not launch diagnosis.
            case NSCocoaErrorDomain: domain = "COCOA"
            case NSMachErrorDomain: domain = "MACH"
            case NSOSStatusErrorDomain: domain = "OSSTATUS"
            case NSURLErrorDomain: domain = "URL"
            default: domain = "OTHER"
            }
        }
        let safe: [String:Any] = ["schema":1,"issueType":kind,"isFailure":true,
            "hasAssociatedError":hasError,"errorDomain":domain,"codePresent":codePresent,"posixCode":posixCode]
        do {
            let directory = FileManager.default.urls(for:.documentDirectory,in:.userDomainMask)[0]
                .appendingPathComponent("AriSafeDiagnostic",isDirectory:true)
            try FileManager.default.createDirectory(at:directory,withIntermediateDirectories:true,attributes:[.posixPermissions:0o700])
            try JSONSerialization.data(withJSONObject:safe,options:[.sortedKeys])
                .write(to:directory.appendingPathComponent("xct-issue-diagnostic.json"),options:.atomic)
        } catch { /* Never assert, call record, log or serialize the failure itself. */ }
    }
}

// English, normal-UI, isolated-fictional-fixture acceptance only.
// No app arguments, launchEnvironment, auth URLs, token or storage injection.
@MainActor
final class ExistingAriUITests: XCTestCase {
    private nonisolated let nativeIssueSink = NativeIssueSink()
    nonisolated override func record(_ issue: XCTIssue) {
        nativeIssueSink.recordFirstFailure(issue)
        super.record(issue) // ALWAYS preserve XCTest's original failure/halting behavior.
    }
    private var launchReturned = false
    private let ari = XCUIApplication(bundleIdentifier: "com.pinegrass.ari")
    private var proof: [String: Any] = ["schema": 1, "cases": [String: String]()]
    private var captures = [String]()
    private var email = ""
    private var password = ""
    private var reportAnchor = ""
    private var providerAllows = 0
    private let quickPathMessage = "Speed up your typing by sliding your finger across the letters to compose a word."
    private var quickPathContinueActions = 0
    private var fictionalDescriptionDeadline: Date?
    private let springboard = XCUIApplication(bundleIdentifier:"com.apple.springboard")
    private var passwordDeclinedLogins = Set<Int>()
    private var currentLoginGeneration = 0
    private var unexpectedSystemInterruption = false
    private var credentialProgress: [String:Any] = ["schema":1,"phase":0,"emailExpectedLength":0,"emailActualLength":0,"emailPrefixLength":0,"passwordExpectedLength":0,"passwordActualLength":0,"passwordPrefixLength":0,"emailPrefixMatches":false,"emailExactMatches":false,"retryUsed":false,"passwordStarted":false]

    private enum SafeStage: String { case setup, launch, initial_login, home_capture, reports, ai_entry, cold_retained, logout, cold_signed_out, relogin, final_proof, initial_onboarding, initial_provider_screen, initial_email_fields, initial_submit, initial_home_wait, relogin_onboarding, relogin_provider_screen, relogin_email_fields, relogin_submit, relogin_home_wait, reports_weekly, reports_monthly, reports_return, ai_editor, ai_decline, ai_allow, ai_response, ai_manual_exit }
    private enum SafeStep: String { case signed_out_root_not_settled, quickpath_context_rejected, quickpath_tutorial_limit, quickpath_tutorial_still_present, unknown_system_prompt, password_prompt_still_present, password_decline_limit, keyboard_not_ready, AI_action_did_not_become_usable, AI_entry_did_not_return_control, capture_privacy_guard, credential_fields_missing, entry_editor_missing, expected_action_not_hittable, expected_screen_missing, fictional_fixture_namespace_mismatch, home_not_authenticated, low_confidence_edit_exit_failed, manual_draft_amount_not_preserved, permission_did_not_close, runner_configuration_missing, unexpected_native_AI_alert, unexpected_preexisting_session, credential_field_not_hittable, credential_fields_not_empty, email_value_mismatch, password_mask_mismatch, login_scroll_container_missing, report_anchor_changed, report_period_not_settled, logout_confirmation_missing, AI_description_mismatch, AI_category_type_missing, non_step_error }
    private enum Failure: Error { case step(SafeStep) }
    private var reportDiagnostic: [String:Any] = [:]
    private enum AIEditorStep: String { case NOT_STARTED, OPEN_ADD_ENTRY, WAIT_EDITOR, KEY_4, KEY_DECIMAL, KEY_2, KEY_5, ADD_NOTE, DESCRIPTION }
    private var aiEditorStep: AIEditorStep = .NOT_STARTED
    private var aiEditorFlags: [String:Bool] = ["saveEntryExists":false,"cancelExists":false,"targetExists":false,"targetHittable":false,"targetFullyContained":false,"uniqueVerticalScroll":false,"knownEditorContext":false,"snapshotObserved":false]

    private func persistAIEditorProgress() {
        let directory = FileManager.default.urls(for:.documentDirectory,in:.userDomainMask)[0]
            .appendingPathComponent("AriSafeDiagnostic",isDirectory:true)
        let safe: [String:Any] = ["schema":1,"step":aiEditorStep.rawValue,"predicates":aiEditorFlags]
        do {
            try FileManager.default.createDirectory(at:directory,withIntermediateDirectories:true)
            try JSONSerialization.data(withJSONObject:safe,options:[.sortedKeys])
                .write(to:directory.appendingPathComponent("ai-editor-progress.json"),options:.atomic)
        } catch { /* No field values, labels or raw hierarchy. */ }
    }

    private func beginAIEditorStep(_ step: AIEditorStep) {
        aiEditorStep = step
        aiEditorFlags = aiEditorFlags.mapValues { _ in false }
        persistAIEditorProgress() // Fixed substep is durable BEFORE its UI action.
    }
    private enum CaptureGuardReason: String { case KNOWN_POSTAUTH_CONTEXT_MISSING, NOT_ATTEMPTED, INITIAL_AUTH_NOT_VERIFIED, AUTH_OR_FOREGROUND_GUARD_REJECTED, REPORT_HEADER_MISSING, OWNED_EMAIL_IN_PRIVATE_SNAPSHOT, CAPTURE_PRIVACY_BEFORE_PASSED, CAPTURE_PRIVACY_BOTH_PASSED, PNG_WRITTEN }
    private var testBodyEntered = false
    private var ownThrowRecorded = false
    private var diagnosticStage: SafeStage = .setup { didSet { writeStageProgress() } }

    private func savePasswordSignature(_ root: XCUIElement) -> Bool {
        root.staticTexts.matching(NSPredicate(format:"label == %@","Save Password?")).count == 1
            && root.buttons.matching(NSPredicate(format:"label == %@","Not Now")).count == 1
            && root.buttons.matching(NSPredicate(format:"label == %@","Save")).count == 1
    }

    private func declineExactSavePassword(_ root: XCUIElement) throws {
        let phase = currentLoginGeneration == 0 ? "initial" : "relogin"
        let checks = (proof["credentialChecks"] as? [String:[String:Bool]])?[phase] ?? [:]
        guard checks.count == 5, checks.values.allSatisfy({$0}), ari.secureTextFields.count == 0,
              savePasswordSignature(root) else { throw Failure.step(.unknown_system_prompt) }
        if passwordDeclinedLogins.contains(currentLoginGeneration) {
            // Already reserved: allow only bounded disappearance settling, NEVER another action.
            let title = root.staticTexts.matching(NSPredicate(format:"label == %@","Save Password?")).firstMatch
            guard title.waitForNonExistence(timeout:3) else {
                persistPasswordGuardDiagnostic()
                throw Failure.step(.password_decline_limit)
            }
            return
        }
        guard passwordDeclinedLogins.count < 2 else {
            persistPasswordGuardDiagnostic()
            throw Failure.step(.password_decline_limit)
        }
        let decline = root.buttons.matching(NSPredicate(format:"label == %@","Not Now")).firstMatch
        guard decline.isHittable else { persistPasswordGuardDiagnostic(); throw Failure.step(.password_prompt_still_present) }
        passwordDeclinedLogins.insert(currentLoginGeneration) // Reserve BEFORE the ambiguous native action; never retry.
        proof["passwordSaveDeclines"] = passwordDeclinedLogins.count
        decline.tap() // The ONLY system button action; NEVER Save, Allow or credentials.
        let title = root.staticTexts.matching(NSPredicate(format:"label == %@","Save Password?")).firstMatch
        guard title.waitForNonExistence(timeout:5) else { persistPasswordGuardDiagnostic(); throw Failure.step(.password_prompt_still_present) }
    }

    private func persistPasswordGuardDiagnostic(triggerAriTitle: Bool? = nil, triggerSpringboardTitle: Bool? = nil, triggerAlerts: Int? = nil) {
        let directory = FileManager.default.urls(for:.documentDirectory,in:.userDomainMask)[0]
            .appendingPathComponent("AriSafeDiagnostic",isDirectory:true)
        let receipt = directory.appendingPathComponent("password-guard-diagnostic.json")
        if FileManager.default.fileExists(atPath:receipt.path) { return } // Keep the FIRST triggering observations.
        let ariTitle = triggerAriTitle ?? ari.staticTexts.matching(NSPredicate(format:"label == %@","Save Password?")).firstMatch.exists
        let systemTitle = triggerSpringboardTitle ?? springboard.staticTexts.matching(NSPredicate(format:"label == %@","Save Password?")).firstMatch.exists
        let systemAlerts = triggerAlerts ?? springboard.alerts.count
        var safe: [String:Any] = ["schema":1,"triggerUnexpectedInterruption":unexpectedSystemInterruption,
            "triggerAriTitlePresent":ariTitle,"triggerSpringboardTitlePresent":systemTitle,"triggerSpringboardAlertCount":min(systemAlerts,16),
            "ariTitlePresent":ariTitle,"springboardTitlePresent":systemTitle,"ariNotNowUnique":false,"ariNotNowHittable":false,"ariSaveUnique":false,"ariSaveHittable":false,"ariExactSignature":false,
            "springboardNotNowUnique":false,"springboardNotNowHittable":false,"springboardSaveUnique":false,"springboardSaveHittable":false,"springboardExactSignature":false,
            "currentLoginReserved":passwordDeclinedLogins.contains(currentLoginGeneration),"currentLoginGeneration":currentLoginGeneration,
            "declinesReserved":passwordDeclinedLogins.count,"ariAlertCount":0,"springboardAlertCount":min(systemAlerts,16),"controlSnapshotObserved":false]
        func persist() {
            do {
                try FileManager.default.createDirectory(at:directory,withIntermediateDirectories:true)
                try JSONSerialization.data(withJSONObject:safe,options:[.sortedKeys])
                    .write(to:directory.appendingPathComponent("password-guard-diagnostic.json"),options:.atomic)
            } catch { /* No labels, values, paths or raw errors. */ }
        }
        persist() // Trigger/counter receipt survives even if later AX control inspection aborts.
        for (prefix,root) in [("ari",ari),("springboard",springboard)] {
            let title = root.staticTexts.matching(NSPredicate(format:"label == %@","Save Password?")).firstMatch.exists
            let notNow = root.buttons.matching(NSPredicate(format:"label == %@","Not Now"))
            let save = root.buttons.matching(NSPredicate(format:"label == %@","Save"))
            let notNowUnique = notNow.count == 1, saveUnique = save.count == 1
            safe[prefix+"TitlePresent"] = title
            safe[prefix+"NotNowUnique"] = notNowUnique
            safe[prefix+"NotNowHittable"] = notNowUnique && notNow.firstMatch.isHittable
            safe[prefix+"SaveUnique"] = saveUnique
            safe[prefix+"SaveHittable"] = saveUnique && save.firstMatch.isHittable
            safe[prefix+"ExactSignature"] = title && notNowUnique && saveUnique
            safe[prefix+"AlertCount"] = min(root.alerts.count,16)
        }
        safe["controlSnapshotObserved"] = true
        persist()
    }

    private func assertNoSavePasswordPrompt() throws {
        let ariTitle = ari.staticTexts.matching(NSPredicate(format:"label == %@","Save Password?")).firstMatch.exists
        let systemTitle = springboard.staticTexts.matching(NSPredicate(format:"label == %@","Save Password?")).firstMatch.exists
        let systemAlerts = springboard.alerts.count
        guard !unexpectedSystemInterruption, !ariTitle, !systemTitle, systemAlerts == 0 else {
            persistPasswordGuardDiagnostic(triggerAriTitle:ariTitle,triggerSpringboardTitle:systemTitle,triggerAlerts:systemAlerts)
            throw Failure.step(.password_prompt_still_present)
        }
    }

    private func dismissKnownSavePasswordIfPresent() throws {
        for root in [ari,springboard] {
            if savePasswordSignature(root) { try declineExactSavePassword(root) }
        }
        try assertNoSavePasswordPrompt()
    }

    private func quickPathSignature(_ root: XCUIElement) -> Bool {
        root.staticTexts.matching(NSPredicate(format:"label == %@",quickPathMessage)).count == 1
            && root.buttons.matching(NSPredicate(format:"label == %@","Continue")).count == 1
    }

    private func handleExactQuickPath(_ root: XCUIElement, until deadline: Date) throws {
        let description = ari.textFields.matching(NSPredicate(format:"placeholderValue == %@","e.g. groceries, auto, electricity"))
        let checks = (proof["credentialChecks"] as? [String:[String:Bool]])?["initial"] ?? [:]
        guard diagnosticStage == .ai_editor, aiEditorStep == .DESCRIPTION, Date() < deadline,
              fictionalDescriptionDeadline == deadline, ari.state == .runningForeground,
              exists("What was this for?"), description.count == 1, description.firstMatch.isEnabled,
              ari.secureTextFields.count == 0,
              !ari.textFields.matching(NSPredicate(format:"label == %@ OR placeholderValue == %@","Email","you@example.com")).firstMatch.exists,
              checks.count == 5, checks.values.allSatisfy({$0}),
              (proof["cases"] as? [String:String])?["normalFixtureEmailLogin"] == "PASS",
              quickPathSignature(root) else { throw Failure.step(.quickpath_context_rejected) }
        let noteValue = description.firstMatch.value as? String ?? ""
        let fictionalPrefix = noteValue == "e.g. groceries, auto, electricity" ? "" : noteValue
        guard "Coffee 4.25".hasPrefix(fictionalPrefix) else { throw Failure.step(.quickpath_context_rejected) }
        guard quickPathContinueActions == 0 else { throw Failure.step(.quickpath_tutorial_limit) }
        let proceed = root.buttons.matching(NSPredicate(format:"label == %@","Continue")).firstMatch
        guard proceed.isHittable else { throw Failure.step(.quickpath_tutorial_still_present) }
        quickPathContinueActions = 1 // Reserve BEFORE the single native action; no retry/replay.
        proof["quickPathContinueActions"] = 1
        proof["quickPathTutorialContext"] = ["descriptionPhaseVerified":true,"noteEditorVerified":true,
            "credentialFormsAbsent":true,"initialLoginVerified":true,"exactTutorialVerified":true,
            "uniqueContinueVerified":true,"fictionalPrefixVerified":true,"actionReservedBeforeTap":true]
        try writeProof()
        proceed.tap() // Only this exact first-use tutorial, never AutoFill or a generic Continue.
        let message = root.staticTexts.matching(NSPredicate(format:"label == %@",quickPathMessage)).firstMatch
        guard message.waitForNonExistence(timeout:min(5,max(0,deadline.timeIntervalSinceNow))) else {
            throw Failure.step(.quickpath_tutorial_still_present)
        }
    }

    private func dismissExactQuickPathIfPresent(until deadline: Date) throws {
        for root in [ari,springboard] {
            if quickPathSignature(root) { try handleExactQuickPath(root,until:deadline) }
        }
    }

    private func waitForFictionalDescriptionKeyboard(until deadline: Date) throws {
        let keyboard = ari.keyboards.firstMatch
        for _ in 0..<3 {
            guard Date() < deadline else { throw Failure.step(.keyboard_not_ready) }
            try dismissExactQuickPathIfPresent(until:deadline)
            if keyboard.waitForExistence(timeout:min(2,max(0,deadline.timeIntervalSinceNow))) && keyboard.isHittable { return }
            Thread.sleep(forTimeInterval:0.1)
        }
        throw Failure.step(.keyboard_not_ready)
    }

    private func recordUnknownSystemInterruption() {
        unexpectedSystemInterruption = true
        persistPasswordGuardDiagnostic()
        ownThrowRecorded = true
        writeStageProgress()
        let directory = FileManager.default.urls(for:.documentDirectory,in:.userDomainMask)[0]
            .appendingPathComponent("AriSafeDiagnostic",isDirectory:true)
        do {
            try FileManager.default.createDirectory(at:directory,withIntermediateDirectories:true)
            let safe: [String:Any] = ["schema":1,"stage":diagnosticStage.rawValue,"step":"unknown_system_prompt"]
            try JSONSerialization.data(withJSONObject:safe,options:[.sortedKeys])
                .write(to:directory.appendingPathComponent("failure.json"),options:.atomic)
        } catch { /* No system hierarchy or values. */ }
    }

    private func writeStageProgress() {
        let directory = FileManager.default.urls(for:.documentDirectory,in:.userDomainMask)[0]
            .appendingPathComponent("AriSafeDiagnostic",isDirectory:true)
        let safe: [String:Any] = ["schema":1,"stage":diagnosticStage.rawValue,
                                 "testBodyEntered":testBodyEntered,"ownThrowRecorded":ownThrowRecorded,"launchReturned":launchReturned]
        do {
            try FileManager.default.createDirectory(at:directory,withIntermediateDirectories:true)
            try JSONSerialization.data(withJSONObject:safe,options:[.sortedKeys])
                .write(to:directory.appendingPathComponent("stage-progress.json"),options:.atomic)
        } catch { /* No paths, errors, values or raw diagnostics. */ }
    }

    private func persistCredentialProgress() {
        let directory = FileManager.default.urls(for:.documentDirectory,in:.userDomainMask)[0]
            .appendingPathComponent("AriSafeDiagnostic",isDirectory:true)
        do {
            try FileManager.default.createDirectory(at:directory,withIntermediateDirectories:true)
            try JSONSerialization.data(withJSONObject:credentialProgress,options:[.sortedKeys])
                .write(to:directory.appendingPathComponent("credential-progress.json"),options:.atomic)
        } catch { /* Numeric/Boolean projection only; no failure messages. */ }
    }

    private func writeSafeFailure(_ error: Error) {
        ownThrowRecorded = true
        writeStageProgress()
        let step: SafeStep
        if let known = error as? Failure {
            switch known { case .step(let value): step = value }
        } else { step = .non_step_error }
        if diagnosticStage == .home_capture || step == .password_prompt_still_present || step == .password_decline_limit || step == .unknown_system_prompt {
            persistPasswordGuardDiagnostic()
        }
        let safe: [String: Any] = ["schema": 1, "stage": diagnosticStage.rawValue, "step": step.rawValue]
        let directory = FileManager.default.urls(for: .documentDirectory, in: .userDomainMask)[0]
            .appendingPathComponent("AriSafeDiagnostic", isDirectory: true)
        do {
            try FileManager.default.createDirectory(at: directory, withIntermediateDirectories: true)
            let data = try JSONSerialization.data(withJSONObject: safe, options: [.sortedKeys])
            try data.write(to: directory.appendingPathComponent("failure.json"), options: .atomic)
            try JSONSerialization.data(withJSONObject:credentialProgress,options:[.sortedKeys])
                .write(to:directory.appendingPathComponent("credential-progress.json"),options:.atomic)
            if diagnosticStage == .reports_weekly || diagnosticStage == .reports_monthly || diagnosticStage == .reports_return || diagnosticStage.rawValue.hasPrefix("ai_") {
                try writeReportDiagnostic(directory)
            }
            try captureSafeFailure(directory)
        } catch {
            // No error bodies, UI hierarchy, values, screenshots or credentials.
            // Python reports diagnostics unavailable; the test still fails.
        }
    }


    private func persistReportDiagnostic(_ directory: URL, reason: CaptureGuardReason) throws {
        guard !reportDiagnostic.isEmpty else { return }
        reportDiagnostic["captureGuardFailureReason"] = reason.rawValue
        try JSONSerialization.data(withJSONObject:reportDiagnostic,options:[.sortedKeys])
            .write(to:directory.appendingPathComponent("report-diagnostic.json"),options:.atomic)
    }

    private func writeReportDiagnostic(_ directory: URL) throws {
        let weekly = ari.buttons.matching(NSPredicate(format:"label == %@","Weekly")).firstMatch
        let monthly = ari.buttons.matching(NSPredicate(format:"label == %@","Monthly")).firstMatch
        let expected = try? reportRange(monthly:diagnosticStage == .reports_monthly)
        let range = ari.staticTexts.matching(NSPredicate(format:"label ==[c] %@",expected?.2 ?? "__NO_EXPECTED_RANGE__")).firstMatch
        let weeklyExists = weekly.exists, monthlyExists = monthly.exists, rangeExists = range.exists
        let activityPresent = ari.activityIndicators.count > 0
        let dailyTool = ari.buttons.matching(NSPredicate(format:"label == %@","Daily to yearly reviews")).firstMatch
        let dailyToolExists = dailyTool.exists
        let flags: [String:Bool] = ["weeklyExists":weeklyExists,"weeklySelected":weeklyExists && weekly.isSelected,
            "monthlyExists":monthlyExists,"monthlySelected":monthlyExists && monthly.isSelected,"expectedRangeKnown":expected != nil,
            "expectedRangeExists":rangeExists,"expectedRangeHittable":rangeExists && range.isHittable,
            "netExists":exists("Recorded net cash flow"),"buildingExists":exists("Building your report…"),
            "unavailableExists":exists("Report unavailable"),"activityPresent":activityPresent,
            "moneyReportsExists":exists("Money reports"),"somethingWentWrongExists":exists("Something went wrong"),
            "tryAgainExists":exists("Try again") || exists("Try Again"),"uiLoading":activityPresent,
            "accountantHeaderExists":exists("Ari Accountant"),"homeContextExists":exists("Home") && exists("More"),
            "dailyToolExists":dailyToolExists,"dailyToolHittable":dailyToolExists && dailyTool.isHittable]
        reportDiagnostic = ["schema":1,"sourceCommit":"e48d5d8c8c65a1d7fed1f3719b01f949753f62ac","reportPredicates":flags]
        try persistReportDiagnostic(directory,reason:.NOT_ATTEMPTED)
    }

    private func captureSafeFailure(_ directory: URL) throws {
        let required = ["afterEmailTyping", "beforePasswordTyping", "afterPasswordTyping", "passwordMaskedLengthMatches", "beforeSignIn"]
        let checks = (proof["credentialChecks"] as? [String:[String:Bool]])?["initial"] ?? [:]
        guard checks.count == required.count, required.allSatisfy({ checks[$0] == true }),
              (proof["cases"] as? [String:String])?["normalFixtureEmailLogin"] == "PASS",
              (proof["sourceCommit"] as? String) == "e48d5d8c8c65a1d7fed1f3719b01f949753f62ac" else {
            try persistReportDiagnostic(directory,reason:.INITIAL_AUTH_NOT_VERIFIED)
            throw Failure.step(.capture_privacy_guard)
        }
        func guardedMarkers() throws -> [String:Bool] {
            try assertNoSavePasswordPrompt()
            guard !email.isEmpty, ari.state == .runningForeground, ari.alerts.count == 0,
                  ari.secureTextFields.count == 0, !exists("Continue with Ari"),
                  !ari.textFields.matching(NSPredicate(format:"label == %@ OR placeholderValue == %@", "Email", "you@example.com")).firstMatch.exists else {
                try persistReportDiagnostic(directory,reason:.AUTH_OR_FOREGROUND_GUARD_REJECTED)
                throw Failure.step(.capture_privacy_guard)
            }
            let accountantHeader = exists("Ari Accountant")
            let moneyReportsHeader = exists("Money reports")
            let homeContext = exists("Home") && exists("More")
            let editorContext = ari.buttons.matching(NSPredicate(format:"label == %@","Save entry")).firstMatch.exists && exists("Cancel")
            guard accountantHeader || moneyReportsHeader || homeContext || editorContext else {
                try persistReportDiagnostic(directory,reason:.KNOWN_POSTAUTH_CONTEXT_MISSING)
                throw Failure.step(.capture_privacy_guard)
            }
            // ONE private AX tree snapshot replaces O(n) remote label/value calls.
            // Never persist, print, assert, attach or export this hierarchy string.
            let privateSnapshot = ari.debugDescription
            guard privateSnapshot.range(of:email,options:.caseInsensitive) == nil else {
                try persistReportDiagnostic(directory,reason:.OWNED_EMAIL_IN_PRIVATE_SNAPSHOT)
                throw Failure.step(.capture_privacy_guard)
            }
            func present(_ text: String) -> Bool { privateSnapshot.contains(text) }
            return ["home":present("Home"), "accountant":present("Ari Accountant") || present("Accountant"),
                    "dailyTool":present("Daily to yearly reviews"), "moneyReports":present("Money reports"),
                    "somethingWentWrong":present("Something went wrong"), "tryAgain":present("Try again") || present("Try Again"),
                    "unavailable":present("Report unavailable"), "continueAri":present("Continue with Ari"),
                    "accountantHeader":accountantHeader,"homeContext":homeContext,"editorContext":editorContext]

        }
        let before = try guardedMarkers()
        try persistReportDiagnostic(directory,reason:.CAPTURE_PRIVACY_BEFORE_PASSED)
        let reportPredicates = reportDiagnostic["reportPredicates"] as? [String:Bool] ?? [:]
        let data = XCUIScreen.main.screenshot().pngRepresentation
        let after = try guardedMarkers()
        try persistReportDiagnostic(directory,reason:.CAPTURE_PRIVACY_BOTH_PASSED)
        let evidence: [String:Any] = ["schema":1,"status":"PARTIAL_NOT_RELEASE_ACCEPTED",
            "sourceCommit":"e48d5d8c8c65a1d7fed1f3719b01f949753f62ac", "initialAuthVerified":true,
            "privacyBefore":true,"privacyAfter":true,"markersBefore":before,"markersAfter":after,
            "reportPredicates":reportPredicates]
        try data.write(to:directory.appendingPathComponent("failure.png"),options:.atomic)
        try JSONSerialization.data(withJSONObject:evidence,options:[.sortedKeys])
            .write(to:directory.appendingPathComponent("capture-evidence.json"),options:.atomic)
        try persistReportDiagnostic(directory,reason:.PNG_WRITTEN)
    }

    override func setUpWithError() throws {
        diagnosticStage = .setup // Persist before environment validation or any UI action.
        do {
            continueAfterFailure = false
            addUIInterruptionMonitor(withDescription:"Decline only owned QA Save Password prompt") { [weak self] interruption in
                guard let self = self else { return false }
                if self.quickPathSignature(interruption) {
                    do {
                        guard let deadline = self.fictionalDescriptionDeadline else { throw Failure.step(.quickpath_context_rejected) }
                        try self.handleExactQuickPath(interruption,until:deadline)
                        return true
                    } catch { self.recordUnknownSystemInterruption(); XCTFail("scoped_quickpath_tutorial_failed"); return true }
                }
                if self.savePasswordSignature(interruption) {
                    do { try self.declineExactSavePassword(interruption); return true }
                    catch { self.recordUnknownSystemInterruption(); XCTFail("scoped_password_prompt_decline_failed"); return true }
                }
                // Fail the test with no action. Do not fall through to XCTest's implicit default-button handler.
                self.recordUnknownSystemInterruption()
                XCTFail("unrecognized_system_interruption_stopped")
                return true
            }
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
            guard let anchor = env["ARI_CAPTURE_ANCHOR"], anchor.range(of: #"^\d{4}-\d{2}-\d{2}$"#,options:.regularExpression) != nil else {
                throw Failure.step(.runner_configuration_missing)
            }
            reportAnchor = anchor
            proof["reportAnchorISO"] = anchor
            proof["credentialChecks"] = [String:[String:Bool]]()
            proof["quickPathContinueActions"] = 0
            proof["passwordSaveDeclines"] = 0
            proof["passwordPromptAbsentAtCaptures"] = false
            proof["providerAllowActions"] = 0
            proof["nativeAIResult"] = "NOT_EXERCISED"
            proof["passwordActualContentsVerified"] = false
            proof["sourceCommit"] = source
            proof["financialSaveOrConsentPreferenceActions"] = false
            proof["freshGoogleAppleOAuth"] = "NOT_EXERCISED"
            proof["nativeLowConfidence"] = "NOT_EXERCISED"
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

    private enum KnownVerticalScreen { case accountant, more }

    private func tap(_ label: String, swipes: Int = 0, knownVerticalScreen: KnownVerticalScreen? = nil) throws {
        for attempt in 0...swipes {
            for element in elements(label).allElementsBoundByIndex where element.exists && element.isHittable {
                element.tap()
                return
            }
            if attempt < swipes {
                let containers = ari.scrollViews.allElementsBoundByIndex.filter {
                    $0.exists && $0.isHittable && $0.descendants(matching:.any)
                        .matching(NSPredicate(format:"label == %@",label)).count > 0
                }
                if containers.count == 1 {
                    containers[0].swipeUp()
                } else if knownVerticalScreen != nil {
                    // Only explicitly scoped Accountant/More routes may recover clipped AX labels.
                    // Never scroll an authentication screen, a horizontal list or an ambiguous tree.
                    guard ari.secureTextFields.count == 0 && !exists("Continue with Ari") else {
                        throw Failure.step(.expected_action_not_hittable)
                    }
                    let vertical = ari.scrollViews.allElementsBoundByIndex.filter {
                        $0.exists && $0.isHittable && $0.frame.height > $0.frame.width
                    }
                    guard vertical.count == 1 else { throw Failure.step(.expected_action_not_hittable) }
                    vertical[0].swipeUp()
                } else { throw Failure.step(.expected_action_not_hittable) }
            }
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
        try dismissKnownSavePasswordIfPresent()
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

    private enum CaptureBoundaryPhase: String { case PRE, POST }

    private func persistCaptureBoundary(_ image: String, phase: CaptureBoundaryPhase, recovery: Int,
                                        produced: Bool, discarded: Bool, priorDiscarded: Bool, accepted: Bool) {
        let safe: [String:Any] = ["schema":1,"image":image,"phase":phase.rawValue,"recoveryCounter":recovery,
            "pngProduced":produced,"pngDiscarded":discarded,"priorPngDiscarded":priorDiscarded,"accepted":accepted]
        let directory = FileManager.default.urls(for:.documentDirectory,in:.userDomainMask)[0].appendingPathComponent("AriSafeDiagnostic",isDirectory:true)
        do {
            try FileManager.default.createDirectory(at:directory,withIntermediateDirectories:true)
            try JSONSerialization.data(withJSONObject:safe,options:[.sortedKeys]).write(to:directory.appendingPathComponent("capture-boundary-diagnostic.json"),options:.atomic)
        } catch { /* Fixed metadata only; never retain an image or private value here. */ }
    }

    private func exactCaptureRecoveryRoot(marker: String) -> XCUIElement? {
        let phase = currentLoginGeneration == 0 ? "initial" : "relogin"
        let checks = (proof["credentialChecks"] as? [String:[String:Bool]])?[phase] ?? [:]
        guard Set(["More","Recorded net cash flow"]).contains(marker), checks.count == 5, checks.values.allSatisfy({$0}),
              (proof["cases"] as? [String:String])?["normalFixtureEmailLogin"] == "PASS",
              ari.state == .runningForeground, exists(marker), !unexpectedSystemInterruption,
              ari.secureTextFields.count == 0,
              !ari.textFields.matching(NSPredicate(format:"label == %@ OR placeholderValue == %@","Email","you@example.com")).firstMatch.exists,
              !ari.staticTexts[email].exists, !exists("Continue with Ari"), !exists("Something went wrong") else { return nil }
        // Unknown/multiple alerts are never acted on. The one observed exact dialog is allowed.
        for app in [ari,springboard] {
            let alerts = app.alerts
            guard alerts.count == 0 || (alerts.count == 1 && savePasswordSignature(alerts.firstMatch)) else { return nil }
        }
        let known = [ari,springboard].filter { savePasswordSignature($0) }
        guard known.count == 1 else { return nil } // Ambiguous/unknown UI STOP, no generic action.
        return known[0]
    }

    private func capturePassedCore(_ name: String, marker: String, monthly: Bool? = nil) throws {
        func guardCapture(allowKnownDecline: Bool) throws {
            if !allowKnownDecline { try assertNoSavePasswordPrompt() } // Post-image is read-only/rejecting.
            try wait(marker)
            if allowKnownDecline { try dismissKnownSavePasswordIfPresent() }
            guard ari.state == .runningForeground, ari.alerts.count == 0,
                  ari.secureTextFields.count == 0,
                  !ari.textFields.matching(NSPredicate(format:"placeholderValue == %@","you@example.com")).firstMatch.exists,
                  !ari.staticTexts[email].exists, !exists("Continue with Ari"), !exists("Something went wrong") else {
                throw Failure.step(.capture_privacy_guard)
            }
            if let monthly = monthly { _ = try waitSettledReport(monthly:monthly) }
            // Decline only at the PRE-image boundary, after marker/report settling.
            if allowKnownDecline { try dismissKnownSavePasswordIfPresent() }
            try assertNoSavePasswordPrompt()
        }
        let image: String
        switch name {
        case "01-home.png": image = "HOME"
        case "02-weekly.png": image = "WEEKLY"
        case "03-monthly.png": image = "MONTHLY"
        default: throw Failure.step(.capture_privacy_guard)
        }
        var priorDiscarded = false
        var recovery = 0
        for attempt in 0..<2 {
            var phase: CaptureBoundaryPhase = .PRE
            var candidate: Data? = nil
            var produced = false
            persistCaptureBoundary(image,phase:phase,recovery:recovery,produced:false,discarded:false,priorDiscarded:priorDiscarded,accepted:false)
            do {
                try guardCapture(allowKnownDecline:true)
                candidate = XCUIScreen.main.screenshot().pngRepresentation
                produced = true
                phase = .POST
                persistCaptureBoundary(image,phase:phase,recovery:recovery,produced:true,discarded:false,priorDiscarded:priorDiscarded,accepted:false)
                try guardCapture(allowKnownDecline:false) // ALWAYS read-only and strict.
                guard let acceptedImage = candidate else { throw Failure.step(.capture_privacy_guard) }
                // No PNG file or capture-list append exists before BOTH guards complete.
                try FileManager.default.createDirectory(at:output,withIntermediateDirectories:true)
                try acceptedImage.write(to:output.appendingPathComponent(name),options:.atomic)
                captures.append(name)
                proof["passwordPromptAbsentAtCaptures"] = true
                try writeProof()
                persistCaptureBoundary(image,phase:phase,recovery:recovery,produced:true,discarded:false,priorDiscarded:priorDiscarded,accepted:true)
                return
            } catch {
                candidate = nil // DISCARD any first PNG BEFORE metadata/recovery UI; never reuse it.
                priorDiscarded = priorDiscarded || produced
                persistCaptureBoundary(image,phase:phase,recovery:recovery,produced:produced,discarded:produced,priorDiscarded:priorDiscarded,accepted:false)
                guard attempt == 0, let failure = error as? Failure else { throw error }
                switch failure {
                case .step(.password_prompt_still_present):
                    guard let root = exactCaptureRecoveryRoot(marker:marker) else { throw error }
                    recovery = 1 // Reserve the ONLY recovery before any action or settling.
                    persistCaptureBoundary(image,phase:phase,recovery:recovery,produced:produced,discarded:produced,priorDiscarded:priorDiscarded,accepted:false)
                    try declineExactSavePassword(root) // Existing max1/login, max2 total; reserved means wait-only.
                    try assertNoSavePasswordPrompt()
                    continue // Rerun every guard and take a NEW original native image.
                default: throw error
                }
            }
        }
        throw Failure.step(.capture_privacy_guard) // No third attempt.

    }

    private func loginScroll(_ secret: XCUIElement) throws -> XCUIElement {
        // Frozen LoginScreen has ONE vertical ScrollView containing the typed
        // secure field. LanguageControl's horizontal sibling does NOT contain it.
        guard secret.exists else { throw Failure.step(.credential_fields_missing) }
        let parents = ari.scrollViews.allElementsBoundByIndex.filter {
            $0.exists && $0.descendants(matching:.secureTextField)
                .matching(NSPredicate(format:"label == %@ AND placeholderValue == %@","Password","Your password")).count == 1
        }
        guard parents.count == 1 else { throw Failure.step(.login_scroll_container_missing) }
        return parents[0]
    }

    private func makeLoginHittable(_ element: XCUIElement, secret: XCUIElement) throws {
        for attempt in 0...4 {
            if element.exists && element.isEnabled && element.isHittable { return }
            guard attempt < 4 else { break }
            let scroll = try loginScroll(secret)
            if element.exists && element.frame.midY < scroll.frame.minY { scroll.swipeDown() }
            else { scroll.swipeUp() }
        }
        throw Failure.step(.credential_field_not_hittable)
    }

    private func assertOwnedEmail(_ address: XCUIElement) throws {
        let matches = (address.value as? String) == email
        if !matches { writeSafeFailure(Failure.step(.email_value_mismatch)) }
        XCTAssertTrue(matches,"owned_email_value_check_failed") // Boolean only; NEVER dump strings.
        guard matches else { throw Failure.step(.email_value_mismatch) }
    }

    private func recordCredentialCheck(_ pass: String, _ key: String) {
        var checks = proof["credentialChecks"] as? [String:[String:Bool]] ?? [:]
        var values = checks[pass] ?? [:]
        values[key] = true; checks[pass] = values
        proof["credentialChecks"] = checks
    }

    private func emailValue(_ address: XCUIElement) -> String {
        let value = address.value as? String ?? ""
        return value == "you@example.com" ? "" : value
    }

    // Snapshots are read ONCE per field per attempt, then reused for checks and numeric projection.
    private func updateCredentialProgress(_ current: String, _ secure: String, phase: Int,
                                          emailPrefix: Int, passwordPrefix: Int) {
        credentialProgress["phase"] = phase
        credentialProgress["emailExpectedLength"] = min(email.count,256)
        credentialProgress["emailActualLength"] = min(current.count,256)
        credentialProgress["emailPrefixLength"] = min(emailPrefix,256)
        credentialProgress["passwordExpectedLength"] = min(password.count,256)
        credentialProgress["passwordActualLength"] = min(secure == "Your password" ? 0 : secure.count,256)
        credentialProgress["passwordPrefixLength"] = min(passwordPrefix,256)
        credentialProgress["emailPrefixMatches"] = current == String(email.prefix(emailPrefix))
        credentialProgress["emailExactMatches"] = current == email
        credentialProgress["passwordStarted"] = passwordPrefix > 0
        persistCredentialProgress()
    }

    private func waitForOwnedKeyboard(until deadline: Date) throws {
        let remaining = deadline.timeIntervalSinceNow
        let keyboard = ari.keyboards.firstMatch
        guard remaining > 0, keyboard.waitForExistence(timeout:min(10,remaining)), keyboard.isHittable else {
            throw Failure.step(.keyboard_not_ready)
        }
        Thread.sleep(forTimeInterval:0.2)
    }

    private func settleEmail(_ address: XCUIElement, _ secret: XCUIElement, prefix: Int, phase: Int, until deadline: Date) -> Bool {
        for _ in 0..<3 {
            guard Date() < deadline else { return false }
            let current = emailValue(address)
            let secure = secret.value as? String ?? ""
            updateCredentialProgress(current,secure,phase:phase,emailPrefix:prefix,passwordPrefix:0)
            if current == String(email.prefix(prefix)) { return true }
            Thread.sleep(forTimeInterval:0.15)
        }
        return false
    }

    private func typeEmailCharacters(_ address: XCUIElement, _ secret: XCUIElement, until deadline: Date) throws -> Bool {
        address.tap()
        try waitForOwnedKeyboard(until:deadline)
        let chars = Array(email)
        for index in chars.indices {
            guard Date() < deadline else { return false }
            address.typeText(String(chars[index]))
            Thread.sleep(forTimeInterval:0.1)
            if !settleEmail(address,secret,prefix:index+1,phase:2,until:deadline) { return false }
        }
        return true
    }

    private func enterOwnedEmail(_ address: XCUIElement, _ secret: XCUIElement) throws {
        // Shared 75-second field budget INCLUDES the one possible clear/retry, never resets.
        let deadline = Date().addingTimeInterval(75)
        guard email.count <= 256, password.count <= 256 else { throw Failure.step(.runner_configuration_missing) }
        updateCredentialProgress(emailValue(address),secret.value as? String ?? "",phase:1,emailPrefix:0,passwordPrefix:0)
        if try typeEmailCharacters(address,secret,until:deadline) { return }
        // Restore visibility through ONLY the owned LoginScrollView; it does not change the caret.
        try makeLoginHittable(address,secret:secret)
        let current = emailValue(address)
        let secure = secret.value as? String ?? ""
        guard Date() < deadline, address.exists, address.isEnabled, address.isHittable, ari.alerts.count == 0,
              secure == "" || secure == "Your password", current.count <= 256 else {
            throw Failure.step(.email_value_mismatch)
        }
        credentialProgress["retryUsed"] = true
        updateCredentialProgress(current,secure,phase:3,emailPrefix:0,passwordPrefix:0)
        try waitForOwnedKeyboard(until:deadline)
        // Current post-typing caret remains at end. No tap/reposition before this ONE clear.
        if !current.isEmpty { address.typeText(String(repeating:XCUIKeyboardKey.delete.rawValue,count:current.count)) }
        guard settleEmail(address,secret,prefix:0,phase:3,until:deadline) else { throw Failure.step(.email_value_mismatch) }
        guard try typeEmailCharacters(address,secret,until:deadline) else { throw Failure.step(.email_value_mismatch) }
    }

    private func enterOwnedPassword(_ secret: XCUIElement, address: XCUIElement) throws {
        let deadline = Date().addingTimeInterval(60)
        secret.tap()
        try waitForOwnedKeyboard(until:deadline)
        let chars = Array(password)
        for index in chars.indices {
            guard Date() < deadline else { throw Failure.step(.password_mask_mismatch) }
            secret.typeText(String(chars[index]))
            Thread.sleep(forTimeInterval:0.1)
            var maskMatches = false
            for _ in 0..<3 {
                guard Date() < deadline else { break }
                let current = emailValue(address)
                let secure = secret.value as? String ?? ""
                updateCredentialProgress(current,secure,phase:6,emailPrefix:email.count,passwordPrefix:index+1)
                guard current == email else { throw Failure.step(.email_value_mismatch) }
                maskMatches = secure == String(password.prefix(index+1)) || (secure.count == index+1 && secure.allSatisfy { "•●*".contains($0) })
                if maskMatches { break }
                Thread.sleep(forTimeInterval:0.15)
            }
            guard maskMatches else { throw Failure.step(.password_mask_mismatch) }
        }
    }

    private func loginNormally() throws {
        // A fresh install first shows the ordinary local onboarding demo.
        // Wait for its real UI rather than racing asynchronous startup.
        let isRelogin = diagnosticStage == .relogin
        currentLoginGeneration = isRelogin ? 1 : 0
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
        // Typed queries exclude duplicate static labels named Email/Password.
        let addressQuery = ari.textFields.matching(NSPredicate(format:"label == %@ AND placeholderValue == %@","Email","you@example.com"))
        let secretQuery = ari.secureTextFields.matching(NSPredicate(format:"label == %@ AND placeholderValue == %@","Password","Your password"))
        let address = addressQuery.firstMatch, secret = secretQuery.firstMatch
        guard address.waitForExistence(timeout:15), secret.waitForExistence(timeout:15),
              addressQuery.count == 1, secretQuery.count == 1 else { throw Failure.step(.credential_fields_missing) }
        let pass = isRelogin ? "relogin" : "initial"
        guard (address.value as? String ?? "") == "" || (address.value as? String) == "you@example.com",
              (secret.value as? String ?? "") == "" || (secret.value as? String) == "Your password" else {
            throw Failure.step(.credential_fields_not_empty)
        }
        try makeLoginHittable(address,secret:secret)
        try enterOwnedEmail(address,secret)
        try assertOwnedEmail(address)
        recordCredentialCheck(pass,"afterEmailTyping")
        try makeLoginHittable(secret,secret:secret)
        try assertOwnedEmail(address)
        recordCredentialCheck(pass,"beforePasswordTyping")
        updateCredentialProgress(emailValue(address),secret.value as? String ?? "",phase:5,emailPrefix:email.count,passwordPrefix:0)
        try enterOwnedPassword(secret,address:address)
        try assertOwnedEmail(address) // Wrong focus must fail BEFORE any Sign In request.
        recordCredentialCheck(pass,"afterPasswordTyping")
        let secureValue = secret.value as? String ?? ""
        let maskMatches = secureValue == password || (secureValue.count == password.count &&
            secureValue.allSatisfy { "•●*".contains($0) })
        if !maskMatches { writeSafeFailure(Failure.step(.password_mask_mismatch)) }
        XCTAssertTrue(maskMatches,"native_password_mask_length_check_failed")
        guard maskMatches else { throw Failure.step(.password_mask_mismatch) }
        recordCredentialCheck(pass,"passwordMaskedLengthMatches")
        diagnosticStage = isRelogin ? .relogin_submit : .initial_submit
        let submit = ari.buttons.matching(NSPredicate(format:"label == %@","Sign In")).firstMatch
        try makeLoginHittable(submit,secret:secret)
        try assertOwnedEmail(address)
        recordCredentialCheck(pass,"beforeSignIn")
        updateCredentialProgress(emailValue(address),secret.value as? String ?? "",phase:8,emailPrefix:email.count,passwordPrefix:password.count)
        submit.tap()
        diagnosticStage = isRelogin ? .relogin_home_wait : .initial_home_wait
        try assertHome()
    }

    private func reportRange(monthly: Bool, anchorOverride: String? = nil) throws -> (String,String,String) {
        let iso = DateFormatter()
        iso.locale = Locale(identifier:"en_US_POSIX")
        iso.calendar = Calendar(identifier:.gregorian)
        iso.timeZone = TimeZone(secondsFromGMT:0)
        iso.dateFormat = "yyyy-MM-dd"
        guard iso.string(from:Date()) == reportAnchor, let anchor = iso.date(from:anchorOverride ?? reportAnchor) else {
            throw Failure.step(.report_anchor_changed)
        }
        var calendar = Calendar(identifier:.gregorian)
        calendar.timeZone = TimeZone(secondsFromGMT:0)!
        let start = monthly ? calendar.date(from:calendar.dateComponents([.year,.month],from:anchor))!
            : calendar.date(byAdding:.day,value:-6,to:anchor)!
        let display = DateFormatter()
        display.locale = Locale(identifier:"en_AU")
        display.calendar = calendar; display.timeZone = calendar.timeZone
        display.setLocalizedDateFormatFromTemplate("dMMMy")
        return (iso.string(from:start),iso.string(from:anchor),display.string(from:start)+" – "+display.string(from:anchor))
    }

    private func waitSettledReport(monthly: Bool, anchorOverride: String? = nil) throws -> (String,String,String) {
        let expected = try reportRange(monthly:monthly,anchorOverride:anchorOverride)
        let button = ari.buttons.matching(NSPredicate(format:"label == %@",monthly ? "Monthly" : "Weekly")).firstMatch
        let range = ari.staticTexts.matching(NSPredicate(format:"label ==[c] %@",expected.2)).firstMatch
        let deadline = Date().addingTimeInterval(35)
        var stable = 0
        while Date() < deadline {
            _ = try reportRange(monthly:monthly,anchorOverride:anchorOverride)
            if button.exists && button.isSelected && range.exists && range.isHittable
                && exists("Recorded net cash flow") && !exists("Building your report…")
                && !exists("Report unavailable") && ari.activityIndicators.count == 0 {
                stable += 1
                if stable >= 3 { return expected }
            } else { stable = 0 }
            Thread.sleep(forTimeInterval:0.5)
        }
        throw Failure.step(.report_period_not_settled)
    }

    private func tapAccountantReportTool() throws {
        // Source row is a role=button with this explicit accessibility label, never its Text child.
        for attempt in 0...8 {
            try dismissKnownSavePasswordIfPresent()
            guard exists("Ari Accountant"), ari.secureTextFields.count == 0, !exists("Continue with Ari") else {
                throw Failure.step(.expected_action_not_hittable)
            }
            let scrolls = ari.scrollViews.allElementsBoundByIndex.filter {
                $0.exists && $0.isHittable && $0.frame.height > $0.frame.width
            }
            guard scrolls.count == 1 else { throw Failure.step(.expected_action_not_hittable) }
            let scroll = scrolls[0]
            let viewport = scroll.frame.intersection(ari.frame)
            guard !viewport.isEmpty && !viewport.isNull else { throw Failure.step(.expected_action_not_hittable) }
            let buttons = ari.buttons.matching(NSPredicate(format:"label == %@","Daily to yearly reviews"))
            guard buttons.count <= 1 else { throw Failure.step(.expected_action_not_hittable) }
            if buttons.count == 1 {
                let button = buttons.firstMatch
                let frame = button.frame
                if button.exists && button.isHittable && frame.width > 0 && frame.height > 0 && viewport.contains(frame) {
                    button.tap()
                    return
                }
            }
            guard attempt < 8 else { break }
            scroll.swipeUp()
        }
        throw Failure.step(.expected_action_not_hittable)
    }

    private func inspectReports() throws {
        diagnosticStage = .reports_weekly
        try dismissKnownSavePasswordIfPresent()
        try tap("Accountant")
        try wait("Ari Accountant")
        try tapAccountantReportTool()
        try wait("Money reports")
        let weekly = try waitSettledReport(monthly:false)
        try capturePassedCore("02-weekly.png",marker:"Recorded net cash flow",monthly:false)
        diagnosticStage = .reports_monthly
        try tap("Monthly")
        let currentMonth = try waitSettledReport(monthly:true)
        let iso = DateFormatter()
        iso.locale = Locale(identifier:"en_US_POSIX")
        iso.calendar = Calendar(identifier:.gregorian)
        iso.timeZone = TimeZone(secondsFromGMT:0)
        iso.dateFormat = "yyyy-MM-dd"
        guard let monthStart = iso.date(from:currentMonth.0) else { throw Failure.step(.report_anchor_changed) }
        let previousAnchor = iso.string(from:monthStart.addingTimeInterval(-86400))
        try tap("Previous period")
        let previousMonth = try waitSettledReport(monthly:true,anchorOverride:previousAnchor)
        guard previousMonth.0 != currentMonth.0 && previousMonth.1 == previousAnchor else {
            throw Failure.step(.report_period_not_settled)
        }
        try tap("Current period")
        let monthly = try waitSettledReport(monthly:true)
        guard monthly.0 == currentMonth.0 && monthly.1 == currentMonth.1 else {
            throw Failure.step(.report_period_not_settled)
        }
        proof["previousMonthRange"] = ["start":previousMonth.0,"end":previousMonth.1,"selectedAndSettled":true] as [String:Any]
        casePassed("monthlyPreviousTodayRoundTrip")
        try capturePassedCore("03-monthly.png",marker:"Recorded net cash flow",monthly:true)
        proof["reportRanges"] = ["weekly":["start":weekly.0,"end":weekly.1,"selectedAndSettled":true],
                                 "monthly":["start":monthly.0,"end":monthly.1,"selectedAndSettled":true]] as [String:[String:Any]]
        diagnosticStage = .reports_return
        try tap("Go back")
        try tap("Home")
        try assertHome()
        casePassed("weeklyMonthlyReadonlyScreens")
        try writeProof() // Durable report/date checkpoint survives any later editor/test failure.
    }

    private func enterFictionalDescription(_ description: XCUIElement) throws {
        let text = "Coffee 4.25" // Fixed PUBLIC fictional input only, never account credentials.
        let deadline = Date().addingTimeInterval(30) // Shared across all characters AND tutorial; no retry/reset.
        fictionalDescriptionDeadline = deadline
        defer { fictionalDescriptionDeadline = nil }
        description.tap()
        try waitForFictionalDescriptionKeyboard(until:deadline)
        let chars = Array(text)
        for index in chars.indices {
            guard Date() < deadline else { throw Failure.step(.AI_description_mismatch) }
            description.typeText(String(chars[index]))
            var prefixMatches = false
            for _ in 0..<3 {
                guard Date() < deadline else { break }
                let current = description.value as? String ?? ""
                prefixMatches = current == String(text.prefix(index+1))
                if prefixMatches { break }
                Thread.sleep(forTimeInterval:0.15)
            }
            guard prefixMatches else { throw Failure.step(.AI_description_mismatch) }
        }
    }

    private func tapOwnedEditorButton(_ label: String) throws {
        guard Set(["4",".","2","5","Add a note"]).contains(label) else { throw Failure.step(.expected_action_not_hittable) }
        for attempt in 0...6 {
            try dismissKnownSavePasswordIfPresent()
            let saveExists = ari.buttons.matching(NSPredicate(format:"label == %@","Save entry")).firstMatch.exists
            let cancelExists = exists("Cancel")
            guard saveExists, cancelExists, ari.secureTextFields.count == 0, !exists("Continue with Ari") else {
                throw Failure.step(.entry_editor_missing)
            }
            let scrolls = ari.scrollViews.allElementsBoundByIndex.filter {
                $0.exists && $0.isHittable && $0.frame.height > $0.frame.width
                    && $0.buttons.matching(NSPredicate(format:"label == %@","Save entry")).count == 1
            }
            let buttons = ari.buttons.matching(NSPredicate(format:"label == %@",label))
            guard buttons.count <= 1 else { throw Failure.step(.expected_action_not_hittable) }
            let targetExists = buttons.count == 1
            let target = buttons.firstMatch
            let frame = targetExists ? target.frame : CGRect.zero
            let viewport = scrolls.count == 1 ? scrolls[0].frame.intersection(ari.frame) : CGRect.zero
            let contained = targetExists && !viewport.isEmpty && !viewport.isNull && frame.width > 0 && frame.height > 0 && viewport.contains(frame)
            let hittable = targetExists && target.isHittable
            aiEditorFlags = ["saveEntryExists":saveExists,"cancelExists":cancelExists,"targetExists":targetExists,
                "targetHittable":hittable,"targetFullyContained":contained,"uniqueVerticalScroll":scrolls.count == 1,"knownEditorContext":true,"snapshotObserved":true]
            persistAIEditorProgress()
            guard scrolls.count == 1 else { throw Failure.step(.expected_action_not_hittable) }
            if contained && hittable { target.tap(); return } // Exactly one tap, no replay on ambiguity.
            guard attempt < 6 else { break }
            if targetExists && frame.minY < viewport.minY { scrolls[0].swipeDown() }
            else { scrolls[0].swipeUp() }
        }
        throw Failure.step(.expected_action_not_hittable)
    }

    private func waitSignedOutRoot(_ phase: String) throws {
        guard phase == "POST_LOGOUT" || phase == "COLD_SIGNED_OUT" else { throw Failure.step(.runner_configuration_missing) }
        let deadline = Date().addingTimeInterval(30)
        var stable = 0
        while Date() < deadline {
            let existing = ari.buttons.matching(NSPredicate(format:"label == %@","I already have an account"))
            let started = ari.buttons.matching(NSPredicate(format:"label == %@","Let’s Get Started"))
            let existingUnique = existing.count == 1, startedUnique = started.count == 1
            let landingButtonsHittable = existingUnique && startedUnique && existing.firstMatch.isHittable && started.firstMatch.isHittable
            let providerEmail = ari.buttons.matching(NSPredicate(format:"label == %@","Existing email account? Sign in"))
            let google = ari.buttons.matching(NSPredicate(format:"label == %@","Continue with Google"))
            let providerButtonsHittable = providerEmail.count == 1 && google.count == 1 && providerEmail.firstMatch.isHittable && google.firstMatch.isHittable
            let foreground = ari.state == .runningForeground
            let home = exists("Home"), more = exists("More")
            let editor = exists("Save entry") || exists("Update entry") || exists("New entry")
            let secure = ari.secureTextFields.count > 0
            let emailField = ari.textFields.matching(NSPredicate(format:"label == %@ OR placeholderValue == %@","Email","you@example.com")).firstMatch.exists
            let ariAlert = ari.alerts.count > 0, systemAlert = springboard.alerts.count > 0
            let ariWord = ari.staticTexts.matching(NSPredicate(format:"label == %@","Ari")).firstMatch.exists
            let tagline = exists("Your Money, Your Future"), providerTitle = exists("Continue with Ari")
            let clear = foreground && !home && !more && !editor && !secure && !emailField && !ariAlert && !systemAlert && !unexpectedSystemInterruption
            let landing = clear && ariWord && tagline && landingButtonsHittable
            let provider = clear && providerTitle && providerButtonsHittable
            let flags: [String:Bool] = ["foreground":foreground,"ariWordExists":ariWord,"taglineExists":tagline,
                "existingAccountButtonUnique":existingUnique,"getStartedButtonUnique":startedUnique,"landingButtonsHittable":landingButtonsHittable,
                "providerTitleExists":providerTitle,"providerButtonsHittable":providerButtonsHittable,
                "authenticatedHomeExists":home,"authenticatedMoreExists":more,"mainEditorExists":editor,"secureFieldExists":secure,"emailFieldExists":emailField,
                "ariAlertPresent":ariAlert,"springboardAlertPresent":systemAlert,"unexpectedInterruption":unexpectedSystemInterruption,
                "landingContractMatched":landing,"providerContractMatched":provider]
            let directory = FileManager.default.urls(for:.documentDirectory,in:.userDomainMask)[0].appendingPathComponent("AriSafeDiagnostic",isDirectory:true)
            try FileManager.default.createDirectory(at:directory,withIntermediateDirectories:true)
            let safe: [String:Any] = ["schema":1,"phase":phase,"predicates":flags]
            try JSONSerialization.data(withJSONObject:safe,options:[.sortedKeys]).write(to:directory.appendingPathComponent("signed-out-diagnostic.json"),options:.atomic)
            if landing || provider {
                stable += 1
                if stable >= 2 { return }
            } else { stable = 0 }
            Thread.sleep(forTimeInterval:0.25)
        }
        throw Failure.step(.signed_out_root_not_settled)
    }

    private func inspectAIEntryWithoutSaving() throws {
        diagnosticStage = .ai_editor
        beginAIEditorStep(.OPEN_ADD_ENTRY)
        let addEntry = ari.buttons.matching(NSPredicate(format:"label == %@","Add entry")).firstMatch
        let addEntryExists = addEntry.exists
        let addEntryHittable = addEntryExists && addEntry.isHittable
        aiEditorFlags["targetExists"] = addEntryExists
        aiEditorFlags["targetHittable"] = addEntryHittable
        aiEditorFlags["snapshotObserved"] = true
        persistAIEditorProgress()
        guard addEntryExists, addEntryHittable else { throw Failure.step(.expected_action_not_hittable) }
        addEntry.tap()
        beginAIEditorStep(.WAIT_EDITOR)
        try wait("Save entry")
        beginAIEditorStep(.KEY_4)
        try tapOwnedEditorButton("4")
        beginAIEditorStep(.KEY_DECIMAL)
        try tapOwnedEditorButton(".")
        beginAIEditorStep(.KEY_2)
        try tapOwnedEditorButton("2")
        beginAIEditorStep(.KEY_5)
        try tapOwnedEditorButton("5")
        beginAIEditorStep(.ADD_NOTE)
        try tapOwnedEditorButton("Add a note")
        beginAIEditorStep(.DESCRIPTION)
        let description = ari.textFields.matching(NSPredicate(format: "placeholderValue == %@", "e.g. groceries, auto, electricity")).firstMatch
        guard description.waitForExistence(timeout: 15) else { throw Failure.step(.entry_editor_missing) }
        guard description.isEnabled && description.isHittable else { throw Failure.step(.entry_editor_missing) }
        try enterFictionalDescription(description)
        guard (description.value as? String) == "Coffee 4.25" else { throw Failure.step(.AI_description_mismatch) }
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
            guard providerAllows == 0 else { throw Failure.step(.runner_configuration_missing) }
            providerAllows = 1
            proof["providerAllowActions"] = providerAllows
            try writeProof() // Reserve before the one potentially ambiguous native tap.
            try tap("Allow this request", swipes:3)
            diagnosticStage = .ai_response
            let low = elements("Confirm this category?").firstMatch
            let ready = ari.staticTexts.matching(NSPredicate(format:"label BEGINSWITH %@",
                "AI suggested these details. Check them before saving.")).firstMatch
            let failure = elements("Could not suggest an entry. You can enter it manually.").firstMatch
            let deadline = Date().addingTimeInterval(50)
            while Date() < deadline && !low.exists && !ready.exists && !failure.exists {
                Thread.sleep(forTimeInterval: 0.25)
            }
            if low.exists {
                diagnosticStage = .ai_manual_exit
                try tap("Edit", swipes: 3)
                guard !low.exists else { throw Failure.step(.low_confidence_edit_exit_failed) }
                proof["nativeLowConfidence"] = "PASS_REAL_RESPONSE_SHOWN_AND_EDIT_EXITED_CONFIRM_NOT_EXERCISED"
                proof["nativeAIResult"] = "LOW_CONFIDENCE_EDIT_EXITED"
            } else if ready.exists {
                proof["nativeLowConfidence"] = "NOT_EXERCISED_REAL_RESPONSE_WAS_NOT_LOW_CONFIDENCE"
                let label = ready.label
                guard label.contains(" · Expense") || label.contains(" · Income") else {
                    throw Failure.step(.AI_category_type_missing)
                }
                proof["nativeAIResult"] = "HIGH_CONFIDENCE_VISIBLE_CATEGORY_TYPE"
                casePassed("nativeAIEntryHighConfidenceFeedback")
            } else if failure.exists {
                proof["nativeLowConfidence"] = "NOT_EXERCISED_REQUEST_FAILED_OR_TIMED_OUT"
                proof["nativeAIResult"] = "REQUEST_FAILED_MANUAL_EXIT"
                casePassed("nativeAIEntryFailureManualExit")
            } else { throw Failure.step(.AI_entry_did_not_return_control) }
            proof["providerAllowActions"] = 1
            proof["providerHttpRequestCount"] = "NOT_INSTRUMENTED"
        } else {
            proof["providerAllowActions"] = 0
            proof["nativeAIResult"] = "NOT_EXERCISED"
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
        try writeProof() // Persist actual AI outcome/one-Allow/tutorial audit before any later failure.
    }

    func testExistingAppNormalUI() throws {
        testBodyEntered = true
        writeStageProgress()
        do {
            // No matching Ari build exists in this harness or its target dependencies.
            diagnosticStage = .launch
            launchReturned = false
            writeStageProgress()
            ari.launch()
            launchReturned = true
            writeStageProgress()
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
            launchReturned = false
            writeStageProgress()
            ari.launch()
            launchReturned = true
            writeStageProgress()
            try assertHome()
            casePassed("coldRetainedSession")
            try writeProof()
            diagnosticStage = .logout
            try tap("More")
            try tap("Sign Out",swipes:12,knownVerticalScreen:.more)
            let confirmation = ari.alerts.firstMatch
            guard confirmation.waitForExistence(timeout:10), confirmation.buttons["Sign Out"].isHittable else {
                throw Failure.step(.logout_confirmation_missing)
            }
            confirmation.buttons["Sign Out"].tap() // One ordinary confirmation, no repeat.
            try waitSignedOutRoot("POST_LOGOUT")
            diagnosticStage = .cold_signed_out
            ari.terminate()
            launchReturned = false
            writeStageProgress()
            ari.launch()
            launchReturned = true
            writeStageProgress()
            try waitSignedOutRoot("COLD_SIGNED_OUT")
            casePassed("normalLogoutAndColdSignedOut")
            try writeProof()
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
