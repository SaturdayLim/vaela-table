# Vaela Table: testing checklist (v00.04.00)

Follow this on your own devices. Tick each box. Write a note next to anything that fails.

Everything typed during this test is a test. Nothing here is part of the story.

---

## What you need

| Item | Detail |
|---|---|
| Host device | A laptop or tablet. This plays the DM's Host screen. |
| Player device A | A phone. Signs in as the first player. |
| Player device B | A second phone, or a second browser on the laptop. Signs in as the second player. |
| Watcher (optional) | Any third screen that opens the app without signing in. |
| Player codes | The two six-character inbox codes. |
| App link | https://saturdaylim.github.io/vaela-table/ |
| Host link | https://saturdaylim.github.io/vaela-table/#host |
| Practice turn link | https://saturdaylim.github.io/vaela-table/?test |

Use the **practice turn link** on the player devices for every answer and roll test. Answers there never reach a live turn.

Version check first: the footer on every device must read **DnD Virtual table by Saturday Solutions v00.04.00**. If a device shows an older number, close the app fully and open it again.

---

## 1. Host setup

- [ ] 1.1 On the host device, open the host link. The page title reads **Host**.
- [ ] 1.2 Top right shows a green dot and **Live connection open** within 10 seconds.
- [ ] 1.3 **At the table** lists every player, each marked "Not seen since this screen opened".
- [ ] 1.4 The count line reads "0 of 2 players here". The host screen does not count itself as a watcher.
- [ ] 1.5 **Invite players** shows a QR code, the app link, **Copy link**, and **Share** (Share appears on phones and tablets only).
- [ ] 1.6 Press **Copy link**. "Link copied." appears. Paste it somewhere: it is the app link ending in `#table`.
- [ ] 1.7 Tap the **Host** heading. A tip explains the screen. Tap anywhere else: it closes.
- [ ] 1.8 The bottom tab bar (phone) and top bar (wide screen) have **no** Host button. Host is reached by its link only.

---

## 2. Players join from separate devices

- [ ] 2.1 On device A, scan the QR code from the host screen. The app opens.
- [ ] 2.2 Device A: go to **Inbox**, tap the first player's card, type the code. The inbox opens.
- [ ] 2.3 Within 5 seconds the host screen shows the first player with a green dot and "Here now (phone)".
- [ ] 2.4 On device B, open the app link, sign in as the second player.
- [ ] 2.5 Host now reads "2 of 2 players here".
- [ ] 2.6 Open the app on the watcher screen without signing in. Host adds "1 screen watching without signing in".
- [ ] 2.7 Type a wrong code on any card. The boxes stay, a message says the code does not match, nothing opens.

---

## 3. Sync during a turn

Use the practice turn link on both player devices for this section.

- [ ] 3.1 Both players see the practice turn, a **Your move** box and a roll box for each check.
- [ ] 3.2 Device A: type a test answer, fill its roll, press **Send answer**. "Sent at ..." appears.
- [ ] 3.3 Device B shows device A's answer and A's light turns on, within 5 seconds.
- [ ] 3.4 Device B: press **Send answer** with a roll box empty. A popup on that box asks for the result. Nothing sends.
- [ ] 3.5 Device B: press **Roll for me** on its roll box, then send. Both devices list both answers, first sender first.
- [ ] 3.6 Device A: change the answer and send again. It replaces the old one and keeps first place.
- [ ] 3.7 Private chat: device A sends a private message. Device B never shows it.
- [ ] 3.8 Press **Leave the practice turn** on each player device. The live table returns.

The host screen follows the **live** turn, not the practice one. To see answers arrive on the host screen, run 3.9 only during a real turn:

- [ ] 3.9 (Live turn only) A player sends an answer. Host **This turn** shows it within 5 seconds, "1 of 2 answered", and that player's row reads "Answered" with the time.

---

## 4. Ending the session (live turn only)

- [ ] 4.1 A player taps **End the session**. Host shows "End of session asked. Waiting for 1 more to agree." Rows read "Asked to end" and "Deciding".
- [ ] 4.2 The other player taps **Keep playing**. The request clears on every screen.
- [ ] 4.3 Ask again, the other player taps **Agree**. Host reads "Everyone agreed to end the session".

---

## 5. Per-character Codex unlocks

- [ ] 5.1 Device A: open **Inbox**, then the **Codex** tab. It lists only the pages this character knows.
- [ ] 5.2 Device B: open its Codex. Its list differs where the two characters' knowledge differs.
- [ ] 5.3 A link to a page the character does not know shows as plain words, not a link.
- [ ] 5.4 Type a wrong discovery code (try `TEST99`). It reads "That code opens nothing." Nothing unlocks.
- [ ] 5.5 (Optional) Type a real discovery code on device A. The page opens on A only; device B still lacks it. Careful: this tells the DM, and the page stays unlocked for that character for real. Skip it unless you mean to unlock it.
- [ ] 5.6 New pages carry a "New" mark until the Codex tab is opened.

---

## 6. Disconnect and rejoin

- [ ] 6.1 Lock device A's screen for 2 minutes. Host shows A as "Away since ..." within 2 minutes.
- [ ] 6.2 Unlock device A and open the app. Host shows A "Here now" again within 5 seconds.
- [ ] 6.3 Turn on airplane mode on device B. Within 2 minutes host shows B away.
- [ ] 6.4 Device B, still offline: the app shows the last loaded table and **Check now** says it cannot load.
- [ ] 6.5 Turn airplane mode off. Device B reconnects by itself, and any answer sent meanwhile on A shows up.
- [ ] 6.6 Turn off Wi-Fi on the host device for 30 seconds. The status reads "Connection lost" or "Connecting". Turn it on: it returns to "Live connection open" and the rows refill.
- [ ] 6.7 Close the app on device A completely. Host shows A away within 10 seconds.
- [ ] 6.8 On host, press **Check who is here**. Every open device answers within 3 seconds.

---

## 7. Several players on one device

- [ ] 7.1 On device B, open Inbox, press **Switch player**, sign in as the first player too.
- [ ] 7.2 Host shows the first player on 2 screens.
- [ ] 7.3 Press **Lock inbox** on device B. That player's code is forgotten on B. Host updates within 5 seconds.
- [ ] 7.4 Two browser tabs on one laptop, each signed in as a different player, act as two separate players.

---

## 8. Mobile

- [ ] 8.1 Install the app to a phone home screen (Share, Add to Home Screen on iPhone; Install app on Android). It opens full screen.
- [ ] 8.2 No page scrolls sideways on a phone, including Host.
- [ ] 8.3 The header never covers a page title. The tab bar never covers a button you need.
- [ ] 8.4 Typing a roll opens a number keypad.
- [ ] 8.5 Rotate the phone and back. Nothing breaks.
- [ ] 8.6 The opening book plays on a fresh launch and skips with a tap.

---

## 9. Accessibility

- [ ] 9.1 Text size: tap **Aa**, slide to the largest. Every page still fits, nothing overlaps, including Host.
- [ ] 9.2 Dark mode: switch with the sun and moon. Host rows, dots and the QR code stay readable. The QR still scans.
- [ ] 9.3 Turn on reduced motion on the device. Pages change instantly, the book does not animate.
- [ ] 9.4 Keyboard only (laptop): Tab reaches every button on Host, Table and Inbox, with a visible focus ring.
- [ ] 9.5 Screen reader (VoiceOver or TalkBack), on Host: it reads the connection status, each player row and the QR code's label.
- [ ] 9.6 Every button is easy to hit with a thumb (at least the size of a fingertip).

---

## 10. Version history

- [ ] 10.1 Tap the version number in the footer. Version history opens with **v00.04.00** on top.
- [ ] 10.2 Tap outside it, or **Close**. It closes.

---

## Report back

| Section | Pass | Fail | Notes |
|---|---|---|---|
| 1. Host setup | | | |
| 2. Join | | | |
| 3. Sync | | | |
| 4. End session | | | |
| 5. Codex | | | |
| 6. Disconnect | | | |
| 7. One device, several players | | | |
| 8. Mobile | | | |
| 9. Accessibility | | | |
| 10. Version history | | | |

Send the failing step numbers and what you saw. A screenshot helps.
