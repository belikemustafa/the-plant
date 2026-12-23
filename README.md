# THE PLANT

A phone-only, 1960s Saul Bass spy-caper bluffing & social-trivia multiplayer party game for **3+ players** powered by **Cloudflare Workers + SQLite Durable Objects WebSockets**.

## How to Play

1. **Create a Room** and share the **QR code**, **invite link**, or **4-letter room code** from the *Studio Pass* ticket (no accounts needed, minimum 3 players).
2. **General Knowledge (*Secret Plant*):** Each round, 1 secretly chosen player adds a 4th fake answer alongside 3 built-in trivia options (1 true + 2 decoys) while everyone else types a camouflage guess so nobody knows whose turn it is. All 4 answers get funky-disguised identically. The Secret Plant sits out voting and scores **+100 pts per fooled agent**; voters earn **+100 pts** for spotting the truth.
3. **About Another Player (*All-In Spotlight*):** Every single player gets 1 spotlight question about them across enabled tones (**General**, **Funny**, **Personal**, **Naughty**). Everyone submits an option, all options are funky-disguised, everyone votes for their favorite (own option locked out), and whoever's answer gets the most votes wins **+100 pts per vote**.

## Tech Stack

- **Frontend:** Vite 6 + React 19 + TypeScript + custom 1960s Saul Bass cut-paper CSS & SVG art
- **Realtime Backend:** Cloudflare Workers + SQLite Durable Objects (`PlantRoom` Hibernatable WebSockets + `alarm()` timers)

## Commands

```bash
npm install
npm test
npm run typecheck
npm run build
npm run deploy
```
