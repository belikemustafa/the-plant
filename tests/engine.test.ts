import { describe, it, expect } from 'vitest';
import {
  generateRoomCode,
  createEmptyRoom,
  joinRoom,
  markDisconnected,
  updateSettings,
  startMatch,
  submitCompose,
  submitVote,
  advanceFromReveal,
  handleHostControl,
  tickRoom,
  nextAlarmAt,
  buildSnapshotForPlayer
} from '../worker/engine';
import { ROOM_CODE_ALPHABET } from '../worker/questions';

function make4PlayerRoom(now = 1_000_000) {
  const room = createEmptyRoom('88XM', now);
  joinRoom(room, 'p1', 'Maya', 'trench', now);
  joinRoom(room, 'p2', 'Sam', 'fedora', now);
  joinRoom(room, 'p3', 'Zoe', 'shades', now);
  joinRoom(room, 'p4', 'Alex', 'bob', now);
  return room;
}

const deterministicRng = () => 0.25;

describe('game engine — lobby & room codes', () => {
  it('generates valid 4-character room codes from unambiguous alphabet', () => {
    for (let i = 0; i < 20; i++) {
      const code = generateRoomCode();
      expect(code).toHaveLength(4);
      for (const ch of code) {
        expect(ROOM_CODE_ALPHABET).toContain(ch);
      }
    }
  });

  it('enforces minimum 3 players to start and max 10 players per room', () => {
    const now = 1000;
    const room = createEmptyRoom('K4R9', now);
    expect(joinRoom(room, 'p1', 'Maya', 'trench', now).ok).toBe(true);
    expect(joinRoom(room, 'p2', 'Sam', 'fedora', now).ok).toBe(true);
    expect(startMatch(room, 'p1', now).ok).toBe(false);

    expect(joinRoom(room, 'p3', 'Zoe', 'shades', now).ok).toBe(true);
    expect(buildSnapshotForPlayer(room, 'p1', now).canStart).toBe(true);

    for (let i = 4; i <= 10; i++) {
      expect(joinRoom(room, `p${i}`, `Agent ${i}`, 'bob', now).ok).toBe(true);
    }
    expect(joinRoom(room, 'p11', 'Extra', 'bob', now).ok).toBe(false);
  });

  it('transfers host cleanly if current host disconnects in lobby', () => {
    const now = 1000;
    const room = make4PlayerRoom(now);
    expect(room.players[0].isHost).toBe(true);
    markDisconnected(room, 'p1', now + 100);
    expect(room.players[0].isHost).toBe(false);
    expect(room.players.some((p) => p.isHost && p.connected)).toBe(true);
  });
});

describe('game engine — General Knowledge (Secret Plant) & privacy', () => {
  it('hides plant identity and answer attribution on the wire during compose and vote (Review Focus #1)', () => {
    const now = 10_000;
    const room = make4PlayerRoom(now);
    updateSettings(room, 'p1', { enableGk: true, enableSpotlight: false, gkRoundSetting: 3 });
    expect(startMatch(room, 'p1', now, deterministicRng).ok).toBe(true);
    expect(room.phase).toBe('compose');

    const plantId = room.currentRound!.plantPlayerId!;
    const correctRaw = room.currentRound!.correctAnswerRaw!;
    const nonPlants = room.players.filter((p) => p.id !== plantId);

    // Exactly 1 plant sees role 'plant'; others see 'decoy'
    expect(buildSnapshotForPlayer(room, plantId, now).compose?.role).toBe('plant');
    for (const np of nonPlants) {
      const snap = buildSnapshotForPlayer(room, np.id, now);
      expect(snap.compose?.role).toBe('decoy');
      const rawJson = JSON.stringify(snap);
      expect(rawJson).not.toContain('plantPlayerId');
      expect(rawJson).not.toContain('correctOptionId');
      expect(rawJson).not.toContain('authorId');
      expect(rawJson).not.toContain(correctRaw);
    }

    // Plant submits fake, non-plants submit camouflage hunches
    expect(submitCompose(room, plantId, 'A totally convincing wild fake answer', now + 1000, deterministicRng).ok).toBe(true);
    // Still in compose until non-plants submit camouflage hunches
    expect(room.phase).toBe('compose');
    for (const np of nonPlants) {
      expect(submitCompose(room, np.id, 'my random decoy hunch', now + 1500, deterministicRng).ok).toBe(true);
    }
    expect(room.phase).toBe('vote');

    // Verify wire privacy during vote
    const plantVoteSnap = buildSnapshotForPlayer(room, plantId, now + 2000);
    expect(plantVoteSnap.vote?.canVote).toBe(false);
    expect(plantVoteSnap.vote?.pokerFace).toBe(true);
    expect(plantVoteSnap.vote?.options.filter((o) => o.isMine)).toHaveLength(1);
    expect(JSON.stringify(plantVoteSnap)).not.toContain('correctOptionId');

    for (const np of nonPlants) {
      const snap = buildSnapshotForPlayer(room, np.id, now + 2000);
      expect(snap.vote?.canVote).toBe(true);
      expect(snap.vote?.pokerFace).toBe(false);
      expect(snap.vote?.options).toHaveLength(4);
      expect(snap.vote?.options.every((o) => o.isMine === false)).toBe(true);
      const wire = JSON.stringify(snap);
      expect(wire).not.toContain('plantPlayerId');
      expect(wire).not.toContain('correctOptionId');
      expect(wire).not.toContain('authorId');
    }
  });

  it('rejects GK Plant duplicate of truth and blocks Plant from voting (Review Focus #2 & #3)', () => {
    const now = 20_000;
    const room = make4PlayerRoom(now);
    updateSettings(room, 'p1', { enableGk: true, enableSpotlight: false, gkRoundSetting: 3 });
    startMatch(room, 'p1', now, deterministicRng);

    const plantId = room.currentRound!.plantPlayerId!;
    const correctRaw = room.currentRound!.correctAnswerRaw!;

    // Duplicate of truth (different casing & punctuation) rejected
    const dupRes = submitCompose(room, plantId, `  ${correctRaw.toUpperCase()}!!! `, now + 500);
    expect(dupRes.ok).toBe(false);

    // Valid fake accepted
    expect(submitCompose(room, plantId, 'A brand new sneaky fib', now + 600, deterministicRng).ok).toBe(true);
    for (const p of room.players) {
      if (p.id !== plantId) submitCompose(room, p.id, 'hunch', now + 700, deterministicRng);
    }
    expect(room.phase).toBe('vote');

    // Forged vote from Plant MUST be rejected server-side
    const anyOptId = room.currentRound!.options[0].id;
    const plantVoteRes = submitVote(room, plantId, anyOptId, now + 800);
    expect(plantVoteRes.ok).toBe(false);
  });

  it('awards +100 per fooled player to the Plant and +100 to voters who find the truth', () => {
    const now = 30_000;
    const room = make4PlayerRoom(now);
    updateSettings(room, 'p1', { enableGk: true, enableSpotlight: false, gkRoundSetting: 3 });
    startMatch(room, 'p1', now, deterministicRng);

    const plantId = room.currentRound!.plantPlayerId!;
    const voters = room.players.filter((p) => p.id !== plantId);

    submitCompose(room, plantId, 'Completely fabricated trivia fact', now + 1000, deterministicRng);
    for (const v of voters) submitCompose(room, v.id, 'hunch', now + 1000, deterministicRng);
    expect(room.phase).toBe('vote');

    const plantOpt = room.currentRound!.options.find((o) => o.kind === 'plant')!;
    const truthOpt = room.currentRound!.options.find((o) => o.kind === 'truth')!;

    // 2 voters fall for the Plant, 1 spots the Truth
    expect(submitVote(room, voters[0].id, plantOpt.id, now + 2000).ok).toBe(true);
    expect(submitVote(room, voters[1].id, plantOpt.id, now + 2100).ok).toBe(true);
    expect(submitVote(room, voters[2].id, truthOpt.id, now + 2200).ok).toBe(true);

    expect(room.phase).toBe('reveal');
    const summary = room.currentRound!.revealSummary!;
    expect(summary.plantPlayerId).toBe(plantId);
    expect(summary.plantFooledCount).toBe(2);
    expect(summary.winnerIds).toContain(plantId);

    const plantPlayer = room.players.find((p) => p.id === plantId)!;
    expect(plantPlayer.score).toBe(200);
    expect(voters[2].score).toBe(100);
    expect(voters[0].score).toBe(0);
    expect(voters[1].score).toBe(0);
  });

  it('injects fallbackDecoy with autoPlanted=true and 0 Plant pts if Plant times out (Review Focus #2)', () => {
    const now = 40_000;
    const room = make4PlayerRoom(now);
    updateSettings(room, 'p1', { enableGk: true, enableSpotlight: false, gkRoundSetting: 3 });
    startMatch(room, 'p1', now, deterministicRng);

    const plantId = room.currentRound!.plantPlayerId!;
    const voters = room.players.filter((p) => p.id !== plantId);

    // Advance clock past compose timer (35s)
    const mutated = tickRoom(room, now + 36_000, deterministicRng);
    expect(mutated).toBe(true);
    expect(room.phase).toBe('vote');

    const plantOpt = room.currentRound!.options.find((o) => o.kind === 'plant')!;
    expect(plantOpt.autoPlanted).toBe(true);

    // Even if everyone picks the auto-planted option, Plant gets 0 pts
    for (const v of voters) submitVote(room, v.id, plantOpt.id, now + 37_000);
    expect(room.phase).toBe('reveal');
    expect(room.players.find((p) => p.id === plantId)!.score).toBe(0);
  });
});

describe('game engine — About Another Player (All-In Spotlight)', () => {
  it('guarantees 1 question per player, blocks duplicates & self-votes, and awards most-voted authors (Review Focus #2 & #3)', () => {
    const now = 50_000;
    const room = make4PlayerRoom(now);
    updateSettings(room, 'p1', {
      enableGk: false,
      enableSpotlight: true,
      tones: ['general', 'funny', 'personal', 'naughty']
    });
    expect(startMatch(room, 'p1', now, deterministicRng).ok).toBe(true);

    const seenTargets = new Set<string>();
    const playerIds = room.players.map((p) => p.id);

    for (let r = 0; r < 4; r++) {
      expect(room.phase).toBe('compose');
      expect(room.currentRound!.mode).toBe('spotlight');
      seenTargets.add(room.currentRound!.targetPlayerId!);

      // Duplicate submission rejected
      expect(submitCompose(room, 'p1', 'Eats cold pizza in bed', now + r * 10_000 + 100, deterministicRng).ok).toBe(true);
      expect(submitCompose(room, 'p2', '  EATS COLD PIZZA IN BED!! ', now + r * 10_000 + 150, deterministicRng).ok).toBe(false);

      expect(submitCompose(room, 'p2', 'Hides secret candy stash', now + r * 10_000 + 200, deterministicRng).ok).toBe(true);
      expect(submitCompose(room, 'p3', 'Texts exes after midnight', now + r * 10_000 + 300, deterministicRng).ok).toBe(true);
      expect(submitCompose(room, 'p4', 'Practices Oscar speeches daily', now + r * 10_000 + 400, deterministicRng).ok).toBe(true);

      expect(room.phase).toBe('vote');
      const opts = room.currentRound!.options;
      expect(opts).toHaveLength(4);

      // Forged self-vote MUST be rejected
      const p1OwnOpt = opts.find((o) => o.authorId === 'p1')!;
      expect(submitVote(room, 'p1', p1OwnOpt.id, now + r * 10_000 + 500).ok).toBe(false);

      // Everyone else votes for p1's option, p1 votes for p2's option
      const p2Opt = opts.find((o) => o.authorId === 'p2')!;
      expect(submitVote(room, 'p1', p2Opt.id, now + r * 10_000 + 510).ok).toBe(true);
      expect(submitVote(room, 'p2', p1OwnOpt.id, now + r * 10_000 + 520).ok).toBe(true);
      expect(submitVote(room, 'p3', p1OwnOpt.id, now + r * 10_000 + 530).ok).toBe(true);
      expect(submitVote(room, 'p4', p1OwnOpt.id, now + r * 10_000 + 540).ok).toBe(true);

      expect(room.phase).toBe('reveal');
      expect(room.currentRound!.revealSummary!.winnerIds).toEqual(['p1']);
      expect(room.currentRound!.revealSummary!.pointsAwarded['p1']).toBe(300);

      advanceFromReveal(room, 'p1', now + r * 10_000 + 600, deterministicRng);
    }

    expect(seenTargets).toEqual(new Set(playerIds));
    expect(room.phase).toBe('finished');
    expect(room.players.find((p) => p.id === 'p1')!.score).toBe(1200);
  });

  it('awards all tied top authors in a Spotlight tie', () => {
    const now = 60_000;
    const room = make4PlayerRoom(now);
    updateSettings(room, 'p1', { enableGk: false, enableSpotlight: true });
    startMatch(room, 'p1', now, deterministicRng);

    submitCompose(room, 'p1', 'Alpha answer', now + 100, deterministicRng);
    submitCompose(room, 'p2', 'Beta answer', now + 100, deterministicRng);
    submitCompose(room, 'p3', 'Gamma answer', now + 100, deterministicRng);
    submitCompose(room, 'p4', 'Delta answer', now + 100, deterministicRng);

    const opt1 = room.currentRound!.options.find((o) => o.authorId === 'p1')!;
    const opt2 = room.currentRound!.options.find((o) => o.authorId === 'p2')!;

    // 2 votes for p1, 2 votes for p2
    submitVote(room, 'p1', opt2.id, now + 200);
    submitVote(room, 'p3', opt2.id, now + 200);
    submitVote(room, 'p2', opt1.id, now + 200);
    submitVote(room, 'p4', opt1.id, now + 200);

    expect(room.phase).toBe('reveal');
    expect(room.currentRound!.revealSummary!.winnerIds.sort()).toEqual(['p1', 'p2']);
    expect(room.players.find((p) => p.id === 'p1')!.score).toBe(200);
    expect(room.players.find((p) => p.id === 'p2')!.score).toBe(200);
  });
});

describe('game engine — 12s disconnect grace, below-3 pause & late-join spectator', () => {
  it('waits out 12s reconnect grace before advancing when GK Plant briefly disconnects (Review Focus #4)', () => {
    const now = 70_000;
    const room = make4PlayerRoom(now);
    updateSettings(room, 'p1', { enableGk: true, enableSpotlight: false, gkRoundSetting: 3 });
    startMatch(room, 'p1', now, deterministicRng);

    const plantId = room.currentRound!.plantPlayerId!;
    const others = room.players.filter((p) => p.id !== plantId);

    // Plant briefly disconnects at t+1s
    markDisconnected(room, plantId, now + 1000);
    for (const o of others) {
      submitCompose(room, o.id, 'decoy hunch', now + 2000, deterministicRng);
    }

    // At t+5s (still within 12s grace window), MUST remain in compose so Plant can reconnect
    expect(room.phase).toBe('compose');
    expect(tickRoom(room, now + 5000, deterministicRng)).toBe(false);
    expect(room.phase).toBe('compose');
    expect(nextAlarmAt(room, now + 5000)).toBe(now + 13_000);

    // At t+13.1s (grace expired), tickRoom advances cleanly to vote with fallback
    expect(tickRoom(room, now + 13_100, deterministicRng)).toBe(true);
    expect(room.phase).toBe('vote');
  });

  it('pauses when active connected players drop below 3 (>12s) and lets host keep playing or end case (Review Focus #5)', () => {
    const now = 80_000;
    const room = createEmptyRoom('PLAY', now);
    joinRoom(room, 'p1', 'Maya', 'trench', now);
    joinRoom(room, 'p2', 'Sam', 'fedora', now);
    joinRoom(room, 'p3', 'Zoe', 'shades', now);
    startMatch(room, 'p1', now, deterministicRng);

    // p3 disconnects at t+1s
    markDisconnected(room, 'p3', now + 1000);
    expect(room.underMinPause).toBe(false);

    // After >12s offline, tickRoom pauses the match
    tickRoom(room, now + 13_500, deterministicRng);
    expect(room.underMinPause).toBe(true);
    expect(buildSnapshotForPlayer(room, 'p1', now + 13_500).underMinPause).toBe(true);

    // Host chooses KEEP PLAYING
    expect(handleHostControl(room, 'p1', 'keep_playing', now + 14_000, deterministicRng).ok).toBe(true);
    expect(room.underMinPause).toBe(false);

    // Or Host chooses END CASE
    expect(handleHostControl(room, 'p1', 'end_case', now + 15_000, deterministicRng).ok).toBe(true);
    expect(room.phase).toBe('finished');
  });

  it('puts late mid-match joiners into read-only Spectator mode and promotes them on PLAY AGAIN (Review Focus #5)', () => {
    const now = 90_000;
    const room = make4PlayerRoom(now);
    updateSettings(room, 'p1', { enableGk: false, enableSpotlight: true });
    startMatch(room, 'p1', now, deterministicRng);
    expect(room.currentRound!.totalRounds).toBe(4);

    // Latecomer p5 joins mid-match
    expect(joinRoom(room, 'p5', 'Cleo', 'monocle', now + 1000).ok).toBe(true);
    const p5 = room.players.find((p) => p.id === 'p5')!;
    expect(p5.spectator).toBe(true);

    const p5Snap = buildSnapshotForPlayer(room, 'p5', now + 1000);
    expect(p5Snap.youAreSpectator).toBe(true);
    expect(p5Snap.compose?.role).toBe('spectator');
    expect(room.currentRound!.totalRounds).toBe(4);

    // Spectator cannot submit compose or vote
    expect(submitCompose(room, 'p5', 'Sneaky spectator entry', now + 1100).ok).toBe(false);

    // End match and PLAY AGAIN -> spectator becomes active player
    handleHostControl(room, 'p1', 'end_case', now + 2000, deterministicRng);
    handleHostControl(room, 'p1', 'play_again', now + 3000, deterministicRng);
    expect(room.phase).toBe('lobby');
    expect(room.players.find((p) => p.id === 'p5')!.spectator).toBe(false);
  });
});

describe('game engine — code review regression suite', () => {
  it('Critical #1: assigns opaque shuffled option IDs in vote snapshots (never opt-truth/opt-plant/opt-sp/opt-fb)', () => {
    const now = 100_000;
    const room = make4PlayerRoom(now);
    updateSettings(room, 'p1', { enableGk: true, enableSpotlight: false, gkRoundSetting: 3 });
    startMatch(room, 'p1', now, deterministicRng);

    const plantId = room.currentRound!.plantPlayerId!;
    submitCompose(room, plantId, 'Opaque test fake', now + 100, deterministicRng);
    for (const p of room.players) {
      if (p.id !== plantId) submitCompose(room, p.id, 'decoy', now + 100, deterministicRng);
    }
    expect(room.phase).toBe('vote');

    const snap = buildSnapshotForPlayer(room, room.players.find((p) => p.id !== plantId)!.id, now + 200);
    const ids = snap.vote!.options.map((o) => o.id);
    expect(ids).toEqual(['opt-1', 'opt-2', 'opt-3', 'opt-4']);
    const wire = JSON.stringify(snap);
    expect(wire).not.toContain('opt-truth');
    expect(wire).not.toContain('opt-plant');
    expect(wire).not.toContain('opt-d1');
  });

  it('Critical #2: does not increment stats.plantTurns until reveal (zero wire diff leak)', () => {
    const now = 110_000;
    const room = make4PlayerRoom(now);
    updateSettings(room, 'p1', { enableGk: true, enableSpotlight: false, gkRoundSetting: 3 });
    startMatch(room, 'p1', now, deterministicRng);

    const plantId = room.currentRound!.plantPlayerId!;
    const nonPlantId = room.players.find((p) => p.id !== plantId)!.id;

    // During compose: all players still show plantTurns === 0
    const composeSnap = buildSnapshotForPlayer(room, nonPlantId, now);
    expect(composeSnap.players.every((p) => p.stats.plantTurns === 0)).toBe(true);

    submitCompose(room, plantId, 'Sneaky option', now + 100, deterministicRng);
    for (const p of room.players) {
      if (p.id !== plantId) submitCompose(room, p.id, 'hunch', now + 100, deterministicRng);
    }

    // During vote: still plantTurns === 0
    const voteSnap = buildSnapshotForPlayer(room, nonPlantId, now + 200);
    expect(voteSnap.players.every((p) => p.stats.plantTurns === 0)).toBe(true);

    // After reveal: Plant's plantTurns increments to 1
    const optId = room.currentRound!.options[0].id;
    for (const p of room.players) {
      if (p.id !== plantId) submitVote(room, p.id, optId, now + 300);
    }
    expect(room.phase).toBe('reveal');
    const revealSnap = buildSnapshotForPlayer(room, nonPlantId, now + 400);
    expect(revealSnap.players.find((p) => p.id === plantId)!.stats.plantTurns).toBe(1);
  });

  it('Critical #3: nextAlarmAt ignores already-expired 12s grace windows to prevent infinite DO alarm loops', () => {
    const now = 120_000;
    const room = make4PlayerRoom(now);
    updateSettings(room, 'p1', { enableGk: true, enableSpotlight: false, gkRoundSetting: 3 });
    startMatch(room, 'p1', now, deterministicRng);

    const plantId = room.currentRound!.plantPlayerId!;
    const offlineId = room.players.find((p) => p.id !== plantId)!.id;
    markDisconnected(room, offlineId, now + 1000);

    // At t+15s, offlineId's 12s grace window (now+13000) is ALREADY in the past, while phaseEndsAt is now+35000
    const alarm = nextAlarmAt(room, now + 15_000);
    expect(alarm).toBe(room.currentRound!.phaseEndsAt);
    expect(alarm!).toBeGreaterThan(now + 15_000);
  });

  it('Important #5: failed startMatch does not strand temporarily offline lobby player as spectator', () => {
    const now = 130_000;
    const room = createEmptyRoom('TEST', now);
    joinRoom(room, 'p1', 'Maya', 'trench', now);
    joinRoom(room, 'p2', 'Sam', 'fedora', now);
    joinRoom(room, 'p3', 'Zoe', 'shades', now);

    // p3 briefly disconnects, host clicks start -> fails (<3 connected)
    markDisconnected(room, 'p3', now + 500);
    expect(startMatch(room, 'p1', now + 600, deterministicRng).ok).toBe(false);
    expect(room.players.find((p) => p.id === 'p3')!.spectator).toBe(false);

    // p3 reconnects in lobby -> must remain active so match can start
    joinRoom(room, 'p3', 'Zoe', 'shades', now + 1000);
    expect(room.players.find((p) => p.id === 'p3')!.spectator).toBe(false);
    expect(buildSnapshotForPlayer(room, 'p1', now + 1000).canStart).toBe(true);
    expect(startMatch(room, 'p1', now + 1100, deterministicRng).ok).toBe(true);
  });

  it('Important #7: Spotlight reveal distinguishes system fallback winner from 0 votes cast', () => {
    const now = 140_000;
    const room = make4PlayerRoom(now);
    updateSettings(room, 'p1', { enableGk: false, enableSpotlight: true });
    startMatch(room, 'p1', now, deterministicRng);

    // Nobody submits -> compose times out -> 2 fallback options (authorId: null) injected
    tickRoom(room, now + 41_000, deterministicRng);
    expect(room.phase).toBe('vote');
    const fbOpt = room.currentRound!.options[0];
    expect(fbOpt.authorId).toBeNull();

    for (const p of room.players) {
      submitVote(room, p.id, fbOpt.id, now + 42_000);
    }
    expect(room.phase).toBe('reveal');
    const summary = room.currentRound!.revealSummary!;
    expect(summary.headline).toContain('HOUSE');
    expect(summary.subheadline).toContain('0 PTS');
  });
});
