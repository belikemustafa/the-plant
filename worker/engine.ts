import {
  DISGUISE_STYLES,
  disguiseRoundOptions,
  normalizeForComparison
} from './disguise';
import {
  GK_QUESTIONS,
  ROOM_CODE_ALPHABET,
  SPOTLIGHT_FALLBACKS,
  SPOTLIGHT_PROMPTS
} from './questions';
import type {
  DisguiseStyleId,
  InternalOption,
  InternalRoom,
  PlayerRecord,
  PodiumAward,
  RoomSettings,
  RoomSnapshot,
  RoundRevealSummary,
  ScheduledRound,
  SpyAvatarId,
  ToneTag
} from './types';

export const MIN_PLAYERS = 3;
export const MAX_PLAYERS = 10;
export const GRACE_WINDOW_MS = 12_000;
export const GK_COMPOSE_MS = 35_000;
export const SPOTLIGHT_COMPOSE_MS = 40_000;
export const VOTE_MS = 25_000;

const VALID_TONES: readonly ToneTag[] = ['general', 'funny', 'personal', 'naughty'];

function secureUnitRandom(): number {
  const buf = new Uint32Array(1);
  crypto.getRandomValues(buf);
  return buf[0] / 0x1_0000_0000;
}

function pickIndex(len: number, rng: () => number): number {
  if (len <= 1) return 0;
  return Math.min(len - 1, Math.floor(rng() * len));
}

function shuffle<T>(arr: readonly T[], rng: () => number): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = pickIndex(i + 1, rng);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

const ROOM_CODE_PATTERN = /^[A-Z0-9]{4}$/;

export function parseValidRoomCode(raw: string | undefined): string | null {
  if (!raw) return null;
  const code = raw.trim().toUpperCase();
  return ROOM_CODE_PATTERN.test(code) ? code : null;
}

export function generateRoomCode(rng: () => number = secureUnitRandom): string {
  let code = '';
  for (let i = 0; i < 4; i++) {
    code += ROOM_CODE_ALPHABET[pickIndex(ROOM_CODE_ALPHABET.length, rng)];
  }
  return code;
}

export function createEmptyRoom(roomCode: string, now: number = Date.now()): InternalRoom {
  return {
    roomCode: roomCode.toUpperCase().slice(0, 4),
    createdAt: now,
    phase: 'lobby',
    settings: {
      enableGk: true,
      enableSpotlight: true,
      tones: ['general', 'funny', 'personal', 'naughty'],
      gkRoundSetting: 'auto'
    },
    players: [],
    usedGkIds: [],
    usedSpotlightIds: [],
    schedule: [],
    completedRounds: 0,
    deferredSpotlightPlayerIds: [],
    currentRound: null,
    underMinPause: false,
    pausedRemainingMs: null,
    ignoreUnderMinForMatch: false
  };
}

function isWithinGraceOrConnected(p: PlayerRecord, now: number): boolean {
  if (p.connected) return true;
  if (p.disconnectedAt === null) return false;
  return now - p.disconnectedAt < GRACE_WINDOW_MS;
}

function isEffectivelyOffline(p: PlayerRecord, now: number): boolean {
  return !p.connected && p.disconnectedAt !== null && now - p.disconnectedAt >= GRACE_WINDOW_MS;
}

function activePlayers(room: InternalRoom): PlayerRecord[] {
  return room.players.filter((p) => !p.spectator);
}

function connectedActivePlayers(room: InternalRoom): PlayerRecord[] {
  return room.players.filter((p) => !p.spectator && p.connected);
}

function ensureHost(room: InternalRoom): void {
  const currentHost = room.players.find((p) => p.isHost && p.connected);
  if (currentHost) return;
  for (const p of room.players) p.isHost = false;
  const nextHost =
    room.players.find((p) => p.connected && !p.spectator) ??
    room.players.find((p) => p.connected) ??
    room.players[0];
  if (nextHost) nextHost.isHost = true;
}

export function joinRoom(
  room: InternalRoom,
  playerId: string,
  name: string,
  avatarId: SpyAvatarId,
  now: number
): { ok: true } | { ok: false; error: string } {
  const cleanId = playerId.trim().slice(0, 48);
  const cleanName = name.trim().slice(0, 16) || 'Agent';
  if (!cleanId) return { ok: false, error: 'Missing player ID.' };

  const existing = room.players.find((p) => p.id === cleanId);
  if (existing) {
    existing.name = cleanName;
    existing.avatarId = avatarId;
    existing.connected = true;
    existing.disconnectedAt = null;
    if (room.phase === 'lobby') {
      existing.spectator = false;
    }
    ensureHost(room);
    // Resume automatically if room was paused under min players and we're back to >= 3
    if (room.underMinPause && connectedActivePlayers(room).length >= MIN_PLAYERS) {
      resumeFromUnderMinPause(room, now);
    }
    return { ok: true };
  }

  if (room.players.length >= MAX_PLAYERS) {
    return { ok: false, error: `Room is full (max ${MAX_PLAYERS} agents).` };
  }

  const isMidMatch = room.phase !== 'lobby';
  room.players.push({
    id: cleanId,
    name: cleanName,
    avatarId,
    isHost: room.players.length === 0,
    connected: true,
    disconnectedAt: null,
    spectator: isMidMatch,
    score: 0,
    stats: {
      plantTurns: 0,
      playersFooled: 0,
      spotlightWins: 0,
      spotlightVotesWon: 0,
      truthsSpotted: 0
    }
  });

  ensureHost(room);
  return { ok: true };
}

export function updateProfile(
  room: InternalRoom,
  playerId: string,
  name: string,
  avatarId: SpyAvatarId
): { ok: true } | { ok: false; error: string } {
  const player = room.players.find((p) => p.id === playerId);
  if (!player) return { ok: false, error: 'Agent not found.' };
  const cleanName = name.trim().slice(0, 16);
  if (!cleanName) return { ok: false, error: 'Name cannot be empty.' };
  player.name = cleanName;
  player.avatarId = avatarId;
  return { ok: true };
}

export function markDisconnected(room: InternalRoom, playerId: string, now: number): void {
  const player = room.players.find((p) => p.id === playerId);
  if (!player) return;
  player.connected = false;
  player.disconnectedAt = now;
  ensureHost(room);
}

export function updateSettings(
  room: InternalRoom,
  hostId: string,
  patch: Partial<RoomSettings>
): { ok: true } | { ok: false; error: string } {
  const player = room.players.find((p) => p.id === hostId);
  if (!player?.isHost) return { ok: false, error: 'Only the host can change case settings.' };
  if (room.phase !== 'lobby') return { ok: false, error: 'Settings can only be edited in the lobby.' };

  const next: RoomSettings = {
    enableGk: patch.enableGk ?? room.settings.enableGk,
    enableSpotlight: patch.enableSpotlight ?? room.settings.enableSpotlight,
    tones: patch.tones
      ? patch.tones.filter((t): t is ToneTag => VALID_TONES.includes(t))
      : room.settings.tones,
    gkRoundSetting: patch.gkRoundSetting ?? room.settings.gkRoundSetting
  };

  if (!next.enableGk && !next.enableSpotlight) {
    return { ok: false, error: 'Keep at least one category enabled.' };
  }
  if (next.enableSpotlight && next.tones.length === 0) {
    return { ok: false, error: 'Select at least one tone for About a Player.' };
  }
  room.settings = next;
  return { ok: true };
}

function buildSchedule(room: InternalRoom, rng: () => number): ScheduledRound[] {
  const active = connectedActivePlayers(room);
  const gkRounds: ScheduledRound[] = [];
  const spotlightRounds: ScheduledRound[] = [];

  if (room.settings.enableGk) {
    const count =
      room.settings.gkRoundSetting === 'auto'
        ? active.length
        : room.settings.gkRoundSetting;
    for (let i = 0; i < count; i++) {
      gkRounds.push({ mode: 'gk' });
    }
  }

  if (room.settings.enableSpotlight) {
    const shuffledTargets = shuffle(active.map((p) => p.id), rng);
    for (const targetPlayerId of shuffledTargets) {
      spotlightRounds.push({ mode: 'spotlight', targetPlayerId });
    }
  }

  if (gkRounds.length === 0) return spotlightRounds;
  if (spotlightRounds.length === 0) return gkRounds;

  // Interleave evenly so players alternate cleanly between modes
  const interleaved: ScheduledRound[] = [];
  let g = 0;
  let s = 0;
  const startWithGk = rng() < 0.5;
  while (g < gkRounds.length || s < spotlightRounds.length) {
    if (startWithGk) {
      if (g < gkRounds.length) interleaved.push(gkRounds[g++]);
      if (s < spotlightRounds.length) interleaved.push(spotlightRounds[s++]);
    } else {
      if (s < spotlightRounds.length) interleaved.push(spotlightRounds[s++]);
      if (g < gkRounds.length) interleaved.push(gkRounds[g++]);
    }
  }
  return interleaved;
}

function pickDisguiseStyle(rng: () => number): DisguiseStyleId {
  return DISGUISE_STYLES[pickIndex(DISGUISE_STYLES.length, rng)];
}

function pickNextGkQuestion(room: InternalRoom, rng: () => number) {
  let pool = GK_QUESTIONS.filter((q) => !room.usedGkIds.includes(q.id));
  if (pool.length === 0) {
    room.usedGkIds = [];
    pool = [...GK_QUESTIONS];
  }
  const q = pool[pickIndex(pool.length, rng)];
  room.usedGkIds.push(q.id);
  return q;
}

function pickNextSpotlightPrompt(room: InternalRoom, rng: () => number) {
  const allowedTones = new Set(room.settings.tones.length > 0 ? room.settings.tones : VALID_TONES);
  let pool = SPOTLIGHT_PROMPTS.filter(
    (p) => allowedTones.has(p.tone) && !room.usedSpotlightIds.includes(p.id)
  );
  if (pool.length === 0) {
    room.usedSpotlightIds = [];
    pool = SPOTLIGHT_PROMPTS.filter((p) => allowedTones.has(p.tone));
  }
  const p = pool[pickIndex(pool.length, rng)];
  room.usedSpotlightIds.push(p.id);
  return p;
}

function pickPlantPlayer(room: InternalRoom, now: number, rng: () => number): PlayerRecord | null {
  const candidates = activePlayers(room).filter((p) => !isEffectivelyOffline(p, now));
  const pool = candidates.length > 0 ? candidates : activePlayers(room);
  if (pool.length === 0) return null;
  const minTurns = Math.min(...pool.map((p) => p.stats.plantTurns));
  const lowest = pool.filter((p) => p.stats.plantTurns === minTurns);
  return lowest[pickIndex(lowest.length, rng)];
}

function startNextScheduledRound(room: InternalRoom, now: number, rng: () => number): void {
  // Check if any previously deferred Spotlight target reconnected
  while (room.deferredSpotlightPlayerIds.length > 0) {
    const idx = room.deferredSpotlightPlayerIds.findIndex((id) => {
      const p = room.players.find((pl) => pl.id === id);
      return p && p.connected && !p.spectator;
    });
    if (idx === -1) break;
    const [reconnectedId] = room.deferredSpotlightPlayerIds.splice(idx, 1);
    room.schedule.unshift({ mode: 'spotlight', targetPlayerId: reconnectedId });
  }

  while (room.schedule.length > 0) {
    const nextItem = room.schedule.shift()!;
    const totalRounds = room.completedRounds + 1 + room.schedule.length + room.deferredSpotlightPlayerIds.length;

    if (nextItem.mode === 'gk') {
      const plant = pickPlantPlayer(room, now, rng);
      if (!plant) break;
      const q = pickNextGkQuestion(room, rng);
      room.phase = 'compose';
      room.currentRound = {
        roundNumber: room.completedRounds + 1,
        totalRounds,
        mode: 'gk',
        questionId: q.id,
        prompt: q.prompt,
        disguiseStyle: pickDisguiseStyle(rng),
        seed: Math.floor(rng() * 10_000),
        phaseEndsAt: now + GK_COMPOSE_MS,
        plantPlayerId: plant.id,
        correctAnswerRaw: q.correctAnswer,
        builtInDecoys: q.decoys,
        fallbackDecoy: q.fallbackDecoy,
        plantSubmissionRaw: null,
        decoySubmittedIds: [],
        spotlightSubmissions: {},
        options: [],
        votes: {}
      };
      return;
    }

    // Spotlight round
    const target = room.players.find((p) => p.id === nextItem.targetPlayerId && !p.spectator);
    if (!target) continue;
    if (isEffectivelyOffline(target, now)) {
      if (!room.deferredSpotlightPlayerIds.includes(target.id)) {
        room.deferredSpotlightPlayerIds.push(target.id);
      }
      continue;
    }

    const promptObj = pickNextSpotlightPrompt(room, rng);
    const promptText = promptObj.template.replace(/\{PLAYER\}/g, target.name);
    room.phase = 'compose';
    room.currentRound = {
      roundNumber: room.completedRounds + 1,
      totalRounds,
      mode: 'spotlight',
      questionId: promptObj.id,
      prompt: promptText,
      tone: promptObj.tone,
      targetPlayerId: target.id,
      targetPlayerName: target.name,
      disguiseStyle: pickDisguiseStyle(rng),
      seed: Math.floor(rng() * 10_000),
      phaseEndsAt: now + SPOTLIGHT_COMPOSE_MS,
      decoySubmittedIds: [],
      spotlightSubmissions: {},
      options: [],
      votes: {}
    };
    return;
  }

  // No rounds left -> finished!
  room.phase = 'finished';
  room.currentRound = null;
  room.underMinPause = false;
  room.pausedRemainingMs = null;
}

export function startMatch(
  room: InternalRoom,
  hostId: string,
  now: number,
  rng: () => number = secureUnitRandom
): { ok: true } | { ok: false; error: string } {
  const host = room.players.find((p) => p.id === hostId);
  if (!host?.isHost) return { ok: false, error: 'Only the host can start the case.' };
  if (room.phase !== 'lobby') return { ok: false, error: 'Case is already underway.' };

  // Validate minimum connected players BEFORE mutating any player state
  const connectedCount = room.players.filter((p) => p.connected).length;
  if (connectedCount < MIN_PLAYERS) {
    return { ok: false, error: `Need at least ${MIN_PLAYERS} agents to start.` };
  }

  // Promote any connected players in lobby to active and reset match state
  for (const p of room.players) {
    p.spectator = !p.connected;
    p.score = 0;
    p.stats = {
      plantTurns: 0,
      playersFooled: 0,
      spotlightWins: 0,
      spotlightVotesWon: 0,
      truthsSpotted: 0
    };
  }

  room.completedRounds = 0;
  room.deferredSpotlightPlayerIds = [];
  room.underMinPause = false;
  room.pausedRemainingMs = null;
  room.ignoreUnderMinForMatch = false;
  room.schedule = buildSchedule(room, rng);

  startNextScheduledRound(room, now, rng);
  return { ok: true };
}

function transitionComposeToVote(room: InternalRoom, now: number, rng: () => number): void {
  const round = room.currentRound;
  if (!round || room.phase !== 'compose') return;

  const preserveNames = room.players.map((p) => p.name);

  if (round.mode === 'gk') {
    const hasPlantText = Boolean(round.plantSubmissionRaw && round.plantSubmissionRaw.trim().length > 0);
    const plantRaw = hasPlantText
      ? round.plantSubmissionRaw!.trim()
      : (round.fallbackDecoy ?? 'Classified rumor withheld');

    const rawOptions: Array<{
      rawText: string;
      kind: InternalOption['kind'];
      authorId: string | null;
      autoPlanted?: boolean;
    }> = [
      { rawText: round.correctAnswerRaw!, kind: 'truth', authorId: null },
      { rawText: round.builtInDecoys![0], kind: 'decoy', authorId: null },
      { rawText: round.builtInDecoys![1], kind: 'decoy', authorId: null },
      {
        rawText: plantRaw,
        kind: 'plant',
        authorId: round.plantPlayerId ?? null,
        autoPlanted: !hasPlantText
      }
    ];

    const shuffled = shuffle(rawOptions, rng);
    const disguised = disguiseRoundOptions(
      shuffled.map((o, idx) => ({ id: `opt-${idx + 1}`, rawText: o.rawText })),
      round.disguiseStyle,
      round.seed,
      preserveNames
    );

    round.options = shuffled.map((o, idx) => ({
      id: `opt-${idx + 1}`,
      labelNumber: String(idx + 1).padStart(2, '0'),
      rawText: o.rawText,
      disguisedText: disguised[idx].disguisedText,
      iconId: disguised[idx].iconId,
      kind: o.kind,
      authorId: o.authorId,
      autoPlanted: o.autoPlanted
    }));
  } else {
    // Spotlight mode
    const rawEntries: Array<{ rawText: string; authorId: string | null }> = Object.entries(
      round.spotlightSubmissions
    ).map(([authorId, rawText]) => ({
      rawText,
      authorId
    }));

    // Ensure at least 2 options even if almost everyone timed out
    const usedFallbackNorm = new Set(rawEntries.map((e) => normalizeForComparison(e.rawText)));
    const fallbackPool = shuffle(SPOTLIGHT_FALLBACKS, rng);
    while (rawEntries.length < 2 && fallbackPool.length > 0) {
      const fb = fallbackPool.shift()!;
      if (!usedFallbackNorm.has(normalizeForComparison(fb))) {
        rawEntries.push({
          rawText: fb,
          authorId: null
        });
      }
    }

    const shuffled = shuffle(rawEntries, rng);
    const disguised = disguiseRoundOptions(
      shuffled.map((o, idx) => ({ id: `opt-${idx + 1}`, rawText: o.rawText })),
      round.disguiseStyle,
      round.seed,
      preserveNames
    );

    round.options = shuffled.map((o, idx) => ({
      id: `opt-${idx + 1}`,
      labelNumber: String(idx + 1).padStart(2, '0'),
      rawText: o.rawText,
      disguisedText: disguised[idx].disguisedText,
      iconId: disguised[idx].iconId,
      kind: 'spotlight',
      authorId: o.authorId
    }));
  }

  round.votes = {};
  round.phaseEndsAt = now + VOTE_MS;
  room.phase = 'vote';
}

function transitionVoteToReveal(room: InternalRoom): void {
  const round = room.currentRound;
  if (!round || room.phase !== 'vote') return;

  const votersByOption: Record<string, string[]> = {};
  for (const opt of round.options) {
    votersByOption[opt.id] = [];
  }
  for (const [voterId, optionId] of Object.entries(round.votes)) {
    if (votersByOption[optionId]) {
      votersByOption[optionId].push(voterId);
    }
  }

  const pointsAwarded: Record<string, number> = {};
  const award = (pid: string, pts: number) => {
    if (pts <= 0) return;
    pointsAwarded[pid] = (pointsAwarded[pid] ?? 0) + pts;
    const player = room.players.find((p) => p.id === pid);
    if (player) player.score += pts;
  };

  let summary: RoundRevealSummary;

  if (round.mode === 'gk') {
    const plantOpt = round.options.find((o) => o.kind === 'plant')!;
    const truthOpt = round.options.find((o) => o.kind === 'truth')!;
    const fooledVoters = votersByOption[plantOpt.id] ?? [];
    const truthVoters = votersByOption[truthOpt.id] ?? [];
    const plantPlayer = room.players.find((p) => p.id === round.plantPlayerId);

    // Increment plantTurns ONLY on reveal so compose/vote snapshots never leak Plant identity
    if (plantPlayer) {
      plantPlayer.stats.plantTurns += 1;
    }

    const plantEarned = plantOpt.autoPlanted ? 0 : fooledVoters.length * 100;
    if (plantPlayer && plantEarned > 0) {
      award(plantPlayer.id, plantEarned);
      plantPlayer.stats.playersFooled += fooledVoters.length;
    }

    for (const vid of truthVoters) {
      award(vid, 100);
      const vp = room.players.find((p) => p.id === vid);
      if (vp) vp.stats.truthsSpotted += 1;
    }

    const plantWon = !plantOpt.autoPlanted && fooledVoters.length > 0;
    const winnerIds = plantWon && plantPlayer ? [plantPlayer.id] : [...truthVoters];
    const plantName = plantPlayer?.name ?? 'THE PLANT';

    const headline = `${plantName.toUpperCase()} WAS THE PLANT!`;
    const subheadline = plantOpt.autoPlanted
      ? 'AUTO-PLANTED ON TIMEOUT · 0 PLANT PTS'
      : plantWon
        ? `FOOLED ${fooledVoters.length} AGENT${fooledVoters.length === 1 ? '' : 'S'} · +${plantEarned} PTS`
        : truthVoters.length > 0
          ? 'NOBODY FELL FOR IT — TRUTH PREVAILS'
          : 'EVERYONE FELL FOR A DECOY';

    summary = {
      mode: 'gk',
      headline,
      subheadline,
      winnerIds,
      pointsAwarded,
      plantPlayerId: round.plantPlayerId,
      plantFooledCount: fooledVoters.length,
      autoPlanted: Boolean(plantOpt.autoPlanted),
      correctOptionId: truthOpt.id,
      options: round.options.map((opt) => {
        const author = opt.authorId ? room.players.find((p) => p.id === opt.authorId) : null;
        return {
          id: opt.id,
          labelNumber: opt.labelNumber,
          disguisedText: opt.disguisedText,
          rawText: opt.rawText,
          iconId: opt.iconId,
          kind: opt.kind,
          authorId: opt.authorId,
          authorName: author?.name ?? null,
          voterIds: votersByOption[opt.id] ?? [],
          isWinner: opt.kind === 'plant' ? plantWon : opt.kind === 'truth'
        };
      })
    };
  } else {
    // Spotlight mode: highest-voted authored option(s) win +100 pts per vote
    let topVotes = 0;
    for (const opt of round.options) {
      const count = (votersByOption[opt.id] ?? []).length;
      if (count > topVotes) topVotes = count;
    }

    const winningOptionIds =
      topVotes > 0
        ? round.options
            .filter((opt) => (votersByOption[opt.id] ?? []).length === topVotes)
            .map((opt) => opt.id)
        : [];

    const winnerIds: string[] = [];
    for (const optId of winningOptionIds) {
      const opt = round.options.find((o) => o.id === optId)!;
      if (opt.authorId) {
        winnerIds.push(opt.authorId);
        award(opt.authorId, topVotes * 100);
        const author = room.players.find((p) => p.id === opt.authorId);
        if (author) {
          author.stats.spotlightWins += 1;
          author.stats.spotlightVotesWon += topVotes;
        }
      }
    }

    const winnerNames = winnerIds
      .map((id) => room.players.find((p) => p.id === id)?.name ?? 'AGENT')
      .map((n) => n.toUpperCase());

    const headline =
      topVotes === 0
        ? 'NO VOTES LOCKED IN'
        : winnerNames.length === 0
          ? 'THE HOUSE STOLE THE CASE!'
          : winnerNames.length === 1
            ? `${winnerNames[0]} STOLE THE CASE!`
            : `TIE: ${winnerNames.join(' & ')}!`;

    const subheadline =
      topVotes === 0
        ? '0 PTS AWARDED THIS ROUND'
        : winnerNames.length === 0
          ? `FALLBACK WON (${topVotes} VOTE${topVotes === 1 ? '' : 'S'}) · 0 PTS AWARDED`
          : `MOST VOTED (${topVotes} VOTE${topVotes === 1 ? '' : 'S'}) · +${topVotes * 100} PTS`;

    summary = {
      mode: 'spotlight',
      headline,
      subheadline,
      winnerIds,
      pointsAwarded,
      topVoteCount: topVotes,
      winningOptionIds,
      options: round.options.map((opt) => {
        const author = opt.authorId ? room.players.find((p) => p.id === opt.authorId) : null;
        return {
          id: opt.id,
          labelNumber: opt.labelNumber,
          disguisedText: opt.disguisedText,
          rawText: opt.rawText,
          iconId: opt.iconId,
          kind: opt.kind,
          authorId: opt.authorId,
          authorName: author?.name ?? null,
          voterIds: votersByOption[opt.id] ?? [],
          isWinner: winningOptionIds.includes(opt.id)
        };
      })
    };
  }

  round.revealSummary = summary;
  room.completedRounds += 1;
  room.phase = 'reveal';
}

function getEligibleComposePlayers(room: InternalRoom, now: number): PlayerRecord[] {
  return activePlayers(room).filter((p) => isWithinGraceOrConnected(p, now));
}

function getEligibleVotePlayers(room: InternalRoom, now: number): PlayerRecord[] {
  const round = room.currentRound;
  if (!round) return [];
  return activePlayers(room).filter((p) => {
    if (!isWithinGraceOrConnected(p, now)) return false;
    if (round.mode === 'gk' && p.id === round.plantPlayerId) return false;
    // In Spotlight, if a player somehow has zero other options to vote for, don't block
    if (round.mode === 'spotlight') {
      const hasOtherOption = round.options.some((o) => o.authorId !== p.id);
      if (!hasOtherOption) return false;
    }
    return true;
  });
}

function checkAllComposed(room: InternalRoom, now: number): boolean {
  const round = room.currentRound;
  if (!round || room.phase !== 'compose') return false;
  const eligible = getEligibleComposePlayers(room, now);
  if (eligible.length === 0) return true;

  if (round.mode === 'gk') {
    for (const p of eligible) {
      if (p.id === round.plantPlayerId) {
        if (!round.plantSubmissionRaw) return false;
      } else {
        if (!round.decoySubmittedIds.includes(p.id)) return false;
      }
    }
    return true;
  }

  return eligible.every((p) => Boolean(round.spotlightSubmissions[p.id]));
}

function checkAllVoted(room: InternalRoom, now: number): boolean {
  const round = room.currentRound;
  if (!round || room.phase !== 'vote') return false;
  const eligible = getEligibleVotePlayers(room, now);
  if (eligible.length === 0) return true;
  return eligible.every((p) => Boolean(round.votes[p.id]));
}

export function submitCompose(
  room: InternalRoom,
  playerId: string,
  text: string,
  now: number,
  rng: () => number = secureUnitRandom
): { ok: true } | { ok: false; error: string } {
  if (room.phase !== 'compose' || !room.currentRound) {
    return { ok: false, error: 'Not currently accepting entries.' };
  }
  if (room.underMinPause) {
    return { ok: false, error: 'Case is paused while waiting for an agent to reconnect.' };
  }

  const player = room.players.find((p) => p.id === playerId);
  if (!player || player.spectator) {
    return { ok: false, error: 'Spectators cannot submit entries.' };
  }

  const clean = text.replace(/[\r\n\t]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 90);
  if (!clean) {
    return { ok: false, error: 'Type an answer before locking in.' };
  }

  const round = room.currentRound;

  if (round.mode === 'gk') {
    if (playerId === round.plantPlayerId) {
      const candidateNorm = normalizeForComparison(clean);
      const truthNorm = normalizeForComparison(round.correctAnswerRaw ?? '');
      if (candidateNorm === truthNorm) {
        return { ok: false, error: 'That matches the real answer! Tweak your fake.' };
      }
      const decoyNorms = (round.builtInDecoys ?? []).map(normalizeForComparison);
      if (decoyNorms.includes(candidateNorm)) {
        return { ok: false, error: 'Too close to an existing option — try a different angle.' };
      }
      round.plantSubmissionRaw = clean;
    } else {
      // Camouflage decoy hunch — record submission only, discard text
      if (!round.decoySubmittedIds.includes(playerId)) {
        round.decoySubmittedIds.push(playerId);
      }
    }
  } else {
    const candidateNorm = normalizeForComparison(clean);
    for (const [otherId, otherText] of Object.entries(round.spotlightSubmissions)) {
      if (otherId !== playerId && normalizeForComparison(otherText) === candidateNorm) {
        return { ok: false, error: 'Another agent already planted that exact answer — tweak yours!' };
      }
    }
    round.spotlightSubmissions[playerId] = clean;
  }

  if (checkAllComposed(room, now)) {
    transitionComposeToVote(room, now, rng);
  }
  return { ok: true };
}

export function submitVote(
  room: InternalRoom,
  playerId: string,
  optionId: string,
  now: number
): { ok: true } | { ok: false; error: string } {
  if (room.phase !== 'vote' || !room.currentRound) {
    return { ok: false, error: 'Voting is not open right now.' };
  }
  if (room.underMinPause) {
    return { ok: false, error: 'Case is paused while waiting for an agent to reconnect.' };
  }

  const player = room.players.find((p) => p.id === playerId);
  if (!player || player.spectator) {
    return { ok: false, error: 'Spectators cannot vote.' };
  }

  const round = room.currentRound;
  if (round.mode === 'gk' && playerId === round.plantPlayerId) {
    return { ok: false, error: 'You are the Secret Plant — sit out voting and keep a poker face!' };
  }

  const option = round.options.find((o) => o.id === optionId);
  if (!option) {
    return { ok: false, error: 'Invalid option selected.' };
  }

  if (option.authorId === playerId) {
    return { ok: false, error: 'You cannot vote for your own answer.' };
  }

  round.votes[playerId] = optionId;

  if (checkAllVoted(room, now)) {
    transitionVoteToReveal(room);
  }
  return { ok: true };
}

export function advanceFromReveal(
  room: InternalRoom,
  hostId: string,
  now: number,
  rng: () => number = secureUnitRandom
): { ok: true } | { ok: false; error: string } {
  const player = room.players.find((p) => p.id === hostId);
  if (!player?.isHost) return { ok: false, error: 'Only the host can start the next case.' };
  if (room.phase !== 'reveal') return { ok: false, error: 'Wait until reveal to advance.' };

  startNextScheduledRound(room, now, rng);
  return { ok: true };
}

function resumeFromUnderMinPause(room: InternalRoom, now: number): void {
  room.underMinPause = false;
  if (room.currentRound && room.pausedRemainingMs !== null) {
    room.currentRound.phaseEndsAt = now + Math.max(5_000, room.pausedRemainingMs);
  }
  room.pausedRemainingMs = null;
}

export function handleHostControl(
  room: InternalRoom,
  hostId: string,
  action: 'force_advance' | 'keep_playing' | 'end_case' | 'play_again',
  now: number,
  rng: () => number = secureUnitRandom
): { ok: true } | { ok: false; error: string } {
  const player = room.players.find((p) => p.id === hostId);
  if (!player?.isHost) return { ok: false, error: 'Only the host can use case controls.' };

  if (action === 'keep_playing') {
    room.ignoreUnderMinForMatch = true;
    resumeFromUnderMinPause(room, now);
    if (room.phase === 'compose' && checkAllComposed(room, now)) {
      transitionComposeToVote(room, now, rng);
    } else if (room.phase === 'vote' && checkAllVoted(room, now)) {
      transitionVoteToReveal(room);
    }
    return { ok: true };
  }

  if (action === 'end_case') {
    room.phase = 'finished';
    room.currentRound = null;
    room.underMinPause = false;
    room.pausedRemainingMs = null;
    return { ok: true };
  }

  if (action === 'play_again') {
    room.phase = 'lobby';
    room.currentRound = null;
    room.schedule = [];
    room.completedRounds = 0;
    room.deferredSpotlightPlayerIds = [];
    room.underMinPause = false;
    room.pausedRemainingMs = null;
    room.ignoreUnderMinForMatch = false;
    for (const p of room.players) {
      p.spectator = false;
      p.score = 0;
      p.stats = {
        plantTurns: 0,
        playersFooled: 0,
        spotlightWins: 0,
        spotlightVotesWon: 0,
        truthsSpotted: 0
      };
    }
    ensureHost(room);
    return { ok: true };
  }

  if (action === 'force_advance') {
    if (room.phase === 'compose') {
      transitionComposeToVote(room, now, rng);
      return { ok: true };
    }
    if (room.phase === 'vote') {
      transitionVoteToReveal(room);
      return { ok: true };
    }
    if (room.phase === 'reveal') {
      startNextScheduledRound(room, now, rng);
      return { ok: true };
    }
  }

  return { ok: false, error: 'Action not valid in this phase.' };
}

export function tickRoom(
  room: InternalRoom,
  now: number,
  rng: () => number = secureUnitRandom
): boolean {
  if (room.phase !== 'compose' && room.phase !== 'vote') {
    return false;
  }
  const round = room.currentRound;
  if (!round) return false;

  let mutated = false;

  // Check below-3-player drop (only for players offline past 12s grace)
  if (!room.underMinPause && !room.ignoreUnderMinForMatch) {
    const stillActiveOrGrace = activePlayers(room).filter((p) => isWithinGraceOrConnected(p, now));
    if (stillActiveOrGrace.length < MIN_PLAYERS) {
      room.underMinPause = true;
      room.pausedRemainingMs = Math.max(5_000, round.phaseEndsAt - now);
      return true;
    }
  }

  if (room.underMinPause) {
    return false;
  }

  if (room.phase === 'compose') {
    if (now >= round.phaseEndsAt || checkAllComposed(room, now)) {
      transitionComposeToVote(room, now, rng);
      mutated = true;
    }
  } else if (room.phase === 'vote') {
    if (now >= round.phaseEndsAt || checkAllVoted(room, now)) {
      transitionVoteToReveal(room);
      mutated = true;
    }
  }

  return mutated;
}

export function nextAlarmAt(room: InternalRoom, now: number = Date.now()): number | null {
  if (room.phase !== 'compose' && room.phase !== 'vote') return null;
  if (room.underMinPause || !room.currentRound) return null;

  let earliest = room.currentRound.phaseEndsAt;
  for (const p of activePlayers(room)) {
    if (!p.connected && p.disconnectedAt !== null) {
      const graceEnd = p.disconnectedAt + GRACE_WINDOW_MS;
      if (graceEnd > now && graceEnd < earliest) {
        earliest = graceEnd;
      }
    }
  }
  return Math.max(now, earliest);
}

function buildPodiumAwards(room: InternalRoom): PodiumAward[] {
  const active = activePlayers(room);
  if (active.length === 0) return [];
  const awards: PodiumAward[] = [];

  const topCon = [...active].sort((a, b) => b.stats.playersFooled - a.stats.playersFooled)[0];
  if (topCon && topCon.stats.playersFooled > 0) {
    awards.push({
      title: 'MASTER CON ARTIST',
      playerId: topCon.id,
      playerName: topCon.name,
      avatarId: topCon.avatarId,
      detail: `Fooled ${topCon.stats.playersFooled} agent${topCon.stats.playersFooled === 1 ? '' : 's'} as The Plant`
    });
  }

  const topCrowd = [...active].sort((a, b) => b.stats.spotlightVotesWon - a.stats.spotlightVotesWon)[0];
  if (topCrowd && topCrowd.stats.spotlightVotesWon > 0) {
    awards.push({
      title: 'CROWD FAVORITE',
      playerId: topCrowd.id,
      playerName: topCrowd.name,
      avatarId: topCrowd.avatarId,
      detail: `Swept ${topCrowd.stats.spotlightVotesWon} winning Spotlight vote${topCrowd.stats.spotlightVotesWon === 1 ? '' : 's'}`
    });
  }

  const topDet = [...active].sort((a, b) => b.stats.truthsSpotted - a.stats.truthsSpotted)[0];
  if (topDet && topDet.stats.truthsSpotted > 0) {
    awards.push({
      title: 'SHARPEST DETECTIVE',
      playerId: topDet.id,
      playerName: topDet.name,
      avatarId: topDet.avatarId,
      detail: `Spotted ${topDet.stats.truthsSpotted} true answer${topDet.stats.truthsSpotted === 1 ? '' : 's'}`
    });
  }

  return awards;
}

export function buildSnapshotForPlayer(
  room: InternalRoom,
  playerId: string,
  now: number
): RoomSnapshot {
  const me = room.players.find((p) => p.id === playerId);
  const youAreSpectator = Boolean(me?.spectator);
  const youAreHost = Boolean(me?.isHost);
  const activeConnCount = connectedActivePlayers(room).length;
  const round = room.currentRound;

  let compose: RoomSnapshot['compose'] = null;
  let vote: RoomSnapshot['vote'] = null;
  let reveal: RoomSnapshot['reveal'] = null;

  if (room.phase === 'compose' && round) {
    const eligible = getEligibleComposePlayers(room, now);
    const isPlant = round.mode === 'gk' && round.plantPlayerId === playerId;
    const role: NonNullable<RoomSnapshot['compose']>['role'] = youAreSpectator
      ? 'spectator'
      : round.mode === 'gk'
        ? isPlant
          ? 'plant'
          : 'decoy'
        : 'spotlight';

    const hasSubmitted =
      round.mode === 'gk'
        ? isPlant
          ? Boolean(round.plantSubmissionRaw)
          : round.decoySubmittedIds.includes(playerId)
        : Boolean(round.spotlightSubmissions[playerId]);

    const submittedCount =
      round.mode === 'gk'
        ? round.decoySubmittedIds.length + (round.plantSubmissionRaw ? 1 : 0)
        : Object.keys(round.spotlightSubmissions).length;

    compose = {
      roundNumber: round.roundNumber,
      totalRounds: round.totalRounds,
      mode: round.mode,
      prompt: round.prompt,
      tone: round.tone,
      targetPlayerName: round.targetPlayerName,
      disguiseStyle: round.disguiseStyle,
      previewSlotIndex: round.seed % 4,
      role,
      hasSubmitted,
      submittedCount,
      expectedCount: eligible.length,
      phaseEndsAt: round.phaseEndsAt
    };
  } else if (room.phase === 'vote' && round) {
    const eligibleVoters = getEligibleVotePlayers(room, now);
    const isGkPlant = round.mode === 'gk' && round.plantPlayerId === playerId;
    const canVote =
      !youAreSpectator &&
      !isGkPlant &&
      (round.mode === 'gk' || round.options.some((o) => o.authorId !== playerId));

    vote = {
      roundNumber: round.roundNumber,
      totalRounds: round.totalRounds,
      mode: round.mode,
      prompt: round.prompt,
      tone: round.tone,
      targetPlayerName: round.targetPlayerName,
      disguiseStyle: round.disguiseStyle,
      canVote,
      pokerFace: isGkPlant,
      spectator: youAreSpectator,
      myVoteOptionId: round.votes[playerId] ?? null,
      votedCount: Object.keys(round.votes).length,
      expectedVoterCount: eligibleVoters.length,
      phaseEndsAt: round.phaseEndsAt,
      options: round.options.map((opt) => ({
        id: opt.id,
        labelNumber: opt.labelNumber,
        disguisedText: opt.disguisedText,
        iconId: opt.iconId,
        isMine: opt.authorId === playerId
      }))
    };
  } else if (room.phase === 'reveal' && round?.revealSummary) {
    reveal = {
      roundNumber: round.roundNumber,
      totalRounds: round.totalRounds,
      mode: round.mode,
      prompt: round.prompt,
      tone: round.tone,
      targetPlayerName: round.targetPlayerName,
      summary: round.revealSummary
    };
  }

  return {
    roomCode: room.roomCode,
    now,
    phase: room.phase,
    yourPlayerId: playerId,
    youAreHost,
    youAreSpectator,
    settings: room.settings,
    players: room.players.map((p) => ({
      id: p.id,
      name: p.name,
      avatarId: p.avatarId,
      isHost: p.isHost,
      connected: p.connected,
      spectator: p.spectator,
      score: p.score,
      stats: p.stats
    })),
    activeConnectedCount: activeConnCount,
    canStart: room.phase === 'lobby' && activeConnCount >= MIN_PLAYERS,
    underMinPause: room.underMinPause,
    compose,
    vote,
    reveal,
    awards: room.phase === 'finished' ? buildPodiumAwards(room) : []
  };
}
