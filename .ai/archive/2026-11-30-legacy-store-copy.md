# Archived store copy — not approved for publication

# Ari — Play Console Store Listing

**v1.0.0 launch copy. Reviewed for Play Store compliance: no "lending/loan/EMI/NBFC/investment-advice" language.**

---

## App details

| Field | Value | Notes |
|---|---|---|
| App name | `Ari — AI Money Coach` | 21 chars (Play limit: 30) |
| Default language | `English (United States)` | Add Hindi in v1.1 |
| App or game | App | |
| Free or paid | Free | Premium gated off in v1 |
| Category | Finance | Subcategory: Personal Finance |
| Tags | budget, expense tracker, money manager, savings tracker, tax calculator | Up to 5 |
| Email | PRIVATE_TEST_ACCOUNT_IN_LOCAL_RECEIPT | Public contact |
| Phone | (optional) | Skip for v1 |
| Website | https://web-production-7c65f.up.railway.app | Custom domain v1.1 |
| Privacy Policy URL | https://web-production-7c65f.up.railway.app/privacy | DPDP-compliant, live |

---

## Short description (80 chars max)

```
AI-powered personal finance with smart budgets, savings goals and spending insights
```
*(79 chars, fits exactly)*

---

## Full description (4000 chars max)

```
Take control of your money with Ari — an AI-powered personal finance app built for India.

Ari helps you understand where your money goes, plan smarter budgets, and build savings habits that actually stick. Designed for salaried professionals and freelancers, Ari combines simple expense tracking with an intelligent AI coach (Tomo) that answers your money questions in plain English.

✦ TRACK EXPENSES IN SECONDS
• Voice input — just say "spent 350 on groceries" and Ari logs it
• Smart merchant detection — Swiggy, Zomato, Uber, Amazon, IRCTC and more recognised automatically
• Custom categories with your own emoji and colour
• Quick-add templates for your most common transactions

✦ MEET TOMO, YOUR AI MONEY COACH
• Ask anything about your spending: "Where can I cut back this month?"
• Personalised insights based on your actual transactions
• Friendly, jargon-free advice in English
• Tomo never recommends specific products — for any product decision, Tomo will point you to a SEBI-registered adviser

✦ BUDGETS THAT WORK
• Set monthly budgets per category
• See your progress at a glance with colour-coded progress bars
• Get gentle nudges when you're approaching a limit
• Roll over unused budget to next month

✦ SAVINGS GOALS
• Create goals for that vacation, new laptop, or emergency fund
• Track contributions over time
• Visual progress to keep you motivated

✦ TAX ESTIMATOR (FY 2025-26)
• Compare Old vs New Regime side-by-side
• Estimate Section 80C, 80D, HRA exemption, home loan interest
• Built with the latest FY 2025-26 slabs
• For estimation only — file with your CA or tax professional

✦ DAILY HEATMAP & WEEKLY BRIEF
• See your spending pattern at a glance
• Weekly summary of where your money went
• Identify spending spikes early

✦ INDIA-FIRST DESIGN
• Indian Rupee (₹) formatting throughout
• UPI deep-link settlement for shared expenses
• Built by an Indian solo founder for Indian users

✦ PRIVATE BY DEFAULT
• Private Mode hides amounts and pauses analytics with one tap
• Sessions encrypted on-device using OS-level secure storage
• Your data stays your data — we never sell to advertisers
• Full data export and account deletion available in Settings

✦ FREE FOREVER (v1)
Ari v1 is completely free — no ads, no paywall, no subscriptions. Premium features may launch in future versions, but core tracking and Tomo AI coaching will always have a free tier.

DPDP COMPLIANT: Ari complies with India's Digital Personal Data Protection Act 2023. Grievance Officer: PRIVATE_TEST_ACCOUNT_IN_LOCAL_RECEIPT.

Note: Ari is a personal finance tracker and AI coaching tool. It does not provide investment, tax, or legal advice. For specific financial decisions, please consult a SEBI-registered investment adviser or qualified Chartered Accountant.
```

*(Approximately 2,500 chars — fits with room to spare)*

---

## What's new (release notes — 500 chars max)

```
Welcome to Ari v1.0.0!

✦ Voice input — log expenses by speaking
✦ Tomo AI money coach answers your finance questions
✦ Smart merchant detection for Indian apps
✦ Tax estimator (FY 2025-26) — compare Old vs New regime
✦ Savings goals, custom budgets, daily heatmap
✦ Private Mode + encrypted on-device storage
✦ Free forever — no ads, no subscription

Found a bug or have feedback? Tap Settings → Send Feedback. We read every message.
```

*(~440 chars)*

---

## Data Safety form answers

When filling out Play Console > Policy > Data Safety, use these answers:

### Data collection summary

| Data | Collected | Shared | Required | Purpose | Encrypted in transit | User can delete |
|---|---|---|---|---|---|---|
| Name | YES | NO | NO | Account management | YES | YES |
| Email | YES | NO | YES | Account management, App functionality | YES | YES |
| Phone | NO | — | — | — | — | — |
| User payment info | NO* | — | — | — | — | — |
| Other financial info (transactions you log) | YES | NO | YES | App functionality | YES | YES |
| Photos | NO | — | — | — | — | — |
| Voice or sound recordings | NO** | — | — | — | — | — |
| Files & docs | NO | — | — | — | — | — |
| App interactions | YES | NO | NO | Analytics | YES | YES |
| Other user-generated content | YES (notes, goals, categories) | NO | NO | App functionality | YES | YES |
| Crash logs | YES | NO | NO | Analytics | YES | YES |
| Diagnostics | YES | NO | NO | Analytics | YES | YES |
| Other app performance data | YES | NO | NO | Analytics | YES | YES |
| Device or other IDs | YES (PostHog anonymous ID) | NO | NO | Analytics | YES | YES |
| Approximate location | NO | — | — | — | — | — |
| Precise location | NO | — | — | — | — | — |

*v1 free, no payment info collected. When paywall flips on (v1.1+): YES, Required, "Account management" purpose.

**Voice is processed on-device by expo-speech-recognition for transcription only. The audio is NOT uploaded or stored. Only the resulting text is sent to our backend if the user confirms.

### Other declarations

- **Follows Play Families Policy**: NO (target audience is 18+)
- **Independently security reviewed**: NO (mark "We have not had our security practices independently reviewed")
- **Data is encrypted in transit**: YES (HTTPS/TLS)
- **Users can request data deletion**: YES (in-app via Settings → Delete Account, or POST `https://web-production-7c65f.up.railway.app/auth/account` with token)

---

## App Content questionnaire

| Question | Answer |
|---|---|
| Target age groups | 18+ |
| Contains ads | NO |
| In-app purchases | NO (v1) — flip when paywall enables |
| Government app | NO |
| Financial features | YES → Personal finance management. We are NOT a regulated NBFC, lender, or investment platform. We do not facilitate transactions or hold funds. |
| News app | NO |
| Health features | NO |

### Content rating (IARC questionnaire)

For Ari (no violence, no sexual content, no gambling, no user-generated public content):

- Violence: None
- Sexual content: None
- Profanity: None
- Drugs/alcohol/tobacco: None
- Gambling: None
- User communication: NO (no chat between users)
- User-generated content: NO (private to each user)
- Personal information sharing: NO
- Digital purchases: NO (v1)
- Location: NO

Expected rating: **Everyone (3+)** or equivalent regional rating.

---

## Required assets — what you still need to design

### App icon
- ✅ Already in `assets/icon.png` — verify it's 512×512 PNG, no alpha, no rounded corners (Play applies the rounding)

### Feature graphic (REQUIRED)
- **Size**: 1024×500 px
- **Format**: PNG or JPG, no transparency
- **Recommended content**: Ari logo + tagline "Personal finance, simplified" + abstract gradient background using brand colours (#0A0A0A → #00C896)
- **Avoid**: localized text (you'll have to redo for every language); device frames; screenshot collages (Play frowns on these)

### Phone screenshots (REQUIRED — minimum 4, maximum 8)
- **Size**: 1080×1920 px (portrait) preferred. Min side 320px, max side 3840px. 16:9 or 9:16 ratio.
- **Format**: PNG or JPG, no alpha
- **Recommended set (8 screenshots in this order)**:
  1. **Dashboard** — show balance card, recent transactions, current month bar chart
  2. **Add transaction with voice input** — show the mic active state with "spent 350 on groceries" text
  3. **Tomo chat** — show a real Tomo response to "Where can I cut back this month?"
  4. **Budgets** — show 4-5 category budget bars with progress
  5. **Savings goals** — show 2 goals with progress rings
  6. **Tax estimator** — show Old vs New regime comparison
  7. **Daily heatmap** — show the calendar heatmap view
  8. **Settings + Privacy Mode toggle** — show the privacy controls

### Optional (but increases conversion)
- **Tablet screenshots**: 7" and 10" — skip for v1 (you set `supportsTablet: false`)
- **Promo video**: 30-120 sec YouTube link — skip for v1

---

## Submission checklist

- [ ] Filled in App name, short description, full description above
- [ ] Uploaded app icon (auto from AAB)
- [ ] Uploaded feature graphic
- [ ] Uploaded 4-8 phone screenshots
- [ ] Pasted Privacy Policy URL
- [ ] Filled Data Safety form per table above
- [ ] Filled App Content questionnaire per table above
- [ ] Filled IARC content rating questionnaire (expect Everyone rating)
- [ ] Set Target audience: 18+
- [ ] Selected category: Finance > Personal Finance
- [ ] Set release name: `1.0.0 (1)` (matches versionCode)
- [ ] Pasted "What's new" release notes
- [ ] Selected countries: India only (for v1)
- [ ] Submitted to Internal Testing track first
- [ ] Walked smoke test path on real device
- [ ] Promoted to Production


# Archived iOS copy

# Ari — iOS App Store Metadata

> Prepared for the v1.3.0 TestFlight candidate. Apple signing must be configured
> before the first iOS production build.

## App Information

| Field | Value |
|-------|-------|
| App Name | Ari |
| Subtitle | Track, budget & save smarter |
| Bundle ID | com.pinegrass.ari |
| Primary Category | Finance |
| Secondary Category | Lifestyle |
| Age Rating | 4+ |

## Keywords (100 chars max)

```
budget,expense,tracker,money,finance,india,savings,spender,account,wealth
```

## Description

**Ari is your personal money coach.** Built for Indian earners, Ari makes tracking every rupee feel effortless — from a quick chai spend to monthly salary splits.

**What you can do:**
- Log expenses and income in seconds with a keypad-first, no-decimal entry flow.
- See what you spent today, this month, and where your money goes with beautiful charts.
- Chat with Tomo, your AI finance coach, for personalized budget tips and saving ideas.
- Set budgets, track savings goals, and estimate Indian taxes (FY 2025–26).
- Stay on top of recurring bills and shared expenses.

**Why Ari?**
- Designed for Indian finance: ₹ formatting, HRA/80C/80D tax logic, and local categories.
- Works offline-first: your entries save instantly and sync when you're back online.
- Private by default: your data is tied to your account and protected by industry-standard security.

Start building better money habits today.

## What's New (v1.3.0)

- Daily, weekly, and monthly visual money reports.
- Helpful check-ins that make it easier to return after time away.
- Invite links and friend-circle milestones.
- Improved coaching, recurring-payment controls, and budget planning.
- Reliability, accessibility, and privacy improvements throughout Ari.

## Support & Marketing URLs

- Support URL: `https://aritomo.in/support`
- Marketing URL: `https://aritomo.in`
- Privacy Policy URL: `https://aritomo.in/privacy`

## Screenshot Requirements

Prepare screenshots for the following device sizes:

1. **iPhone 6.7" Display** (e.g., iPhone 15 Pro Max) — required
2. **iPhone 6.5" Display** (e.g., iPhone 14 Pro Max) — required
3. **iPhone 5.5" Display** (e.g., iPhone 8 Plus) — required
4. **iPad Pro 6th Gen 12.9"** — optional (supportsTablet is false, so not needed)

### Recommended screenshot flow (5 per device)

1. Dashboard — greeting, "Spent today" hero, monthly chart.
2. Add Entry — keypad-first expense logging.
3. Trends — income vs. expenses line chart + category breakdown.
4. Tomo — AI coach chat with a sample question.
5. Budgets / Savings Goals — progress and planning.

### Screenshot specs

- Format: PNG or JPG
- No transparency (JPG preferred)
- No status bar in screenshots (use simulator clean status bar or tools like screenshotwizard)
- Dimensions:
  - 6.7": 1290 × 2796 px
  - 6.5": 1284 × 2778 px
  - 5.5": 1242 × 2208 px

## App Review Information

- **First name / Last name:** *(founder to fill)*
- **Email:** *(founder to fill)*
- **Phone:** *(founder to fill)*
- **Demo account:**
  - Email: `demo@ari.app`
  - Password: `demo123`
- **Notes for reviewer:**
  - The app uses Supabase for authentication and a Flask backend for financial data.
  - Voice input uses the device microphone with user permission.
  - Biometric unlock is optional and uses Face ID / Touch ID with a permission prompt.
  - No in-app purchases are active in v1.0.2 (paywall feature is gated off).

## Privacy Manifest Checklist

Expo SDK 57 generates the base `PrivacyInfo.xcprivacy` during `expo prebuild`. Verify the following required reason APIs are declared:

| API Category | Used By | Required Reason |
|--------------|---------|-----------------|
| NSPrivacyAccessedAPICategoryFileTimestamp | expo-file-system / expo-updates | C617.1 (process info in memory) |
| NSPrivacyAccessedAPICategoryDiskSpace | expo-updates | E174.1 (free disk space) |
| NSPrivacyAccessedAPICategorySystemBootTime | expo-updates | 35F9.1 (measure time) |
| NSPrivacyAccessedAPICategoryUserDefaults | expo-secure-store / AsyncStorage | CA92.1 (user defaults) |

After `npx expo prebuild -p ios`, inspect:
```
ios/Ari/PrivacyInfo.xcprivacy
```
Ensure the file is present and committed before EAS build.

## Build & TestFlight Commands

```bash
# Prebuild iOS project (generates PrivacyInfo.xcprivacy)
npx expo prebuild -p ios

# Run on a local iOS simulator (requires macOS + Xcode)
npx expo run:ios

# Build the App Store-signed binary used by TestFlight
npx eas build --platform ios --profile production

# Submit that binary to App Store Connect / TestFlight
npx eas submit --platform ios --profile internal --latest
```

## HIG Compliance Notes

- Minimum touch target: 44×44 pt across all interactive elements.
- Status bar text remains readable due to safe-area insets and cream/forest contrast.
- Modal presentations use bottom-sheet style with clear dismiss affordances.
- App currently ships the approved light paper theme through `userInterfaceStyle: "light"`.

## First TestFlight blockers

- Configure an Apple distribution certificate and provisioning profiles for
  `com.pinegrass.ari` and `com.pinegrass.ari.share-extension` in EAS.
- Configure an App Store Connect API key (App Manager role recommended).
- Record the Apple Team ID and publish
  `https://aritomo.in/.well-known/apple-app-site-association` for invite links.
- Confirm the App Store Connect privacy answers and reviewer contact details.
