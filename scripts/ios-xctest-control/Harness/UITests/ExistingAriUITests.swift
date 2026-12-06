import XCTest

// One normal native UI test of the control host. No Ari app or account.
@MainActor
final class XCTestHostControlTests: XCTestCase {
    private enum Failure: Error { case fixed_public_label_missing }
    func testHostShowsPublicLabel() throws {
        continueAfterFailure = false
        let host = XCUIApplication(bundleIdentifier: "com.pinegrass.ari.qa.host")
        host.launch()
        let label = host.staticTexts["xctest_control_public_ready"]
        guard label.waitForExistence(timeout: 30),
              label.label == "Native XCTest control ready" else {
            throw Failure.fixed_public_label_missing
        }
    }
}
