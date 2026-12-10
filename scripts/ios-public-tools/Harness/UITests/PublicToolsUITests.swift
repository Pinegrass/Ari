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

    private func tap(_ label: String) throws {
        for direction in [false, true] {
            for _ in 0..<8 {
                if let element = matching(label).allElementsBoundByIndex.first(where: { $0.isHittable }) {
                    element.tap(); return
                }
                if direction { ari.swipeDown() } else { ari.swipeUp() }
            }
        }
        XCTFail("Expected public action unavailable: \(label)")
        throw NSError(domain: "PublicTools", code: 1)
    }

    private func fill(_ key: String, _ value: String) throws {
        let field = ari.textFields["public-input-\(key)"]
        for _ in 0..<7 {
            if field.exists && field.isHittable { break }
            ari.swipeUp()
        }
        XCTAssertTrue(field.waitForExistence(timeout: 10))
        field.tap(); field.typeText(value)
    }

    private func result(_ expected: String) throws {
        try tap("Calculate")
        let value = ari.staticTexts["public-tools-result"]
        XCTAssertTrue(value.waitForExistence(timeout: 10))
        resultIndex += 1
        let fields = ["income", "expenses", "target", "saved", "monthly", "total", "people"]
        var inputs = [String: String]()
        for key in fields {
            let field = ari.textFields["public-input-\(key)"]
            if field.exists { inputs[key] = field.value as? String ?? "" }
        }
        // This entire test uses a fresh guest simulator and synthetic inputs.
        // Retain observed UI data before asserting so failures are diagnosable.
        try FileManager.default.createDirectory(at: output, withIntermediateDirectories: true)
        let diagnostic: [String: Any] = ["case": resultIndex, "expectedSubstring": expected,
            "actualLabel": value.label, "inputs": inputs, "syntheticGuestOnly": true]
        try JSONSerialization.data(withJSONObject: diagnostic, options: [.prettyPrinted, .sortedKeys])
            .write(to: output.appendingPathComponent("result-diagnostic.json"))
        try capture(String(format: "diagnostic-%02d.png", resultIndex))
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
        XCTAssertTrue(search.waitForExistence(timeout: 10))
        search.tap(); search.typeText("JPY")
        let yen = ari.descendants(matching: .any).matching(NSPredicate(format: "label BEGINSWITH %@", "JPY —")).firstMatch
        XCTAssertTrue(yen.waitForExistence(timeout: 10)); yen.tap()
        XCTAssertFalse(ari.staticTexts["public-tools-result"].exists)
        XCTAssertEqual(ari.textFields["public-input-total"].value as? String, "")
        try tap("Budget calculator")
        try fill("income", "100")
        try fill("expenses", "25")
        try result("75")
        cases.append("currencyChangeClearsAndJPYCalculates")

        try tap("Sign in")
        XCTAssertTrue(matching("Continue with Ari").firstMatch.waitForExistence(timeout: 15))
        try openPublicTools()
        try tap("Budget calculator")
        XCTAssertEqual(ari.textFields["public-input-income"].value as? String, "")
        cases.append("optionalLoginAndReturnClears")
        ari.terminate(); ari.launch()
        try openPublicTools()
        try tap("Budget calculator")
        XCTAssertEqual(ari.textFields["public-input-income"].value as? String, "")
        cases.append("coldGuestLaunchWithoutInputs")

        try FileManager.default.createDirectory(at: output, withIntermediateDirectories: true)
        let proof: [String: Any] = ["status": "PASS", "cases": cases,
            "freshOAuth": "NOT_EXERCISED", "accountCreated": false,
            "financialRecordsSaved": false, "environment": "STAGING_ACCEPTANCE"]
        try JSONSerialization.data(withJSONObject: proof, options: [.prettyPrinted, .sortedKeys])
            .write(to: output.appendingPathComponent("native-proof.json"))
    }
}
