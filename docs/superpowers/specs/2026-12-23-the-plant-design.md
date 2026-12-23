# THE PLANT — Game & Architecture Design Document

## 1. Intent & Why

Build **THE PLANT**, a standalone, phone-only real-time multiplayer bluffing and social-trivia party game for **3+ players** with a bespoke **1960s Saul Bass cut-paper spy-caper** visual identity. Players join immediately on their phones via a scannable QR code, shareable link, or 4-letter room code—no accounts or logins required. Once live, deploy it to Cloudflare Workers (`https://the-plant.belikemustafa.workers.dev/`) and add it as **Portal #14** on the user's `belikemustafa/dracs-apps` launcher homepage.

## 2. Goals, Non-Goals, and Anti-Goals

### Goals
- **Phone-only UX:** Designed primarily for vertical mobile viewports (`360px–430px` wide, centered mobile-stage frame on wider screens), thumb-friendly controls, fast round pacing.
- **Zero-friction room joining:** Instant room creation and join via **QR code**, **invite URL** (`/?room=XXXX`), or **4-letter room code** inside a perforated *Studio Pass* ticket card.
- **Minimum 3 players enforced:** Match cannot start until at least 3 players are in the room (recommended 3–10 players).
- **Two distinct round modes:**
  1. **General Knowledge (*Secret Plant*)** — 1 secretly chosen player plants a 4th fake answer alongside 3 built-in trivia options (1 true + 2 decoys). Nobody knows whose turn it is; the secret Plant sits out voting and wins if people select their fake answer.
  2. **About Another Player (*All-In Spotlight*)** — Every single player in the room gets **1 question about them** per match, covering **general, funny, personal, and naughty** tones. Everyone submits an option, everyone votes for their favorite (except their own), and whoever's answer gets the most votes wins the points.
- **Funky Disguise Engine:** Instant, deterministic rule-based transformer that normalizes capitalization/punctuation and wraps every option in a matching quirky Saul Bass spy-dossier voice, typography, and cut-paper icon so human-typed options blend seamlessly with built-in options and other players' writing styles.
- **Saul Bass Spy-Caper Visual Identity:** Matte charcoal (`#141312`), warm parchment cream (`#F3EAD8`), ochre gold (`#E3A638`), vermilion crimson (`#D93829`), cut-paper polygon cards, custom SVG spy silhouette medallions, and vintage rubber-stamp reveals matching the 4 approved mobile concepts below.
- **Dracs Apps Integration:** Add **THE PLANT** to `belikemustafa/dracs-apps` as Portal #14 (shortcut `]`).

### Non-Goals
- No user accounts, login walls, or persistent cross-session profiles/stats.
- No separate TV/projector host view (every player plays strictly on their phone).
- No LLM/AI API dependency for the funky text disguise (instant rule-based transformation).
- No built-in voice or video chat.

### Anti-Goals (Failure Conditions)
- Generic "AI slop" UI (dark purple/cyan neon gradients, glassmorphism, stock OS emojis, SaaS dashboard chrome).
- Leaking who the Secret Plant is or who authored an option in WebSocket payloads, DOM attributes, or phone screen behavior (e.g. showing an idle "Waiting..." screen to non-Plant players while only the Plant's keyboard is open).
- Allowing any player to select their own answer, or allowing the Secret Plant to vote during their General Knowledge bluff round.
- Skipping any player during *About Another Player* rounds (every active player must get 1 spotlight question).

## 3. Approved Mobile Visual Direction

### Palette & Typography *(Design Call)*
- **Colors:** Matte Charcoal `#141312` (stage), Deep Paper Shadow `#1F1D1B`, Warm Parchment `#F3EAD8` (dossier/clue cards), Ochre Gold `#E3A638` (highlights/primary CTA/truth stamps), Vermilion Crimson `#D93829` (top-secret/selected/plant stamps), Ink Black `#121110`.
- **Fonts:** Condensed cut-paper display (`Anton` / `Barlow Condensed` ExtraBold), crisp geometric body (`Space Grotesk` 600–700), tabular room codes & countdowns (`JetBrains Mono` 700), with solid system fallbacks.
- **Texture & Shape:** Subtle SVG paper grain overlay, slightly irregular cut-paper `clip-path` polygons on cards/banners, perforated side-notches on the Lobby *Studio Pass* ticket, tilted rubber-stamp reveal badges.

### Reference Screens

````carousel
![Lobby — Perforated Studio Pass QR ticket, room code, 4 spy medallions, category cards, Start CTA](/home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/e5ce9377-438a-47e4-925e-a0c88b04195f/plant_mobile_lobby_1798026442824.jpg)
<!-- slide -->
![Secret Turn — Top Secret crimson banner, tilted case dossier, fake answer input, live auto-disguise preview](/home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/e5ce9377-438a-47e4-925e-a0c88b04195f/plant_mobile_secret_bluff_1798026444192.jpg)
<!-- slide -->
![Voting — Compact room/timer header, taped case card, 4 numbered cut-paper clue cards with matching icons, Lock In CTA](/home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/e5ce9377-438a-47e4-925e-a0c88b04195f/plant_mobile_vote_1798026450812.jpg)
<!-- slide -->
![Reveal — Spy medallion hero banner, stamped THE PLANT vs THE TRUTH cards with fooled/spotted chips, compact leaderboard](/home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/e5ce9377-438a-47e4-925e-a0c88b04195f/plant_mobile_reveal_1798026447715.jpg)
````

## 4. Approaches Considered

| Approach | Summary | Tradeoffs | Verdict |
| :--- | :--- | :--- | :--- |
| **1. Cloudflare Workers + Durable Objects WebSockets + Vite/React/TS** | New standalone repo (`belikemustafa/the-plant`) deployed to `the-plant.belikemustafa.workers.dev`. One SQLite Durable Object per room manages authoritative state, timers via `alarm()`, and per-player filtered Hibernatable WebSocket snapshots. | Ephemeral rooms (reset when idle/empty), ideal for party games. Zero login needed, server-enforced secret roles, matches `allareinvolved` and `dracs-apps`. | **Selected** |
| **2. Google Cloud Run + Firestore** | React frontend with Firestore real-time listeners. | Requires Firebase Auth sign-in for friends joining via QR, harder to enforce per-player hidden-role filtering without extra server relays, outside user's Cloudflare ecosystem. | Rejected |
| **3. Node.js + `ws` on Cloud Run** | Custom WebSocket server in Node. | In-memory room state breaks across cold starts/instances without Redis; splits hosting away from Cloudflare. | Rejected |

## 5. Detailed Gameplay & State Machine

### 5.1 Room States
`lobby` → `compose` → `vote` → `reveal` → *(loop next round or)* `finished`

### 5.2 Lobby Rules
- **Room codes:** 4 uppercase characters from `ABCDEFGHJKLMNPQRSTUVWXYZ23456789` (omits ambiguous `I, O, 0, 1`).
- **Join paths:**
  - Direct invite link: `https://the-plant.belikemustafa.workers.dev/?room=XXXX` (pre-fills room code, prompts only for nickname + spy silhouette).
  - Scannable QR code inside the *Studio Pass* ticket encodes the exact invite link.
  - Manual 4-letter code entry on the landing screen.
- **Player identity:** Nickname (1–16 chars) + choice of 8 custom SVG Saul Bass spy silhouettes + persistent `playerId` stored in `localStorage` per room code so accidental refreshes or brief phone sleeps reconnect straight back into the live round.
- **Minimum players:** Start button stays locked until **at least 3 connected players** are in the room (`N / 3 MIN` indicator). Maximum 10 players per room.
- **Host controls (first player in room; auto-transfers if host disconnects):**
  - **Categories:** Toggle `General Knowledge` (default ON) and `About a Player` (default ON). At least one must remain enabled.
  - **About a Player tones:** Multi-select toggles for `General`, `Funny`, `Personal`, `Naughty` (all ON by default; at least one required when `About a Player` is enabled).
  - **General Knowledge rounds:** Selector for `Auto (1 per player)`, `3`, `5`, or `7` rounds (default `Auto`, so with 4 players there are 4 GK rounds—every player gets a turn as the Secret Plant).
  - **About a Player rounds:** Strictly **1 round per active player** in the room when the match starts (e.g., 4 players = 4 spotlight rounds, 1 dedicated to each player).
  - **Round order:** When both categories are enabled, GK rounds and About-a-Player rounds are interleaved in shuffled order so the match stays varied and nobody predicts whose turn is next.

### 5.3 Mode 1: General Knowledge (*Secret Plant*)
1. **Setup:** Server draws an unused GK question (`prompt`, `correctAnswer`, `decoys: [d1, d2]`, `fallbackDecoy`) and secretly selects 1 `plantPlayerId` (rotating fairly across active connected players before any repeats).
2. **`compose` phase (35s server timer):**
   - **Secret Plant's phone:** Crimson banner `TOP SECRET — YOU ARE THE PLANT`, question card, text input `TYPE 1 FAKE ANSWER` (max 90 chars), and a live **Auto-Disguise Preview** showing how the funky transformer formats their input. Server rejects exact case-insensitive duplicates of the real answer (prompting the Plant to tweak it).
   - **Every other player's phone (Camouflage Screen):** Same cut-paper visual weight, ochre banner `FIELD CHECK — TYPE A WILD GUESS`, same question card, and an identical-looking text input (`TYPE YOUR HUNCH`) + `LOCK IN HUNCH` button. Their decoy text is discarded server-side, ensuring **everyone is typing and submitting at the same time** so nobody sitting next to them can spot who the Plant is.
   - **Phase advancement:** Advances to `vote` once all eligible players (accounting for the 12s disconnect grace window below) have submitted OR when the 35s Durable Object `alarm()` fires. If the Plant fails to submit before timeout, the server injects `fallbackDecoy` (marked `autoPlanted: true`, 0 Plant bonus).
3. **Funky Disguise Transform (server-side on transition to `vote`):**
   - All 4 options (1 true + 2 decoys + 1 Plant fake) are transformed with the round's randomly chosen **Funky Dossier Style** (Section 6), assigned distinct cut-paper SVG icons, and shuffled into slots `01`–`04`.
4. **`vote` phase (25s server timer):**
   - **Secret Plant's phone:** Sees the 4 shuffled options in **Poker Face Mode**—all option cards are disabled, voting is blocked both in UI and server-side, their own planted card displays a subtle `YOUR BAIT` tag (visible only to them), and a live progress bar shows `X / Y AGENTS VOTED`.
   - **Other players' phones:** See the 4 disguised cards (`01`–`04`) with zero hints about which is true or planted. Tap a card and press `LOCK IN VOTE`.
   - **Phase advancement:** Advances to `reveal` once all eligible non-Plant voters have locked in, when the 25s timer expires, or when the host taps `REVEAL NOW`.
5. **`reveal` phase:**
   - Hero banner reveals the Secret Plant (`ALEX WAS THE PLANT!`).
   - Result cards show:
     - The Plant's card stamped **`THE PLANT`** with chips of every player who selected it.
     - The true answer card stamped **`THE TRUTH`** with chips of every player who spotted it.
     - Any decoy that received votes shown compactly underneath.
   - **Scoring:**
     - **Secret Plant:** If ≥1 player selects the Plant's option (and it was not auto-planted), **the Plant wins the round** and earns **+100 pts per fooled player**. If 0 players pick it, +0 pts.
     - **Voters:** Each voter who selects the real correct answer earns **+100 pts**.
   - Shows updated mobile leaderboard + Host `NEXT CASE` button.

### 5.4 Mode 2: About Another Player (*All-In Spotlight*)
1. **Setup:** Server selects the next player `targetPlayerId` from the match's shuffled list of active players (guaranteeing **1 question about each and every player**) and draws an unused prompt from the enabled tone pools (`general`, `funny`, `personal`, `naughty`), interpolating `{PLAYER}` with the target player's name.
2. **`compose` phase (40s server timer):**
   - **Everyone in the room** (including the target player) sees `CASE XX: ABOUT {PLAYER}`, the prompt, a tone badge (`GENERAL` / `FUNNY` / `PERSONAL` / `NAUGHTY`), a text input `TYPE YOUR ANSWER` (max 90 chars), and the live **Auto-Disguise Preview**.
   - Duplicate check: if two players submit identical normalized text, the second player is prompted to tweak slightly.
   - Advances to `vote` when all eligible players submit or the 40s timer expires. (If fewer than 2 options exist at timeout, the server appends 1–2 witty fallback options so voting always works.)
3. **Funky Disguise Transform:**
   - All submitted options are processed through that round's **Funky Dossier Style** and shuffled into numbered cards `01`..`0N`.
4. **`vote` phase (25s server timer):**
   - **Everyone** votes for their favorite answer.
   - **Self-vote prevention:** Each player's own submitted card is labeled `YOUR ENTRY — LOCKED` and disabled in the UI; the server strictly rejects any vote where `option.authorId === voterId`.
   - Advances to `reveal` when all eligible players lock in a vote, when the 25s timer expires, or when the host taps `REVEAL NOW`.
5. **`reveal` phase:**
   - Hero banner crowns the most-voted author(s) (`MAYA STOLE THE CASE!` / `TIE FOR TOP PICK!`).
   - Shows every option with its author revealed, voter chips, and the bold crimson rubber stamp **`MOST VOTED`** on the winning card(s).
   - **Scoring:** Whoever's answer receives the **most votes** wins the round and earns **+100 pts per vote received** (if tied for most votes with ≥1 vote, all tied top authors receive +100 pts per vote). Non-winners earn 0 pts.
   - Shows updated mobile leaderboard + Host `NEXT CASE` button.

### 5.5 End of Match (`finished`)
- **CASE CLOSED** Saul Bass podium ranking all players by total score.
- End-of-game awards derived from match stats: *Master Con Artist* (most players fooled as Plant), *Crowd Favorite* (most Spotlight votes won), *Sharpest Detective* (most truths spotted).
- Host can tap `PLAY AGAIN` to return everyone in the room (including any waiting spectators) to `lobby` with scores reset.

### 5.6 Disconnects, Reconnect Grace & Late Joins *(Design Calls)*
- **12-second reconnect grace window:** When a player's WebSocket closes mid-round (e.g., phone screen sleep or refresh), the Durable Object records `disconnectedAt` and does **not** prematurely auto-advance `compose` or `vote` while they are within the 12s grace window (so the Secret Plant never loses their turn to a brief refresh). After 12s offline, remaining connected players can advance normally without waiting out the full timer.
- **Absent scheduled Plant / Spotlight target:** Round schedules are evaluated dynamically at the start of each round:
  - In General Knowledge, if the next-in-rotation Plant has been disconnected >12s, the server assigns the Plant role to the next connected player with the fewest Plant turns.
  - In About a Player, if a target player has been disconnected >12s when their spotlight round is next, their round is deferred behind connected targets (and skipped if they never reconnect before the match ends).
- **Dropping below 3 connected players mid-match:** If connected active players fall below 3 (beyond the 12s grace window), the room displays a non-destructive **"AGENT MISSING — WAITING FOR RECONNECT"** pause banner on the host's screen with two choices: `KEEP PLAYING` (continue the round anyway) or `END CASE` (jump to `finished` podium / `lobby`).
- **Late joins mid-match:** A new player who scans the QR code or opens `/?room=XXXX` while a match is already underway joins cleanly as a **Read-Only Spectator** (`spectator: true`). They can watch live prompts, voting progress, and reveals on their phone without altering round counts or Plant/Target queues, and automatically become an active player when the host taps `PLAY AGAIN`.

## 6. Funky Disguise Engine (Rule-Based)

To guarantee that nobody recognizes a player's capitalization, punctuation, or tone:
1. **Normalization:** Trim whitespace, collapse repeated spaces, strip trailing `.` / `!` / `?` / outer quotes, lowercase the leading character (unless it is `"I"` or a player's name in the room), and cap at 90 characters.
2. **Round Style Themes (5 curated Saul Bass personas — one chosen per round so all options share a cohesive voice):**
   - **Spy Rumor:** Distinct prefixes per card (`"Allegedly ..."`, `"Suspected of: ..."`, `"Rumor says: ..."`, `"Intel claims: ..."`, `"Witnesses swear: ..."`, `"Wiretap caught: ..."`).
   - **Tabloid Leak:** Punchy framing (`"EXCLUSIVE: ..."`, `"CAUGHT ON TAPE: ..."`, `"INSIDER LEAK: ..."`, `"SHOCKING CLAIM: ..."`).
   - **Deadpan Dossier:** Clinical bureaucratic twist (`"Exhibit — ..."`, `"Filed under: ..."`, `"Confirmed rumor: ..."`, `"Unverified tip: ..."`).
   - **Noir Whisper:** Pulp detective cadence (`"Word on the street: ..."`, `"The informant swore: ..."`, `"Off the record: ..."`, `"Plot twist: ..."`).
   - **Chaos Stamp:** Playful mischievous twist (`"Totally real fact: ..."`, `"100% legit claim: ..."`, `"Plot leak: ..."`, `"Classified gossip: ..."`).
3. **Visual Uniformity:** Every card receives a matching cut-paper polygon border, bold condensed card number (`01`, `02`, ...), identical typography, and a black cut-paper SVG icon selected deterministically (keyword-matched when obvious, otherwise assigned from a cohesive mystery silhouette set so no card stands out visually).

## 7. Technical Architecture & Data Flow

### 7.1 Repository & Directory Layout (`belikemustafa/the-plant`)
- `wrangler.jsonc` — Cloudflare Worker config (`name: "the-plant"`, current `compatibility_date`, `assets` binding to `./dist` with `single-page-application` fallback, SQLite Durable Object `PLANT_ROOMS` -> `PlantRoom`, `observability.enabled = true`, `observability.traces.enabled = true`).
- `worker/index.ts` — Routes `/api/rooms` (`POST` create room, `GET` room summary) and `/ws/room/:code` (WebSocket upgrade forwarded to `env.PLANT_ROOMS.get(id)`), falls back to `env.ASSETS.fetch(request)`.
- `worker/room.ts` — `PlantRoom` Durable Object using Hibernatable WebSockets (`acceptWebSocket`, `webSocketMessage`, `webSocketClose`, `serializeAttachment`) and `state.storage.setAlarm()` for server-authoritative phase timers + 12s disconnect grace checks.
- `worker/engine.ts` — Pure, unit-testable state machine (`createRoom`, `joinRoom`, `startMatch`, `submitCompose`, `submitVote`, `advancePhase`, `handleDisconnect`, `buildSnapshotForPlayer`).
- `worker/disguise.ts` — Pure, unit-testable Funky Disguise Engine.
- `worker/questions.ts` — Curated question banks (60+ General Knowledge trivia items with 1 truth + 2 decoys + fallback decoy; 80+ About-a-Player prompts tagged `general` / `funny` / `personal` / `naughty`).
- `worker/types.ts` — Shared TypeScript protocol & snapshot types.
- `src/` — Phone-first React + TypeScript SPA:
  - `styles/saulbass.css` — Palette tokens, subtle SVG print grain overlay, cut-paper `clip-path` utilities, rubber-stamp animations, thumb-safe spacing (`100dvh`, `env(safe-area-inset-*)`).
  - `components/SpyArt.tsx` — 8 bespoke SVG Saul Bass player silhouettes + ~20 cut-paper clue icons + rubber-stamp badges.
  - `components/QrCode.tsx` — Pure client-side crisp SVG QR generator for the *Studio Pass* ticket.
  - `components/LandingView.tsx`, `LobbyView.tsx`, `ComposeView.tsx`, `VoteView.tsx`, `RevealView.tsx`, `PodiumView.tsx`.
  - `net/roomClient.ts` — WebSocket client with automatic exponential backoff reconnect & `playerId` persistence.
- `tests/` — Vitest unit tests covering `engine.ts` (secret-role snapshot isolation, self-vote rejection, Plant vote rejection, camouflage submission flow, 1-question-per-player guarantee, scoring & ties, 12s disconnect grace, late-join spectator mode, timeout fallbacks) and `disguise.ts`.

### 7.2 Server-Side Privacy Contract (`buildSnapshotForPlayer`)
- During `compose` (GK): Only the player with `playerId === round.plantPlayerId` receives `role: "plant"`; everyone else receives `role: "decoy"` (spectators receive `role: "spectator"`). `plantPlayerId` is **never** included in the snapshot.
- During `vote`:
  - `correctOptionId`, `plantPlayerId`, and `option.authorId` are **never** included.
  - Each option exposes only `{ id, labelNumber, disguisedText, iconId, isMine }`.
  - Only the GK Plant receives `canVote: false` and `pokerFace: true`; spectators receive `canVote: false` and `spectator: true`; all eligible voters receive `canVote: true`.
- During `reveal`: Full attribution (`plantPlayerId`, `correctOptionId`, option `authorId`, `rawText`, voter lists, round winners, updated scores) is unlocked.

### 7.3 `dracs-apps` Homepage Integration
- Update `belikemustafa/dracs-apps`:
  - `index.html`: Add `#portal-14` (`14`, title **The Plant**, URL `https://the-plant.belikemustafa.workers.dev/`, category `games`, meta `Party · Secret Bluff Trivia`, keywords covering bluff, plant, trivia, saul bass, party, qr, multiplayer) and update footer shortcut text to include `]`.
  - `app.js`: Map keyboard shortcut `]` to `portal-14` (and update any app count metadata if present).
  - `README.md`: Update app count from 13 to 14 and add the `]` row for **The Plant**.

## 8. Left to the Builder
- Exact wording of the 60+ General Knowledge questions and 80+ About-a-Player prompts (ensuring General/Funny/Personal/Naughty are witty, punchy, and legible on phones).
- Exact SVG paths for the 8 spy silhouettes and ~20 cut-paper clue icons.
- Optional subtle Web Audio foley (muted/toggleable) for card taps and rubber-stamp reveals.
- Specific CSS animation curves and responsive spacing refinements.
