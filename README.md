# AccessTap

CSCI 4800 Human-Computer Interaction · Group 10 · Milestone 5: Final Prototype
Team: Yogesh Karthikeyan, Rishal Charles, Falih Faizal, Colton Helms, Alex Butticaz

**Live prototype:** https://accesstap.vercel.app (open `/demo` on a laptop or desktop, with sound on)

## What it is

Self-service kiosks assume everyone can see the screen and touch it precisely. People who are blind or have low vision end up asking staff for help, waiting longer, and reading private details (birthday, insurance, card numbers) out loud.

AccessTap is a mobile app plus a kiosk standard. The user sets up their accessibility settings and personal details once on their phone. At **any store's kiosk** (restaurant, grocery self-checkout, clinic, ATM...) they tap their phone, or a physical AccessTap card, on the reader:

- The kiosk instantly switches to their settings: voice guidance, text size, high contrast, captions, language, extra time.
- If the kiosk needs personal details, the phone asks first and the user approves exactly which ones. A card tap uses sharing rules the user set in advance.
- Sensitive values are masked on screen and spoken only as "ending in 0937".
- When they finish, the kiosk resets for the next customer and the phone keeps a record of what each store received.

## How to use the prototype

| Page | What it is |
|---|---|
| `/` | Overview and task list |
| `/demo` | **Main prototype.** Phone on the left, kiosk on the right, with a kiosk picker and a task guide |
| `/phone` | Phone app only (fills the screen on a real phone) |
| `/kiosk` | Kiosk only, with a station code to pair with a real phone |

### Task flows

1. **Set up accessibility settings (phone).** Finish onboarding and add the card to Wallet. Wallet → "Change accessibility settings" → pick Extra large text, Voice guidance, High contrast, try the voice sample → Save changes.
2. **Use any store's kiosk with your settings.** Pick BurgerHub, tap "Tap to a kiosk" on the phone (or double-click the phone frame's side button, like Apple Pay, from any screen), approve name + allergies on the phone, order (instant "Added" feedback, allergy warning, duplicate-item check), pay. Then pick FreshMart and tap again: same settings, different store, no setup.
3. **Private check-in without saying anything out loud.** Pick Riverside Clinic, tap, approve name / birthday / insurance / phone (try "Always allow"), confirm the masked details, check in. Open Activity on the phone to see every visit and exactly what was shared.
4. **Bonus: physical card at an ATM.** Pick Peach State Bank and click the reader under the kiosk screen. The same profile loads, the phone shows a "card used" alert, and PIN digits are never spoken.

"Reset demo" restores the demo profile (Robert Hayes, 68, low vision) and clears activity.

### Two real devices

Open `/kiosk` on a laptop and note the station code. Open `/phone` on a phone, finish setup, then Settings → Demo tools → enter the code. Tapping on the phone now drives the laptop kiosk.

## Changes from lo-fi testing (Milestone 4)

| Issue found | Severity | Fix in this prototype |
|---|---|---|
| Unsure what to do next | 3 | Every kiosk screen has "Step X of Y", a 👉 instruction line, one big primary button, and Help / Cancel. Voice guidance reads the next step. |
| Wanted reassurance after each step | 2 | Confirmation after every action: toast after saving on the phone, chime + "Connected" after a tap, "✓ Added" on each item, a final confirmation on both the kiosk and the phone. |
| Unclear that phone and card load the same profile | 2 | Stated on onboarding ("Phone or card. Same profile."), on the Wallet screen, and on every kiosk's welcome screen. |

Also from earlier research: instant tap feedback and duplicate checks (Jordan), settings that apply only to that person's visit so other customers aren't slowed down (Kristi), and fewer screens (Maria).

## How it's built

- **Next.js 16 + React 19 + TypeScript + Tailwind CSS 4**, hosted on **Vercel**.
- **Backend:** Next.js route handlers in `src/app/api`, storing data in **Upstash Redis** (falls back to in-memory storage locally if no Redis env vars are set).
- The card and the phone hold only a **token**. The kiosk sends the token to the backend and receives the user's settings, plus only the personal fields the user approved.
- Phone and kiosk are separate components that only talk through the API, the same way two real devices would.
- Voice uses the browser's built-in speech synthesis; sounds use Web Audio; vibration uses the Vibration API where supported.

| Endpoint | Purpose |
|---|---|
| `POST /api/profile`, `GET/PUT /api/profile/[token]` | Create / read / update a profile |
| `POST /api/station/[station]` | A kiosk screen registers which store it is showing |
| `POST /api/tap` | Phone or card tapped: starts a session, returns what the kiosk is requesting |
| `POST /api/session/[station]/approve` | The phone answers the share request (once / always / deny) |
| `GET /api/session/[station]` | Kiosk and phone poll for session state |
| `POST /api/session/[station]/complete` | Kiosk finished its task; logs a visit |
| `DELETE /api/session/[station]` | Cancel or time out |
| `GET /api/visits/[token]` | Activity history |
| `POST /api/reset` | Restore the demo profile |

### Run locally

```bash
npm install
npm run dev
```

Then open http://localhost:3000/demo. No database setup is needed locally.

## Limitations

- **Side-button shortcut is simulated.** Double-clicking the side button on the drawn iPhone (or double-tapping the card on the Wallet tab) opens the AccessTap pass with a Face ID check, like Apple Pay. A real app would register the pass with Apple Wallet for this.
- **NFC and Apple Wallet are simulated.** A website can't use a phone's NFC chip or add a real Wallet pass, so "Tap to a kiosk" uses a hold-near-reader animation and the card tap is a button on the kiosk's reader.
- **Demo data only.** Every new visitor gets a copy of the made-up "Robert Hayes" profile. There is no login, and the token is the only credential.
- **Simulated store tasks.** Menus, scanned items, appointments, payments and ATM balances are hard-coded. No money moves; any 4-digit PIN works.
- **Voice depends on the browser.** Speech sounds different per device, and some browsers only speak after you've clicked the page once.
- **Languages:** kiosk screens support English and Spanish; the phone app is English only.
- **Polling, not push.** The phone and kiosk check for updates about once a second, so there can be a short delay.
- Profiles expire after 30 days of inactivity.
