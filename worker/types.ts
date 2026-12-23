export type RoundMode = 'gk' | 'spotlight';

export type ToneTag = 'general' | 'funny' | 'personal' | 'naughty';

export type Phase = 'lobby' | 'compose' | 'vote' | 'reveal' | 'finished';

export type DisguiseStyleId =
  | 'spy-rumor'
  | 'tabloid-leak'
  | 'deadpan-dossier'
  | 'noir-whisper'
  | 'chaos-stamp';

export type ClueIconId =
  | 'fedora'
  | 'magnifying-glass'
  | 'envelope'
  | 'dossier'
  | 'key'
  | 'fingerprint'
  | 'briefcase'
  | 'camera'
  | 'coffee'
  | 'pizza'
  | 'bowl'
  | 'toothbrush'
  | 'plant'
  | 'crown'
  | 'globe'
  | 'music'
  | 'coin'
  | 'bolt'
  | 'paw'
  | 'phone';

export type SpyAvatarId =
  | 'trench'
  | 'shades'
  | 'beret'
  | 'fedora'
  | 'bob'
  | 'collar'
  | 'scarf'
  | 'monocle';

export interface PlayerRecord {
  id: string;
  name: string;
  avatarId: SpyAvatarId;
  isHost: boolean;
  connected: boolean;
  disconnectedAt: number | null;
  spectator: boolean;
  score: number;
  stats: {
    plantTurns: number;
    playersFooled: number;
    spotlightWins: number;
    spotlightVotesWon: number;
    truthsSpotted: number;
  };
}

export interface RoomSettings {
  enableGk: boolean;
  enableSpotlight: boolean;
  tones: ToneTag[];
  gkRoundSetting: 'auto' | 3 | 5 | 7;
}

export interface GkQuestion {
  id: string;
  prompt: string;
  correctAnswer: string;
  decoys: [string, string];
  fallbackDecoy: string;
}

export interface SpotlightPrompt {
  id: string;
  tone: ToneTag;
  template: string;
}

export interface ScheduledRound {
  mode: RoundMode;
  targetPlayerId?: string;
}

export interface InternalOption {
  id: string;
  labelNumber: string; // "01", "02", ...
  rawText: string;
  disguisedText: string;
  iconId: ClueIconId;
  kind: 'truth' | 'decoy' | 'plant' | 'spotlight';
  authorId: string | null; // playerId for 'plant' or 'spotlight', null for built-in
  autoPlanted?: boolean;
}

export interface RoundState {
  roundNumber: number; // 1-indexed
  totalRounds: number;
  mode: RoundMode;
  questionId: string;
  prompt: string;
  tone?: ToneTag;
  targetPlayerId?: string;
  targetPlayerName?: string;
  disguiseStyle: DisguiseStyleId;
  seed: number;
  phaseEndsAt: number;
  // GK-only secret fields (never sent before reveal)
  plantPlayerId?: string;
  correctAnswerRaw?: string;
  builtInDecoys?: [string, string];
  fallbackDecoy?: string;
  // Compose submissions: playerId -> raw text
  // In GK, non-Plant entries are tracked in decoySubmittedIds only (text discarded)
  plantSubmissionRaw?: string | null;
  decoySubmittedIds: string[];
  spotlightSubmissions: Record<string, string>;
  // Vote state (built when transitioning compose -> vote)
  options: InternalOption[];
  votes: Record<string, string>; // voterId -> optionId
  // Reveal summary (computed on entering reveal)
  revealSummary?: RoundRevealSummary;
}

export interface RoundRevealSummary {
  mode: RoundMode;
  headline: string;
  subheadline: string;
  winnerIds: string[];
  pointsAwarded: Record<string, number>;
  plantPlayerId?: string;
  plantFooledCount?: number;
  autoPlanted?: boolean;
  correctOptionId?: string;
  topVoteCount?: number;
  winningOptionIds?: string[];
  options: Array<{
    id: string;
    labelNumber: string;
    disguisedText: string;
    rawText: string;
    iconId: ClueIconId;
    kind: InternalOption['kind'];
    authorId: string | null;
    authorName: string | null;
    voterIds: string[];
    isWinner: boolean;
  }>;
}

export interface InternalRoom {
  roomCode: string;
  createdAt: number;
  phase: Phase;
  settings: RoomSettings;
  players: PlayerRecord[];
  usedGkIds: string[];
  usedSpotlightIds: string[];
  schedule: ScheduledRound[];
  completedRounds: number;
  deferredSpotlightPlayerIds: string[];
  currentRound: RoundState | null;
  underMinPause: boolean;
  pausedRemainingMs: number | null;
  ignoreUnderMinForMatch: boolean;
}

/* =========================================================
   CLIENT-FACING FILTERED SNAPSHOT (STRICT PRIVACY CONTRACT)
   ========================================================= */

export interface SnapshotPlayer {
  id: string;
  name: string;
  avatarId: SpyAvatarId;
  isHost: boolean;
  connected: boolean;
  spectator: boolean;
  score: number;
  stats: PlayerRecord['stats'];
}

export interface SnapshotComposeState {
  roundNumber: number;
  totalRounds: number;
  mode: RoundMode;
  prompt: string;
  tone?: ToneTag;
  targetPlayerName?: string;
  disguiseStyle: DisguiseStyleId;
  previewSlotIndex: number;
  role: 'plant' | 'decoy' | 'spotlight' | 'spectator';
  hasSubmitted: boolean;
  submittedCount: number;
  expectedCount: number;
  phaseEndsAt: number;
}

export interface SnapshotVoteOption {
  id: string;
  labelNumber: string;
  disguisedText: string;
  iconId: ClueIconId;
  isMine: boolean;
}

export interface SnapshotVoteState {
  roundNumber: number;
  totalRounds: number;
  mode: RoundMode;
  prompt: string;
  tone?: ToneTag;
  targetPlayerName?: string;
  disguiseStyle: DisguiseStyleId;
  canVote: boolean;
  pokerFace: boolean;
  spectator: boolean;
  myVoteOptionId: string | null;
  votedCount: number;
  expectedVoterCount: number;
  phaseEndsAt: number;
  options: SnapshotVoteOption[];
}

export interface SnapshotRevealState {
  roundNumber: number;
  totalRounds: number;
  mode: RoundMode;
  prompt: string;
  tone?: ToneTag;
  targetPlayerName?: string;
  summary: RoundRevealSummary;
}

export interface PodiumAward {
  title: string;
  playerId: string;
  playerName: string;
  avatarId: SpyAvatarId;
  detail: string;
}

export interface RoomSnapshot {
  roomCode: string;
  now: number;
  phase: Phase;
  yourPlayerId: string;
  youAreHost: boolean;
  youAreSpectator: boolean;
  settings: RoomSettings;
  players: SnapshotPlayer[];
  activeConnectedCount: number;
  canStart: boolean;
  underMinPause: boolean;
  compose: SnapshotComposeState | null;
  vote: SnapshotVoteState | null;
  reveal: SnapshotRevealState | null;
  awards: PodiumAward[];
}

/* =========================================================
   WEBSOCKET PROTOCOL MESSAGES
   ========================================================= */

export type ClientMessage =
  | {
      type: 'join';
      playerId: string;
      name: string;
      avatarId: SpyAvatarId;
    }
  | {
      type: 'update_profile';
      name: string;
      avatarId: SpyAvatarId;
    }
  | {
      type: 'update_settings';
      patch: Partial<RoomSettings>;
    }
  | {
      type: 'start_match';
    }
  | {
      type: 'submit_compose';
      text: string;
    }
  | {
      type: 'submit_vote';
      optionId: string;
    }
  | {
      type: 'next_round';
    }
  | {
      type: 'host_control';
      action: 'force_advance' | 'keep_playing' | 'end_case' | 'play_again';
    }
  | {
      type: 'ping';
    };

export type ServerMessage =
  | {
      type: 'state';
      snapshot: RoomSnapshot;
    }
  | {
      type: 'error';
      message: string;
    }
  | {
      type: 'pong';
    };
