# AccessTap: Milestone 5 Build Plan

## 1. What we are building

A mobile app prototype (iPhone style) plus a simulated kiosk, backed by a small API.

- **Phone app:** the user sets up their profile and accessibility settings once, adds an AccessTap card to "Wallet", and taps their phone at kiosks.
- **Kiosk:** AccessTap works with **any self-service kiosk at any store**: restaurants, grocery self-checkout, pharmacies, clinics, ATMs, airports, movie theaters, parking, transit. Every kiosk speaks the same AccessTap protocol. When a phone or card is tapped, the kiosk applies the user's accessibility settings (these work everywhere) and asks for only the personal details its task needs; the user approves what is shared.
- **Backend:** stores profiles. The card/phone carries only a token; the kiosk trades the token for the profile. Losing the phone or card exposes nothing.

### How it maps to the assignment

| Requirement | How we meet it |
|---|---|
| High-fidelity, interactive | Real clickable app, iPhone look (iOS fonts, controls, safe areas) |
| At least 3 complete task flows | Flows 1-3 below (plus optional flow 4) |
| Uses lo-fi test feedback | Section 7 |
| Opens without access requests | Public Vercel link, public GitHub repo |
| README with tool, how to run, limitations | `README.md` (phase 6) |
| Video under 10 min | Script outline in section 9 |

## 2. Stack

| Part | Choice | Why |
|---|---|---|
| Framework | Next.js (App Router) + TypeScript | App and API routes in one project, one deploy |
| Styling | Tailwind CSS | Fast, consistent iOS-like styling |
| Database | Upstash Redis (free, via Vercel Marketplace) | Simple key-value store fits "token -> profile" |
| Local dev fallback | In-memory store | Runs with no setup if Redis keys are missing |
| Hosting | Vercel | One public link for graders |
| Audio / haptics | Browser `speechSynthesis` and `navigator.vibrate` | Screen-reader-style voice for blind users, no libraries |
| Repo | github.com/falihfaizal95/accesstap | Already created |

## 3. Architecture

```
 Phone app (/phone)                 Backend (/api)               Kiosk (/kiosk/[id])
 ─────────────────                  ──────────────               ───────────────────
 Profile + settings  ──save──▶  profiles[token]
 "Tap to kiosk"      ──tap───▶  sessions[kioskId] = token
                                                    ◀──poll────  "anyone tapped me?"
                                profile (minus SSN) ───────────▶ apply settings, autofill
 confirmation  ◀──── checkins[token] ◀──────────────────confirm─ user confirms check-in
```

- **One generic kiosk engine, many kiosk types.** Each kiosk is defined by a small config, not custom code:
  ```ts
  KioskConfig {
    id: "burgerhub-03", type: "restaurant", place: "BurgerHub, Athens GA"
    brandColor, icon
    requests: ["name", "dietary"]   // personal fields this kiosk may ask for
    steps: [...]                     // the screens for its task (order, pay, confirm)
  }
  ```
  Adding a new store = adding a config. The tap, settings, sharing and confirmation logic is shared by all of them.
- **Two layers of data on every tap:**
  1. **Accessibility settings** (voice, text size, contrast, language, extra time): applied at every kiosk automatically. Nothing private.
  2. **Personal details** (name, DOB, insurance, loyalty number, address...): only the fields that kiosk requests, and only after the user approves on their phone ("BurgerHub wants your name for the order. Allow once / Always for this store / Deny"). Defaults can be set per kiosk type.
- The phone and the kiosk are separate pages, so the demo works two ways:
  - **Split screen** (`/demo`): phone on the left, kiosk on the right, one browser window. Best for the video.
  - **Two devices:** open `/phone` on a real iPhone and `/kiosk/clinic-01` on a laptop. Tapping on the phone updates the laptop within about a second.
- Real NFC / Apple Wallet is not possible from a website, so the tap is simulated (hold-to-tap animation + haptic + chime). A physical card is simulated with a "Tap card" button on the kiosk.

## 4. Data model (demo data only, no real personal info)

```ts
Profile {
  token: string            // what the card/phone carries, e.g. "at_7f3k..."
  name, dob, phone, address
  insurance: { provider, memberId, groupId }
  emergencyContact: { name, phone }
  prefs: {
    voiceGuidance: boolean       // kiosk reads everything aloud
    speechRate: 0.75 | 1 | 1.25
    textSize: "default" | "large" | "xlarge"
    highContrast: boolean
    language: "en" | "es" | "hi" | ...
    extraTime: boolean           // longer timeouts
    hapticConfirm: boolean       // phone buzzes on each confirmed step
  }
  dietary, loyaltyCards: { store, number }[], travelDocs (masked)
  shareRules: {                     // per kiosk type, user editable
    restaurant: ["name", "dietary"],
    clinic: ["name", "dob", "insurance"],
    ...
  }
  trustedStores: string[]           // "Always allow" choices
}

Visit { id, token, kioskId, kioskType, place, time, fieldsShared[], summary }
// summary e.g. "Ordered 1 cheeseburger, $8.49" or "Checked in for 2:30 PM appointment"
```

Seed profile: "Robert Hayes", 68, low vision (matches our M1 persona: a working grandfather who is visually impaired).

## 5. API endpoints

| Method | Route | Used by | Does |
|---|---|---|---|
| POST | `/api/profile` | phone | Create profile, returns token |
| GET | `/api/profile/[token]` | phone | Load own profile |
| PUT | `/api/profile/[token]` | phone | Update info / preferences |
| GET | `/api/kiosks` | demo, phone | List kiosk configs (for the kiosk picker / "nearby" list) |
| POST | `/api/tap` | phone, kiosk card button | `{ kioskId, token }`: start a session; returns which fields the kiosk is requesting |
| POST | `/api/session/[kioskId]/approve` | phone | User approves/denies the requested fields |
| GET | `/api/kiosk/[kioskId]/session` | kiosk (polls) | Returns settings right away, and approved personal fields once approved |
| POST | `/api/kiosk/[kioskId]/complete` | kiosk | Task finished (order, check-in, withdrawal...), logs a Visit, ends session |
| DELETE | `/api/kiosk/[kioskId]/session` | kiosk | Cancel / walk away / timeout; kiosk resets to default for the next person |
| GET | `/api/visits/[token]` | phone | Activity history across all stores |
| POST | `/api/reset` | demo | Restore seed data before recording |

The kiosk only receives fields the user chose to share; SSN-style data is never sent, only masked.

## 6. Screens

### Phone app (iPhone frame)
1. **Welcome / onboarding** (3 short cards): what AccessTap does, privacy promise, "your phone and your card load the same profile" (M4 fix).
2. **Home**: the AccessTap Wallet card, a big "Tap to Kiosk" button, recent activity across stores.
3. **Tap screen**: "Hold near the kiosk reader" with animation, then "Connected to BurgerHub" with checkmark + haptic.
4. **Share request sheet**: "BurgerHub wants: Name, Dietary needs" with Allow once / Always for this store / Deny. Spoken aloud with voice guidance on. Settings-only kiosks skip this.
5. **Profile**: personal info, insurance, loyalty cards, dietary needs, emergency contact (edit + save).
6. **Accessibility settings**: voice guidance, speech rate (with preview), text size (live preview), high contrast, language, extra time, haptics.
7. **Sharing rules**: default fields per kiosk type (Restaurant, Grocery, Pharmacy/Clinic, Bank/ATM, Travel, Other) and trusted stores.
8. **Activity**: past visits at every store with what was shared.
9. **Confirmation toasts/sheets** after every save (M4 fix).

### Kiosk (generic engine, store-branded)
Shared screens every kiosk uses:
1. **Idle / welcome** (store's branding): "Tap your phone or AccessTap card here", short line that both work the same (M4 fix), plus the normal start button for everyone else.
2. **Loading**: "Card read. Loading your settings..." (spoken).
3. **Settings applied**: "Hi Robert. Large text and voice guidance are on." Spoken. Waits for phone approval if personal fields were requested.
4. **Task steps** (from the kiosk's config).
5. **Review + confirm**: everything read aloud, sensitive values masked, big Confirm / Edit.
6. **Done**: spoken confirmation; phone buzzes and shows the same message; kiosk resets to default for the next customer.

Kiosk types in the prototype (picked from a "kiosk picker" on `/demo`):

| Kiosk | Store example | Task steps | Requests |
|---|---|---|---|
| Restaurant ordering | BurgerHub | Pick items (instant "Added" feedback, duplicate check), cart, pay | name, dietary |
| Grocery self-checkout | FreshMart | Scan items (spoken + visual "Item added"), loyalty applied, pay | loyalty number |
| Clinic / pharmacy check-in | Riverside Clinic | Review autofilled details, confirm appointment | name, DOB, insurance |
| ATM | Peach State Bank | Choose amount, confirm, take cash | none (settings only; PIN stays on the real keypad) |
| *(stretch)* Airport check-in | SkyWay Air | Find booking, seat, bag tag | name, booking ref |

Every new kiosk type gets accessibility for free, because settings live in the shared engine.

Every kiosk screen has: step indicator ("Step 2 of 4"), one clear primary action, Back, Help, and Cancel (M4 fix: users unsure what to do next).

## 7. Lo-fi testing fixes (from Milestone 4)

| Issue (severity) | Fix in prototype |
|---|---|
| Unsure what to do next (3) | Step indicator, one primary button per screen, plain-language instruction at the top, voice says the next step |
| Wanted reassurance after each step (2) | Confirmation message + chime + haptic after tap, settings applied, save, and check-in |
| Unclear that phone and card load the same profile (2) | Stated on onboarding and on the kiosk welcome screen; both tap methods shown side by side |

Also from M3 research: instant tap feedback and no double taps (Jordan), accessibility without slowing others (Kristi: settings only apply to that session, then the kiosk resets), fewer screens (Maria).

## 8. Task flows for the demo

1. **Set up and adjust accessibility preferences (phone):** open app, change text size to Extra Large, turn on voice guidance, set speech rate, set sharing rules, save, confirmation.
2. **Use any store's kiosk with your settings:** tap phone at the BurgerHub restaurant kiosk, it switches to large text + voice, approve sharing your name on the phone, order with instant spoken feedback, confirm, done. Then walk to FreshMart self-checkout and tap again: same settings, different store, no setup.
3. **Private check-in without saying anything out loud:** tap at Riverside Clinic, approve name/DOB/insurance on the phone, review masked autofilled details, confirm, done. Phone Activity now shows visits at all stores and exactly what each one received.
4. *(Optional)* **Physical card** tap at the ATM, showing the card loads the same profile as the phone.

## 9. Build phases

| Phase | Work | Done when |
|---|---|---|
| 0 | Scaffold Next.js + Tailwind + TS, folder layout, design tokens (colors, type scale) | `npm run dev` shows a blank phone frame and kiosk |
| 1 | Backend: store (Redis + in-memory fallback), seed data, all endpoints | Endpoints work with curl locally |
| 2 | Phone app screens 1-8 wired to API | Flow 1 works end to end |
| 3 | Generic kiosk engine (shared screens, polling, tap handoff, share approval, voice + haptics) | One kiosk config works end to end |
| 3b | Kiosk configs: restaurant, grocery, clinic, ATM (airport if time) | Flows 2 and 3 work end to end |
| 4 | `/demo` split view with kiosk picker, `/api/reset`, accessibility pass (labels, focus order, contrast, reduced motion, 44pt targets) | All 3 flows smooth in one window |
| 5 | Deploy to Vercel, add Upstash Redis, test on a real iPhone + laptop | Public link works from a fresh browser |
| 6 | README (tool, run steps, limitations), push to GitHub | Repo + link ready to submit |
| 7 | Video: script and shot list (you record) | Under 10 minutes |

### Video outline (about 7 min)
1. Pitch (2 min): problem (M1 persona), research highlights (Maria, Jordan, Kristi), the solution, what changed after lo-fi testing.
2. Demo (5 min): flows 1-3 on `/demo`, narrated, with titles for each task.

## 10. Known limitations (go in the README)

- NFC / Apple Wallet tap is simulated; a website cannot use the iPhone NFC chip or add real Wallet passes.
- Demo data only; no real login or encryption beyond token lookup.
- Voice uses the browser's built-in speech, which sounds different per device.
- Kiosk is a web page standing in for real kiosk hardware.

## 11. Decisions needed before building

1. Vercel account: OK to deploy under your account and add a free Upstash Redis store?
2. Kiosk lineup: restaurant, grocery, clinic, ATM (+ airport stretch). Swap any store types?
3. Exact due date (final exam slot), so we can plan around it.
4. Anything from teammates' designs (colors, logo, name styling) we should match?
