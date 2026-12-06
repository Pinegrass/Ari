# App Review access plan - 3 December 2026

Status: owner approved the review-only account. One isolated normal-user fixture
exists; login/US-USD setup and8 fictional entries, budget and goal read-back pass.
Push disabled. Username/review notes saved in Apple draft; private password paste
and native acceptance after the backend cutover remain pending. No review submission.

Apple's current version form requires a review username and password while
Sign-in required is selected. The app has account-based features and no fully
featured offline demo mode. Do not uncheck the requirement or enter placeholder
credentials to bypass validation.

Approved review-only workflow alongside provider-first customer signup:

1. Provision one distinctly named Ari App Review identity using a company-domain
   QA address, confirmed through the server Admin API without sending mail.
2. Give it normal user privileges, supported US/USD setup and the same free-app
   behavior as customers. No admin role, access to other accounts or payment bypass.
3. Generate a unique random password privately. Keep it outsideGit under
   D:/Codex/Secrets/Ari; never reuse a personal Google/Apple password or publish it.
4. Add clearly fictional, account-owned current/prior-month transactions, budget
   and goal examples. Label sample descriptions. Do not copy real user records.
5. Exercise login and report navigation before supplying credentials privately
   in App Store Connect's App Review Information fields. Explain the demo identity
   in review notes. Keep the public Supabase provider-only signup hook enabled.
6. Recheck access before submission. If reviewers delete the account while testing
   account deletion, renew the isolated review identity and update credentials for
   another review cycle. Do not restore deleted customer accounts.

No SMTP provider or public email signup is needed for this workflow. An approved
review account is a separate administrative fixture, not a change to customer
registration. The owner selected this exception. Current blockers are private password entry,
native acceptance and the production contract upgrade described in backendPR36;
do not submit or claim the review account fully accepted before those pass.

References checked December3:

- [Apple complete review requirements](https://developer.apple.com/help/app-review/before-submitting-for-review/complete-review/)
- [App Review Guidelines 2.1](https://developer.apple.com/app-store/review/guidelines/)
