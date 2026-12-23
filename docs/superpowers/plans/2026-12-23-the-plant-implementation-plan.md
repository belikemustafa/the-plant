# THE PLANT Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use `superpowers:subagent-driven-development` (recommended) or `superpowers:executing-plans` to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build and deploy **THE PLANT** — a standalone, phone-only 1960s Saul Bass spy-caper multiplayer bluffing & social-trivia web game on Cloudflare Workers + Durable Objects (`https://the-plant.belikemustafa.workers.dev/`) — and add it as Portal #14 (`]`) on `belikemustafa/dracs-apps`.

**Architecture:** One Cloudflare Worker serves both the Vite/React/TypeScript phone-first SPA (`dist/` via `ASSETS` binding) and room WebSocket traffic routed to a SQLite-backed Hibernatable Durable Object (`PlantRoom`). All gameplay state, round timers (`alarm()`), 12s disconnect grace tracking, and Funky Disguise transforms execute authoritatively on the server, pushing per-player filtered snapshots (`buildSnapshotForPlayer`) so hidden roles and option authors never leak over the wire.

**Tech Stack:** TypeScript 5.8, React 19, Vite 6, Vanilla CSS (custom Saul Bass cut-paper system), `qrcode-generator`, Cloudflare Workers + SQLite Durable Objects (`wrangler` 4), Vitest 3.

**Spec:** `/home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/e5ce9377-438a-47e4-925e-a0c88b04195f/the-plant-design.md`

---

## Global Constraints

- Phone-only vertical viewport (`360px–430px` primary, centered mobile stage on desktop, `100dvh`, `env(safe-area-inset-*)`).
- Saul Bass spy-caper palette only (`#141312` charcoal, `#1F1D1B` deep shadow, `#F3EAD8` parchment, `#E3A638` ochre gold, `#D93829` crimson, `#121110` ink), custom SVG silhouettes & clue icons; zero emojis, zero neon gradients, zero glassmorphism.
- Minimum **3 connected players** to start (`N / 3 MIN`), max **10 players**; 4-char room codes from `ABCDEFGHJKLMNPQRSTUVWXYZ23456789` (no `I/O/0/1`).
- Two modes:
  - **General Knowledge (*Secret Plant*):** 1 true + 2 decoys + 1 secret Plant fake; non-Plant players see a camouflage typing screen; Plant cannot vote (`canVote: false`) and wins `+100 pts` per fooled player; voters earn `+100 pts` for spotting the truth.
  - **About Another Player (*All-In Spotlight*):** Strictly **1 question per active player** in the room across enabled tones (`general`, `funny`, `personal`, `naughty`); everyone submits an option and votes for their favorite (own option locked out); most-voted author(s) win `+100 pts` per vote received.
- Instant deterministic rule-based **Funky Disguise Engine** (5 Saul Bass personas, uniform normalization + cut-paper icon assignment).
- Server privacy contract: `plantPlayerId`, `correctOptionId`, and other players' `authorId` must never appear in WebSocket snapshots before `reveal`.
- Edge cases: 12s disconnect grace window, dynamic Plant/Target reassignment/deferral after >12s offline, below-3-player host pause choice (`KEEP PLAYING` / `END CASE`), late-join read-only Spectator mode until `PLAY AGAIN`.
- Cloudflare Workers defaults: current `compatibility_date`, `observability.enabled: true`, `observability.traces.enabled: true`, run `wrangler types` after configuring bindings.
- Standalone repo `belikemustafa/the-plant`, deployed to `https://the-plant.belikemustafa.workers.dev/`, plus Portal #14 (`]`) added to `belikemustafa/dracs-apps`.

## Review Focus

1. **Wire-level secret leak during `compose` and `vote`:** Deep-inspecting `JSON.stringify(buildSnapshotForPlayer(...))` for Plant, non-Plant, and Spectator must never expose `plantPlayerId`, `correctOptionId`, or `authorId` (pinned in Task 3).
2. **Duplicate or empty compose submissions:** GK rejects Plant text matching the real answer (ignoring case/punctuation/spaces); Spotlight rejects duplicate normalized text from a second player; timeout with no Plant input injects `fallbackDecoy` marked `autoPlanted: true` earning 0 Plant pts (pinned in Task 3).
3. **Forged self-vote & Plant-vote WebSocket frames:** Server rejects votes from the GK Plant and rejects Spotlight votes targeting `option.authorId === voterId` even when triggered directly without UI guards (pinned in Task 3).
4. **Transient phone refresh during `compose` (12s grace window):** If the Secret Plant disconnects while other players finish submitting decoys, the round must stay in `compose` for at least 12s before considering them offline, letting them reconnect and submit (pinned in Task 3).
5. **Below-3-player drop & late-join spectator isolation:** Dropping below 3 connected players (>12s) triggers `underMinPause` with host `KEEP PLAYING` / `END CASE` actions; mid-match late joiners get `spectator: true`, cannot submit/vote, don't alter Spotlight round counts, and auto-promote to active players on `PLAY AGAIN` (pinned in Task 3).

---

## File Structure Map

- `package.json`, `tsconfig.json`, `vite.config.ts`, `wrangler.jsonc` — Build, test, and Cloudflare Workers + Durable Objects config.
- `worker/types.ts` — Protocol messages (`ClientMessage`, `ServerMessage`), internal room state (`InternalRoom`), and per-player filtered `RoomSnapshot`.
- `worker/questions.ts` — Curated banks: 60+ General Knowledge items (`GkQuestion`) and 80+ About-a-Player prompts (`SpotlightPrompt`) tagged `general` | `funny` | `personal` | `naughty`.
- `worker/disguise.ts` — Pure rule-based Funky Disguise Engine (normalization, 5 Saul Bass styles, deterministic icon matching).
- `worker/engine.ts` — Pure authoritative game state machine + `buildSnapshotForPlayer`.
- `worker/room.ts` — `PlantRoom` Hibernatable WebSocket Durable Object + `alarm()` scheduler.
- `worker/index.ts` — Worker HTTP/WS router (`/api/rooms`, `/ws/room/:code`, `ASSETS` fallback).
- `index.html`, `src/main.tsx`, `src/styles/saulbass.css` — Mobile-first entry, fonts (`Anton`/`Barlow Condensed`, `Space Grotesk`, `JetBrains Mono`), Saul Bass cut-paper CSS tokens & animations.
- `src/components/SpyArt.tsx` — 8 custom SVG Saul Bass spy silhouette avatars, ~20 cut-paper clue icons, rubber stamps.
- `src/components/QrCode.tsx` — Client-side SVG QR generator using `qrcode-generator`.
- `src/utils/sound.ts` — Subtle toggleable Web Audio foley (paper click, rubber stamp thud, reveal sting).
- `src/net/roomClient.ts` — Reconnecting WebSocket client + per-room `playerId` localStorage helper.
- `src/components/LandingView.tsx`, `LobbyView.tsx`, `ComposeView.tsx`, `VoteView.tsx`, `RevealView.tsx`, `PodiumView.tsx`, `src/App.tsx` — Phone-first screens matching the 4 approved mobile concepts.
- `tests/questions.test.ts`, `tests/disguise.test.ts`, `tests/engine.test.ts` — Vitest unit & integration suites.
- `belikemustafa/dracs-apps`: `index.html`, `README.md` (and verify `app.js` shortcut `]` → `portal-14`).

---

### Task 1: Project Scaffold, Wrangler Config, Shared Types & Question Banks

**Files:**
- Create: `/home/antigravity/the-plant/package.json`
- Create: `/home/antigravity/the-plant/tsconfig.json`
- Create: `/home/antigravity/the-plant/vite.config.ts`
- Create: `/home/antigravity/the-plant/wrangler.jsonc`
- Create: `/home/antigravity/the-plant/worker/types.ts`
- Create: `/home/antigravity/the-plant/worker/questions.ts`
- Test: `/home/antigravity/the-plant/tests/questions.test.ts`

**Interfaces:**
- Produces in `worker/types.ts`: `RoundMode` (`'gk' | 'spotlight'`), `ToneTag` (`'general' | 'funny' | 'personal' | 'naughty'`), `Phase` (`'lobby' | 'compose' | 'vote' | 'reveal' | 'finished'`), `DisguiseStyleId`, `ClueIconId`, `PlayerRecord`, `RoomSettings`, `RoundState`, `InternalRoom`, `RoomSnapshot`, `ClientMessage`, `ServerMessage`.
- Produces in `worker/questions.ts`: `GK_QUESTIONS: GkQuestion[]` (≥60 items, each with `id`, `prompt`, `correctAnswer`, `decoys: [string, string]`, `fallbackDecoy`), `SPOTLIGHT_PROMPTS: SpotlightPrompt[]` (≥80 items, ≥20 per `ToneTag`, each containing `{PLAYER}`), `SPOTLIGHT_FALLBACKS: string[]`, `ROOM_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'`.

- [ ] **Step 1: Initialize `/home/antigravity/the-plant` with `package.json`, `tsconfig.json`, `vite.config.ts`, `wrangler.jsonc`, and install dependencies**
  - Configure `wrangler.jsonc` with `name: "the-plant"`, `main: "worker/index.ts"`, current `compatibility_date`, `assets: { directory: "./dist", binding: "ASSETS", not_found_handling: "single-page-application" }`, `durable_objects.bindings` (`PLANT_ROOMS` → `PlantRoom`), SQLite `migrations` (`new_sqlite_classes: ["PlantRoom"]`), and `observability: { enabled: true, traces: { enabled: true } }`.
  - Install `react`, `react-dom`, `qrcode-generator`, `vite`, `@vitejs/plugin-react`, `typescript`, `vitest`, `wrangler`, `@cloudflare/workers-types`, `@types/react`, `@types/react-dom`.
- [ ] **Step 2: Create `worker/types.ts` with all protocol, internal state, and snapshot interfaces**
- [ ] **Step 3: Write failing test `tests/questions.test.ts`**
  - Assert `GK_QUESTIONS.length >= 60`, unique `id`s, non-empty `prompt`/`correctAnswer`/`decoys` (length 2)/`fallbackDecoy`, and no duplicate normalized answers within any GK item.
  - Assert `SPOTLIGHT_PROMPTS.length >= 80`, ≥15 prompts in each of `general`, `funny`, `personal`, `naughty`, every prompt includes `{PLAYER}`, and unique `id`s.
  - Assert `ROOM_CODE_ALPHABET` has length 32 and excludes `I`, `O`, `0`, `1`.
- [ ] **Step 4: Run `npx vitest run tests/questions.test.ts` and verify FAIL**
- [ ] **Step 5: Implement `worker/questions.ts` with crisp, witty, phone-readable questions across all categories & tones**
- [ ] **Step 6: Run `npx vitest run tests/questions.test.ts` and verify PASS; run `git init` and commit**

---

### Task 2: Funky Disguise Engine

**Files:**
- Create: `/home/antigravity/the-plant/worker/disguise.ts`
- Test: `/home/antigravity/the-plant/tests/disguise.test.ts`

**Interfaces:**
- Consumes: `DisguiseStyleId`, `ClueIconId` from `worker/types.ts`.
- Produces in `worker/disguise.ts`:
  - `normalizeAnswer(raw: string, preserveNames?: string[]): string`
  - `normalizeForComparison(raw: string): string`
  - `pickClueIcon(text: string, usedIcons: Set<ClueIconId>, seed: number): ClueIconId`
  - `disguiseSinglePreview(raw: string, style: DisguiseStyleId, slotIndex: number, preserveNames?: string[]): { disguisedText: string; iconId: ClueIconId }`
  - `disguiseRoundOptions(items: Array<{ id: string; rawText: string }>, style: DisguiseStyleId, seed: number, preserveNames?: string[]): Array<{ id: string; disguisedText: string; iconId: ClueIconId }>`
  - `DISGUISE_STYLES: readonly DisguiseStyleId[]` (`'spy-rumor' | 'tabloid-leak' | 'deadpan-dossier' | 'noir-whisper' | 'chaos-stamp'`).

- [ ] **Step 1: Write failing tests in `tests/disguise.test.ts`**
  - Normalization strips surrounding quotes, collapses whitespace, strips trailing `.!?`, lowercases leading letter EXCEPT `"I"` and names passed in `preserveNames` (e.g. `"Maya"`), and caps at 90 chars.
  - `disguiseRoundOptions` applies distinct templates from the chosen style to each option, assigns distinct `ClueIconId` values across up to 10 options, and produces identical casing/punctuation cadence for an ALL-CAPS messy user entry (`"  EATS CEREAL WITH OJ!!! "`) and a clean built-in option (`"Brushes teeth in the shower."`).
  - `disguiseSinglePreview` matches the exact formatting produced by `disguiseRoundOptions` for the same style/slot.
- [ ] **Step 2: Run `npx vitest run tests/disguise.test.ts` and verify FAIL**
- [ ] **Step 3: Implement `worker/disguise.ts`**
- [ ] **Step 4: Run `npx vitest run tests/disguise.test.ts` and verify PASS; commit**

---

### Task 3: Authoritative Game Engine & Privacy Filter

**Files:**
- Create: `/home/antigravity/the-plant/worker/engine.ts`
- Test: `/home/antigravity/the-plant/tests/engine.test.ts`

**Interfaces:**
- Consumes: `worker/types.ts`, `worker/questions.ts`, `worker/disguise.ts`.
- Produces in `worker/engine.ts`:
  - `generateRoomCode(rng?: () => number): string`
  - `createEmptyRoom(roomCode: string, now?: number): InternalRoom`
  - `joinRoom(room: InternalRoom, playerId: string, name: string, avatarId: string, now: number): { ok: true } | { ok: false; error: string }`
  - `markDisconnected(room: InternalRoom, playerId: string, now: number): void`
  - `updateSettings(room: InternalRoom, hostId: string, patch: Partial<RoomSettings>): { ok: true } | { ok: false; error: string }`
  - `startMatch(room: InternalRoom, hostId: string, now: number, rng?: () => number): { ok: true } | { ok: false; error: string }`
  - `submitCompose(room: InternalRoom, playerId: string, text: string, now: number, rng?: () => number): { ok: true } | { ok: false; error: string }`
  - `submitVote(room: InternalRoom, playerId: string, optionId: string, now: number): { ok: true } | { ok: false; error: string }`
  - `advanceFromReveal(room: InternalRoom, hostId: string, now: number, rng?: () => number): { ok: true } | { ok: false; error: string }`
  - `handleHostControl(room: InternalRoom, hostId: string, action: 'force_advance' | 'keep_playing' | 'end_case' | 'play_again', now: number, rng?: () => number): { ok: true } | { ok: false; error: string }`
  - `tickRoom(room: InternalRoom, now: number, rng?: () => number): boolean` (evaluates expired alarms, 12s disconnect grace window transitions, and below-3-player pause detection; returns `true` if state mutated)
  - `nextAlarmAt(room: InternalRoom): number | null`
  - `buildSnapshotForPlayer(room: InternalRoom, playerId: string, now: number): RoomSnapshot`

- [ ] **Step 1: Write comprehensive failing tests in `tests/engine.test.ts`** covering:
  - Lobby rejects `startMatch` with <3 players and succeeds at 3+; max 10 players enforced; host transfers on disconnect.
  - **Review Focus #1 (Privacy):** During GK `compose` and `vote`, serialized snapshots for non-Plant and Spectator never contain `plantPlayerId`, `correctOptionId`, or `authorId`; only Plant receives `role: 'plant'` and `canVote: false` + `pokerFace: true`.
  - **Review Focus #2 (Duplicates & timeout):** GK rejects Plant submission matching `correctAnswer` (case/punctuation-insensitive); Spotlight rejects duplicate normalized text; GK compose timeout with no Plant input injects `fallbackDecoy` (`autoPlanted: true`, 0 Plant pts).
  - **Review Focus #3 (Self-vote & Plant-vote blocks):** GK rejects `submitVote` from the Plant; Spotlight rejects `submitVote` for `option.authorId === voterId`.
  - **GK full flow & scoring:** Camouflage submission from non-Plants is accepted & discarded; phase advances only when all eligible players submit; Plant earns `+100 * fooledCount` and wins round if ≥1 fooled; voters earn `+100` for picking truth.
  - **Spotlight full flow & 1-per-player guarantee:** Across a 4-player match with `aboutPlayer` enabled, every single player appears as `targetPlayerId` exactly once; everyone submits & votes (except own); most-voted author(s) earn `+100 * topVotes` (ties award all tied top authors).
  - **Review Focus #4 (12s disconnect grace):** Disconnecting the Plant during `compose` does NOT trigger premature advance at `t+5s` when others submit; after `t+13s` `tickRoom` advances cleanly. Dynamic Plant rotation skips >12s offline players; disconnected Spotlight target defers behind connected targets.
  - **Review Focus #5 (Below-3 pause & late-join spectator):** Dropping to 2 connected players (>12s) sets `underMinPause: true` and supports host `keep_playing` and `end_case`; mid-match `joinRoom` assigns `spectator: true`, blocks submit/vote, excludes from Spotlight queue, and promotes to active player on `play_again`.
- [ ] **Step 2: Run `npx vitest run tests/engine.test.ts` and verify FAIL**
- [ ] **Step 3: Implement `worker/engine.ts`**
- [ ] **Step 4: Run `npx vitest run` and verify all unit tests PASS; commit**

---

### Task 4: Cloudflare Worker Router & Hibernatable `PlantRoom` Durable Object

**Files:**
- Create: `/home/antigravity/the-plant/worker/room.ts`
- Create: `/home/antigravity/the-plant/worker/index.ts`
- Test: `/home/antigravity/the-plant/tests/room-protocol.test.ts`

**Interfaces:**
- Consumes: `worker/engine.ts`, `worker/types.ts`.
- Produces:
  - `PlantRoom` Durable Object class (`fetch`, `webSocketMessage`, `webSocketClose`, `webSocketError`, `alarm`) syncing `nextAlarmAt(room)` to `state.storage.setAlarm()` and broadcasting per-player `buildSnapshotForPlayer` snapshots on every mutation.
  - Default Worker export `fetch(request, env)` handling:
    - `POST /api/rooms` → creates unused 4-char room code, initializes DO, returns `{ roomCode }`.
    - `GET /api/rooms/:code` → forwards summary check to DO (`{ roomCode, playerCount, phase, exists }`).
    - `GET /ws/room/:code` → upgrades WebSocket into `PLANT_ROOMS` DO instance keyed by uppercase room code.
    - Fallback → `env.ASSETS.fetch(request)`.

- [ ] **Step 1: Implement `worker/room.ts` and `worker/index.ts` (including structured JSON logging for room lifecycle events)**
- [ ] **Step 2: Run `npx wrangler types` to generate Worker binding types (`worker-configuration.d.ts`) and verify `npx tsc --noEmit` passes**
- [ ] **Step 3: Write `tests/room-protocol.test.ts` verifying route handling (`POST /api/rooms`, invalid room codes, snapshot JSON serialization contracts) and run `npx vitest run`**
- [ ] **Step 4: Commit**

---

### Task 5: Saul Bass Design System, Custom SVG Art, QR Studio Pass & WebSocket Client

**Files:**
- Create: `/home/antigravity/the-plant/index.html`
- Create: `/home/antigravity/the-plant/src/styles/saulbass.css`
- Create: `/home/antigravity/the-plant/src/components/SpyArt.tsx`
- Create: `/home/antigravity/the-plant/src/components/QrCode.tsx`
- Create: `/home/antigravity/the-plant/src/utils/sound.ts`
- Create: `/home/antigravity/the-plant/src/net/roomClient.ts`

**Interfaces:**
- Produces:
  - `SpyArt.tsx`: `SPY_AVATARS` (8 bespoke Saul Bass cut-paper spy silhouette medallions), `SpyAvatar({ avatarId, size, accent })`, `ClueIcon({ iconId, size })` (~20 crisp cut-paper silhouettes), `RubberStamp({ label, variant })`, `ShhhIcon()`.
  - `QrCode.tsx`: `QrCode({ value, size })` rendering crisp vector `<svg>` QR via `qrcode-generator`.
  - `sound.ts`: `playFoley(kind: 'tap' | 'stamp' | 'alert' | 'win')`, `isMuted()`, `toggleMuted()`.
  - `roomClient.ts`: `RoomClient` class (connects to `/ws/room/:code`, auto-reconnects with backoff, persists per-room `playerId` in `localStorage`, sends typed `ClientMessage`s, emits `RoomSnapshot` + toast errors).

- [ ] **Step 1: Create `index.html` (mobile viewport-fit=cover, `#141312` theme-color, Google Fonts `Anton` + `Barlow Condensed` + `Space Grotesk` + `JetBrains Mono`) and `src/styles/saulbass.css` implementing the exact Saul Bass cut-paper cards, perforated Studio Pass notches, SVG paper grain, rubber-stamp slap keyframes, and thumb-friendly phone layout**
- [ ] **Step 2: Build `src/components/SpyArt.tsx`, `src/components/QrCode.tsx`, `src/utils/sound.ts`, and `src/net/roomClient.ts`**
- [ ] **Step 3: Run `npx tsc --noEmit` and verify clean compile; commit**

---

### Task 6: Phone-First Game Screens & Multi-Player End-to-End Verification

**Files:**
- Create: `/home/antigravity/the-plant/src/components/LandingView.tsx`
- Create: `/home/antigravity/the-plant/src/components/LobbyView.tsx`
- Create: `/home/antigravity/the-plant/src/components/ComposeView.tsx`
- Create: `/home/antigravity/the-plant/src/components/VoteView.tsx`
- Create: `/home/antigravity/the-plant/src/components/RevealView.tsx`
- Create: `/home/antigravity/the-plant/src/components/PodiumView.tsx`
- Create: `/home/antigravity/the-plant/src/App.tsx`
- Create: `/home/antigravity/the-plant/src/main.tsx`

**Interfaces:**
- Consumes: `RoomSnapshot`, `RoomClient`, `SpyArt`, `QrCode`, `disguiseSinglePreview` (shared pure module from `worker/disguise.ts` for exact live Auto-Disguise Preview!).
- Screens match the 4 approved mobile concepts:
  1. `LandingView`: Cut-paper `THE PLANT` title, nickname input, 8-silhouette picker, `CREATE NEW ROOM` (ochre CTA) + `JOIN BY CODE` 4-letter input (auto-focused when `?room=XXXX` is in URL).
  2. `LobbyView`: `THE PLANT` + `N / 3 MIN` pill, perforated *Studio Pass* QR ticket + room code + `COPY INVITE LINK` / native share, spy silhouette player roster, cut-paper `GENERAL KNOWLEDGE` & `ABOUT A PLAYER` toggles, tone chips (`GENERAL` / `FUNNY` / `PERSONAL` / `NAUGHTY`), GK round count selector, `START CASE 01` CTA.
  3. `ComposeView`: Crimson `TOP SECRET — YOU ARE THE PLANT` (GK Plant), Ochre `FIELD CHECK — TYPE A WILD GUESS` (GK Camouflage), or `CASE XX: ABOUT {PLAYER}` + tone stamp (Spotlight), live `AUTO-DISGUISE PREVIEW` card, submission lock-in status (`X / Y LOCKED IN`), and Spectator watch view.
  4. `VoteView`: Compact header (`THE PLANT` + code + timer), taped case dossier, vertical stack of numbered cut-paper clue cards (`01`..`0N`) with cut-paper icons; GK Plant sees Poker Face locked overlay (`YOUR BAIT`), Spotlight voters see their own entry disabled (`YOUR ENTRY — LOCKED`), `LOCK IN VOTE` crimson CTA, and Host `REVEAL NOW` fallback.
  5. `RevealView`: Hero spy medallion banner (`ALEX WAS THE PLANT!` or `MAYA STOLE THE CASE!`), stamped `THE PLANT` / `THE TRUTH` / `MOST VOTED` result cards with fooled/spotted/voter chips, compact leaderboard, Host `NEXT CASE` button.
  6. `PodiumView`: `CASE CLOSED` final rankings, end-of-match superlatives, Host `PLAY AGAIN` CTA.
  - Also renders the non-destructive `underMinPause` overlay (`KEEP PLAYING` / `END CASE`) whenever active players drop below 3.

- [ ] **Step 1: Implement all 6 screen components, `src/App.tsx`, and `src/main.tsx`**
- [ ] **Step 2: Run `npm run typecheck && npm test && npm run build` and verify zero errors**
- [ ] **Step 3: Smoke-test locally with `wrangler dev` (`http://localhost:8787`) — verify room creation, 3-player WebSocket join, GK Secret Plant + Camouflage round, About-a-Player Spotlight round, self-vote & Plant-vote locks, and mobile viewport visual fidelity**
- [ ] **Step 4: Commit**

---

### Task 7: GitHub Repo, Cloudflare Workers Deploy & `dracs-apps` Portal #14 Integration

**Files:**
- Remote repo create: `belikemustafa/the-plant`
- Modify in `/home/antigravity/dracs-apps` (cloned from `belikemustafa/dracs-apps`):
  - `index.html`: Add `#portal-14` (**The Plant**, `https://the-plant.belikemustafa.workers.dev/`, `data-categories="games"`, `data-note="1479.98"`, meta `Party · Secret Bluff Trivia`), update footer shortcuts string to `1–9, 0, -, =, [, ] launch · / filter · T theme · Q quote`.
  - `README.md`: Update count from `13` to `14` and add `]` → **The Plant** row.
  - Verify `app.js` already maps `']': 'portal-14'`.

- [ ] **Step 1: Copy design doc & plan into `/home/antigravity/the-plant/docs/superpowers/` and create GitHub repo `belikemustafa/the-plant` (using `gh repo create` or `create_github_repository`) and push `main`**
- [ ] **Step 2: Deploy **THE PLANT** to Cloudflare Workers (`npm run deploy` using `$CLOUDFLARE_API_TOKEN`) and verify live `https://the-plant.belikemustafa.workers.dev/` + `POST /api/rooms`**
- [ ] **Step 3: Clone `belikemustafa/dracs-apps`, add Portal #14 pointing to the exact deployed URL, verify `app.js` `]` shortcut binding, commit & push `dracs-apps` (and check/trigger Pages deployment if applicable)**
- [ ] **Step 4: Final live verification of both `THE PLANT` and `dracs-apps` repo status**
