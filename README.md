# AccessTap: Final Prototype README

**Course:** CSCI 4800 Human-Computer Interaction · Milestone 5: Final Prototype
**Team (Group 10):** Yogesh Karthikeyan, Rishal Charles, Falih Faizal, Colton Helms, Alex Butticaz

## Links

| What | Link |
|---|---|
| **Interactive prototype (start here)** | https://accesstap.vercel.app/demo |
| Project overview page | https://accesstap.vercel.app |
| Source files | https://github.com/falihfaizal95/accesstap |

Both links are public. No account, sign-in, download or access request is needed.

## 1. What AccessTap is

Self-service kiosks assume everyone can see the screen and touch it precisely. People who are blind or have low vision end up asking staff for help, waiting longer, and saying private details (birthday, insurance, card numbers) out loud.

AccessTap is a phone app that works with any store's kiosk: restaurants, grocery self-checkout, clinics, ATMs. The user sets up their accessibility settings and personal details once. At a kiosk they tap their phone, or a physical AccessTap card, on the reader, the same way they would pay with Apple Pay:

- The kiosk switches to their settings: voice guidance, text size, high contrast, captions, language and extra time.
- If the kiosk needs personal details, the phone asks first and the user picks exactly what to share.
- Sensitive numbers are masked on screen and read aloud only as "ending in 0937".
- When they finish, the kiosk goes back to normal for the next customer, and the phone keeps a record of what each store received.

## 2. Tool it runs with

The prototype is a **web app that runs in a browser**. There is nothing to install.

- **To use it:** a laptop or desktop with a current Chrome, Safari or Edge, and sound turned on. (Firefox works, but its voices are weaker.)
- **Built with:** Next.js 16, React 19, TypeScript and Tailwind CSS. We chose code over Figma so the prototype has real behavior: spoken voice guidance, a working backend, and two screens (phone and kiosk) that talk to each other like real devices.
- **Hosted on:** Vercel.
- **Backend:** a small API inside the same app, with data stored in Upstash Redis. The phone and the card carry only a token. The kiosk sends the token to the backend and gets back the user's settings, plus only the personal details the user approved.

## 3. Operating instructions

### Getting started

1. Open **https://accesstap.vercel.app/demo** on a laptop or desktop. Make the browser window as large as you can and turn sound on.
2. The screen shows **your phone** on the left and **a store's kiosk** on the right.
3. Use the buttons along the top (**BurgerHub, FreshMart, Riverside Clinic, Peach State Bank**) to choose which kiosk you're standing in front of.
4. Click **Show task guide** at any time for the steps below.
5. On the phone, go through the 4 setup screens, then tap **Add to Wallet** and **Start using AccessTap**. This creates a demo profile for "Robert Hayes, 68, low vision". All of its data is made up.

### Two ways to tap a kiosk

- On the phone's Wallet tab, tap **Tap to a kiosk**.
- Or, from any screen in the app, **double-click the side button** on the right edge of the drawn iPhone. The AccessTap card pulls up the way Apple Pay does: a Face ID check, then "Hold Near Reader". Double-tapping the card on the Wallet tab does the same thing.

### Task 1: Set up your accessibility settings (phone)

1. On the Wallet tab, tap **Change accessibility settings**.
2. Choose **Extra large** text and turn on **Voice guidance** and **High contrast**. Tap **Play voice sample** to hear the voice. The preview box updates as you go.
3. Tap **Save changes**. A confirmation appears at the bottom.

### Task 2: Use any store's kiosk with your settings

1. Choose **BurgerHub**, then tap the kiosk with the phone (either way above).
2. The kiosk says "Phone connected" and switches to your settings.
3. A request appears on the phone: BurgerHub wants your name and allergies. Tap **Share this time**.
4. On the kiosk, tap **Start my order**. Add items and notice:
   - the instant "✓ Added" feedback
   - the warning on the peanut dish (Robert is allergic)
   - the "Add another?" check if you tap the same item twice
5. Tap **Review order**, then **Pay**, then **Pay now**. The kiosk and the phone both confirm.
6. Choose **FreshMart** and tap again. Your settings apply right away at a different store, with no setup. Scan a few items and pay.

### Task 3: Private check-in without saying anything out loud

1. Choose **Riverside Clinic** and tap the kiosk.
2. On the phone, approve name, birthday, insurance and phone. Try **Always allow** so this clinic won't ask again.
3. On the kiosk, confirm the appointment and your details. Insurance and phone numbers are masked; tap any row to hear it read aloud. Tap **Check in**.
4. Open the **Activity** tab on the phone. It lists every store visited and exactly what each one received.

### Bonus: Physical card at an ATM

1. Choose **Peach State Bank**.
2. Click the **"Tap phone or card here"** reader under the kiosk screen. This simulates tapping the physical AccessTap card.
3. The same profile loads, and the phone shows a "card used" alert.
4. Withdraw cash. Any 4 digits work as the PIN, and the voice never reads the digits.

### Other controls

- **Reset demo** (top right): restores the demo profile and clears activity.
- **Cancel** and **Help** appear on every kiosk screen.
- **Kiosk timeout:** a kiosk left alone asks "Are you still there?" and then resets. With Extra time on, it waits much longer.
- **Two real devices:** open https://accesstap.vercel.app/kiosk on a laptop and note the station code at the top. Open https://accesstap.vercel.app/phone on a phone, finish setup, then go to **Settings → Demo tools**, enter the code and tap **Connect to this station**. Tapping on the phone now controls the laptop kiosk.

### Running the source code locally (optional)

Requires Node.js 20 or newer.

```bash
npm install
npm run dev
```

Then open http://localhost:3000/demo. No database setup is needed; without Redis credentials the app stores data in memory.

## 4. Changes from our lo-fi prototype testing (Milestone 4)

| Problem found in testing | Severity (0–4) | How the final prototype fixes it |
|---|---|---|
| Users were unsure what to do next | 3 | Every kiosk screen shows "Step X of Y", a 👉 line saying what to do, one large main button, and Help and Cancel. Voice guidance reads the next step aloud. |
| Users wanted reassurance after each step | 2 | A confirmation after every action: a message after saving on the phone, a chime and "Connected" after a tap, "✓ Added" on each item, and a final confirmation on both the kiosk and the phone. |
| It wasn't clear that the phone and the card load the same profile | 2 | Stated during setup ("Phone or card. Same profile."), on the Wallet tab, and on every kiosk's welcome screen. |

We also added ideas from earlier research:
- **Jordan:** instant tap feedback and a duplicate-item check.
- **Kristi:** settings apply only to that person's visit, so other customers aren't slowed down.
- **Maria:** fewer screens per task.

## 5. Limitations of the current implementation

- **NFC tapping and Apple Wallet are simulated.** A website can't use a phone's NFC chip or add a real Wallet pass. "Tap to a kiosk" plays a hold-near-reader animation, and the physical card tap is a button under the kiosk screen.
- **The side-button double-click is simulated.** Real iPhones don't let websites use the side button, so the prototype draws one on the phone frame. A real app would register its pass with Apple Wallet to get this shortcut.
- **Face ID is simulated.** It shows the check but doesn't scan a face.
- **Demo data only.** Every visitor gets a copy of the made-up Robert Hayes profile. There is no real login; the card token is the only credential. Don't enter real personal information.
- **Store tasks are hard-coded.** Menus, scanned items, appointments, payments and ATM balances are fake. No money moves, and any 4-digit PIN works.
- **Four example stores.** The kiosk system is built so a new store is just a small configuration, but only BurgerHub, FreshMart, Riverside Clinic and Peach State Bank are included.
- **Voice depends on the browser.** It sounds different on each computer, and some browsers stay silent until you've clicked the page once.
- **Languages.** Kiosk screens support English and Spanish. The phone app is English only.
- **Updates can lag.** The phone and kiosk check for changes about once a second, so there can be a brief delay.
- **Screen size.** The demo is designed for a laptop or desktop. On a phone, use `/phone` for the phone app.
- **Data expiry.** Demo profiles are deleted after 30 days of no use.

## Code map

| Path | What's there |
|---|---|
| `src/app/demo` | Split-screen demo page |
| `src/app/phone`, `src/app/kiosk` | Phone-only and kiosk-only pages |
| `src/components/phone` | Phone app screens |
| `src/components/kiosk` | Shared kiosk system and the four store tasks |
| `src/app/api` | Backend API routes |
| `src/lib` | Data types, store setup, database and server logic |
