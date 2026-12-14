import XCTest

// Fresh, owned simulator. Real UI only: no auth, fixture, storage injection,
// deep links, app launch arguments, or customer data.
@MainActor
final class PublicToolsUITests: XCTestCase {
    private let ari = XCUIApplication(bundleIdentifier: "com.pinegrass.ari")
    private var cases = [String]()
    private var resultIndex = 0
    private var output: URL {
        FileManager.default.urls(for: .documentDirectory, in: .userDomainMask)[0]
            .appendingPathComponent("AriPublicToolsProof", isDirectory: true)
    }

    private func matching(_ label: String) -> XCUIElementQuery {
        ari.descendants(matching: .any).matching(NSPredicate(format: "label == %@", label))
    }

    private func observedInputs() -> [String: String] {
        var inputs = [String: String]()
        for key in ["income", "expenses", "target", "saved", "monthly", "total", "people"] {
            let field = ari.textFields["public-input-\(key)"]
            if field.exists { inputs[key] = field.value as? String ?? "" }
        }
        return inputs
    }

    private func inputDiagnostic(_ phase: String, key: String, expected: String, field: XCUIElement? = nil) throws {
        try FileManager.default.createDirectory(at: output, withIntermediateDirectories: true)
        let diagnostic: [String: Any] = ["phase": phase, "key": key, "expectedValue": expected,
            "actualValue": field?.exists == true ? field?.value as? String ?? "" : "<missing>",
            "hittable": field?.exists == true && field?.isHittable == true,
            "keyboardVisible": ari.keyboards.firstMatch.exists,
            "inputs": observedInputs(), "syntheticGuestOnly": true]
        try JSONSerialization.data(withJSONObject: diagnostic, options: [.prettyPrinted, .sortedKeys])
            .write(to: output.appendingPathComponent("input-diagnostic.json"))
        try capture("input-diagnostic.png")
    }

    private func failInput(_ phase: String, key: String, expected: String, field: XCUIElement? = nil) throws -> Never {
        // Write the bounded synthetic evidence before continueAfterFailure=false aborts.
        try inputDiagnostic(phase, key: key, expected: expected, field: field)
        XCTFail("Synthetic UI input failed: \(phase), \(key), expected \(expected)")
        throw NSError(domain: "PublicToolsInput", code: 1)
    }

    private func scrollVisibleContent(up: Bool) throws {
        let scroll = ari.scrollViews.allElementsBoundByIndex.first(where: {
            $0.exists && !$0.frame.intersection(ari.frame).isEmpty
        })
        guard let scroll else { try failInput("no-visible-scroll-view", key: "", expected: "") }
        var viewport = scroll.frame.intersection(ari.frame)
        // Whole-app swipes can start on the keyboard. Both endpoints stay inside
        // the visible ScrollView, above every visible keyboard intersection.
        for keyboard in ari.keyboards.allElementsBoundByIndex where keyboard.exists {
            let overlap = viewport.intersection(keyboard.frame)
            if !overlap.isNull && !overlap.isEmpty {
                viewport.size.height = max(0, min(viewport.maxY, keyboard.frame.minY) - viewport.minY)
            }
        }
        let safe = viewport.insetBy(dx: 16, dy: 16)
        guard safe.width > 40 && safe.height > 80 else {
            try failInput("no-safe-scroll-region", key: "", expected: "")
        }
        let high = safe.minY + safe.height * 0.2
        let low = safe.minY + safe.height * 0.8
        let origin = ari.coordinate(withNormalizedOffset: .zero)
        let start = origin.withOffset(CGVector(dx: safe.midX - ari.frame.minX,
            dy: (up ? low : high) - ari.frame.minY))
        let end = origin.withOffset(CGVector(dx: safe.midX - ari.frame.minX,
            dy: (up ? high : low) - ari.frame.minY))
        start.press(forDuration: 0.05, thenDragTo: end)
    }

    private func tap(_ label: String) throws {
        for direction in [false, true] {
            for _ in 0..<8 {
                if let element = matching(label).allElementsBoundByIndex.first(where: { $0.isHittable }) {
                    element.tap(); return
                }
                try scrollVisibleContent(up: !direction)
            }
        }
        try failInput("action-not-hittable", key: label, expected: "")
    }

    private func typeVerified(_ value: String, into field: XCUIElement, key: String) throws {
        guard field.exists && field.isHittable else {
            try failInput("field-not-hittable", key: key, expected: value, field: field)
        }
        let initial = field.value as? String ?? ""
        // The currency search may expose its placeholder as the empty value;
        // the first typed character must still equal the exact accumulated text.
        guard initial.isEmpty || (field.placeholderValue != nil && initial == field.placeholderValue) else {
            try failInput("field-not-empty", key: key, expected: "", field: field)
        }
        field.tap()
        var expected = ""
        for character in value {
            // Opening the keyboard can cover a field that was tappable before
            // focus. Scroll normally above the keyboard without re-tapping or
            // resending any character; keep exact value acknowledgement below.
            for _ in 0..<7 {
                if field.exists && field.isHittable { break }
                try scrollVisibleContent(up: true)
            }
            guard field.exists && field.isHittable else {
                try failInput("field-no-longer-hittable", key: key, expected: expected, field: field)
            }
            let observed = field.value as? String ?? ""
            let emptyPlaceholder = expected.isEmpty && field.placeholderValue != nil
                && observed == field.placeholderValue
            guard observed == expected || emptyPlaceholder else {
                try failInput("value-changed-before-character", key: key, expected: expected, field: field)
            }
            // Exactly one normal UI type operation per character. Never repair,
            // replace, or retry an input that the app did not actually receive.
            field.typeText(String(character))
            expected.append(character)
            let predicate = NSPredicate { _, _ in field.value as? String == expected }
            let expectation = XCTNSPredicateExpectation(predicate: predicate, object: nil)
            guard XCTWaiter.wait(for: [expectation], timeout: 5) == .completed else {
                try failInput("character-not-received", key: key, expected: expected, field: field)
            }
        }
        try inputDiagnostic("input-complete", key: key, expected: value, field: field)
    }

    private func fill(_ key: String, _ value: String) throws {
        let field = ari.textFields["public-input-\(key)"]
        _ = field.waitForExistence(timeout: 10)
        for _ in 0..<7 {
            if field.exists && field.isHittable { break }
            try scrollVisibleContent(up: true)
        }
        try typeVerified(value, into: field, key: key)
    }

    private func expectEmpty(_ key: String) throws {
        let field = ari.textFields["public-input-\(key)"]
        try inputDiagnostic("expected-empty", key: key, expected: "", field: field)
        XCTAssertTrue(field.exists)
        XCTAssertEqual(field.value as? String, "")
    }

    private func result(_ expected: String) throws {
        try tap("Calculate")
        let value = ari.staticTexts["public-tools-result"]
        let exists = value.waitForExistence(timeout: 10)
        resultIndex += 1
        // This entire test uses a fresh guest simulator and synthetic inputs.
        // Retain observed UI data before asserting so failures are diagnosable.
        try FileManager.default.createDirectory(at: output, withIntermediateDirectories: true)
        let diagnostic: [String: Any] = ["case": resultIndex, "expectedSubstring": expected,
            "actualLabel": exists ? value.label : "<missing>", "inputs": observedInputs(), "syntheticGuestOnly": true]
        try JSONSerialization.data(withJSONObject: diagnostic, options: [.prettyPrinted, .sortedKeys])
            .write(to: output.appendingPathComponent("result-diagnostic.json"))
        try capture(String(format: "diagnostic-%02d.png", resultIndex))
        XCTAssertTrue(exists)
        XCTAssertTrue(value.label.contains(expected), "Unexpected synthetic calculator result: \(value.label)")
        XCTAssertEqual(ari.secureTextFields.count, 0)
    }

    private func openPublicTools() throws {
        let deadline = Date().addingTimeInterval(45)
        while Date() < deadline && !matching("Explore without an account").firstMatch.exists {
            if matching("Skip").firstMatch.isHittable { try tap("Skip") }
            Thread.sleep(forTimeInterval: 0.25)
        }
        try tap("Explore without an account")
        XCTAssertTrue(matching("Money tools").firstMatch.waitForExistence(timeout: 15))
        XCTAssertEqual(ari.secureTextFields.count, 0)
    }

    private func capture(_ name: String) throws {
        XCTAssertEqual(ari.secureTextFields.count, 0)
        try FileManager.default.createDirectory(at: output, withIntermediateDirectories: true)
        try ari.screenshot().pngRepresentation.write(to: output.appendingPathComponent(name))
    }

    func testPublicToolsWithoutAccount() throws {
        continueAfterFailure = false
        ari.launch()
        try openPublicTools()
        try fill("income", "2000")
        try fill("expenses", "1200")
        try result("800.00")
        // A lifecycle transition must preserve the running guest session.
        XCUIDevice.shared.press(.home)
        XCTAssertTrue(ari.wait(for: .runningBackground, timeout: 10)
            || ari.state == .runningBackgroundSuspended)
        ari.activate()
        XCTAssertTrue(ari.wait(for: .runningForeground, timeout: 10))
        let restored = ari.staticTexts["public-tools-result"]
        XCTAssertTrue(restored.waitForExistence(timeout: 10))
        XCTAssertTrue(restored.label.contains("800.00"))
        try capture("01-public-budget.png")
        cases.append("signedOutBudget")

        try tap("Savings calculator")
        try fill("target", "1000")
        try fill("saved", "100")
        try fill("monthly", "300")
        try result("3")
        cases.append("signedOutSavings")

        try tap("Split a bill")
        try fill("total", "10")
        try fill("people", "3")
        try result("3.34")
        XCTAssertTrue(ari.staticTexts["public-tools-result"].label.contains("3.33"))
        cases.append("signedOutMinorUnitSplit")

        try tap("Choose currency")
        let search = ari.textFields.matching(NSPredicate(format: "label == %@", "Search currencies")).firstMatch
        _ = search.waitForExistence(timeout: 10)
        try typeVerified("JPY", into: search, key: "currency-search")
        let yen = ari.descendants(matching: .any).matching(NSPredicate(format: "label BEGINSWITH %@", "JPY —")).firstMatch
        XCTAssertTrue(yen.waitForExistence(timeout: 10)); yen.tap()
        XCTAssertFalse(ari.staticTexts["public-tools-result"].exists)
        try expectEmpty("total")
        try tap("Budget calculator")
        try fill("income", "100")
        try fill("expenses", "25")
        try result("75")
        cases.append("currencyChangeClearsAndJPYCalculates")

        try tap("Sign in")
        XCTAssertTrue(matching("Continue with Ari").firstMatch.waitForExistence(timeout: 15))
        try openPublicTools()
        try tap("Budget calculator")
        try expectEmpty("income")
        cases.append("optionalLoginAndReturnClears")
        ari.terminate(); ari.launch()
        try openPublicTools()
        try tap("Budget calculator")
        try expectEmpty("income")
        cases.append("coldGuestLaunchWithoutInputs")

        try FileManager.default.createDirectory(at: output, withIntermediateDirectories: true)
        let proof: [String: Any] = ["status": "PASS", "cases": cases, "backgroundResume": "PASS",
            "freshOAuth": "NOT_EXERCISED", "accountCreated": false,
            "financialRecordsSaved": false, "environment": "STAGING_ACCEPTANCE"]
        try JSONSerialization.data(withJSONObject: proof, options: [.prettyPrinted, .sortedKeys])
            .write(to: output.appendingPathComponent("native-proof.json"))
    }
}
