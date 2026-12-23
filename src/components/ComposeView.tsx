import { useState, type FormEvent } from 'react';
import { disguiseSinglePreview } from '../../worker/disguise';
import type { RoomSnapshot } from '../../worker/types';
import { ClueIcon, ShhhIcon } from './SpyArt';
import { playFoley } from '../utils/sound';

interface Props {
  snapshot: RoomSnapshot;
  secondsLeft: number;
  onSubmitCompose: (text: string) => void;
  onForceAdvance: () => void;
}

export function ComposeView({ snapshot, secondsLeft, onSubmitCompose, onForceAdvance }: Props) {
  const compose = snapshot.compose!;
  const [text, setText] = useState('');

  const playerNames = snapshot.players.map((p) => p.name);
  const preview = disguiseSinglePreview(
    text.trim() || 'your funky disguised answer appears here',
    compose.disguiseStyle,
    compose.previewSlotIndex,
    playerNames
  );

  const isPlant = compose.role === 'plant';
  const isDecoy = compose.role === 'decoy';
  const isSpectator = compose.role === 'spectator';

  const caseNum = String(compose.roundNumber).padStart(2, '0');
  const caseLabel =
    compose.mode === 'gk'
      ? `CASE ${caseNum}: GENERAL KNOWLEDGE`
      : `CASE ${caseNum}: ABOUT ${(compose.targetPlayerName ?? 'AGENT').toUpperCase()}`;

  const timerText = `0:${String(secondsLeft).padStart(2, '0')}`;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!text.trim() || compose.hasSubmitted || isSpectator) return;
    playFoley('stamp');
    onSubmitCompose(text.trim());
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
      {/* Top Role Banner */}
      {isPlant && (
        <div className="role-banner role-banner-crimson">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <ShhhIcon size={34} />
            <div>
              <div className="role-banner-kicker">TOP SECRET — ONLY YOU SEE THIS</div>
              <div className="role-banner-title">YOU ARE THE PLANT</div>
            </div>
          </div>
          <div className={`sb-timer-badge ${secondsLeft <= 7 ? 'is-urgent' : ''}`}>{timerText}</div>
        </div>
      )}

      {isDecoy && (
        <div className="role-banner role-banner-ochre">
          <div>
            <div className="role-banner-kicker">FIELD CHECK — KEEP HANDS BUSY</div>
            <div className="role-banner-title">TYPE A WILD GUESS</div>
          </div>
          <div className={`sb-timer-badge ${secondsLeft <= 7 ? 'is-urgent' : ''}`}>{timerText}</div>
        </div>
      )}

      {compose.role === 'spotlight' && (
        <div className="role-banner role-banner-ochre">
          <div>
            <div className="role-banner-kicker">
              ABOUT A PLAYER · {(compose.tone ?? 'funny').toUpperCase()}
            </div>
            <div className="role-banner-title">WRITE YOUR BEST ANSWER</div>
          </div>
          <div className={`sb-timer-badge ${secondsLeft <= 7 ? 'is-urgent' : ''}`}>{timerText}</div>
        </div>
      )}

      {isSpectator && (
        <div className="role-banner role-banner-dark">
          <div>
            <div className="role-banner-kicker">SPECTATOR DESK · LIVE CASE</div>
            <div className="role-banner-title">AGENTS ARE TYPING</div>
          </div>
          <div className="sb-timer-badge">{timerText}</div>
        </div>
      )}

      {/* Tilted Case Dossier Card */}
      <div className="dossier-folder">
        <span className={`dossier-tab ${compose.mode === 'spotlight' ? 'dossier-tab-crimson' : ''}`}>
          {caseLabel}
        </span>
        <div className="dossier-body">
          <p className="dossier-question">{compose.prompt}</p>
        </div>
      </div>

      {/* Submission Form or Locked Waiting State */}
      {isSpectator ? (
        <div className="cut-card" style={{ textAlign: 'center', marginTop: 8 }}>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: 22, marginBottom: 4 }}>
            OBSERVATION MODE
          </div>
          <p style={{ margin: 0, fontSize: 13, fontWeight: 600 }}>
            {compose.submittedCount} of {compose.expectedCount} agents have locked in. You will join as an active player on Play Again.
          </p>
        </div>
      ) : compose.hasSubmitted ? (
        <div className="cut-card" style={{ textAlign: 'center', marginTop: 8 }}>
          <div
            style={{
              fontFamily: 'var(--font-display)',
              fontSize: 26,
              color: isPlant ? 'var(--sb-crimson)' : 'var(--sb-ink)',
              marginBottom: 4
            }}
          >
            {isPlant ? 'FAKE PLANTED IN THE DOSSIER' : 'ENTRY LOCKED IN'}
          </div>
          <p style={{ margin: '0 0 10px', fontSize: 13, fontWeight: 600 }}>
            Keep a straight face — waiting for the rest of the room ({compose.submittedCount}/
            {compose.expectedCount}).
          </p>
          {isPlant && (
            <div
              style={{
                background: '#e5d8bf',
                padding: '8px 10px',
                fontSize: 12,
                fontWeight: 700
              }}
            >
              Next phase: You sit out voting while everyone tries to spot the truth.
            </div>
          )}
        </div>
      ) : (
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column' }}>
          <div className="input-panel">
            <div className="input-label-row">
              <span>
                {isPlant && (
                  <>
                    TYPE <span className="input-label-accent">1 FAKE ANSWER</span>
                  </>
                )}
                {isDecoy && (
                  <>
                    TYPE <span className="input-label-accent">YOUR HUNCH</span>
                  </>
                )}
                {compose.role === 'spotlight' && (
                  <>
                    TYPE <span className="input-label-accent">YOUR OPTION</span>
                  </>
                )}
              </span>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, opacity: 0.6 }}>
                {text.length}/90
              </span>
            </div>
            <input
              className="sb-input"
              placeholder={
                isPlant
                  ? 'Make it believable...'
                  : isDecoy
                    ? 'Quick guess (keeps the Plant hidden)...'
                    : `Write your funniest answer about ${compose.targetPlayerName ?? 'them'}...`
              }
              value={text}
              maxLength={90}
              onChange={(e) => setText(e.target.value)}
              autoComplete="off"
              autoFocus
            />
          </div>

          {/* Live Auto-Disguise Preview */}
          {(isPlant || compose.role === 'spotlight') && (
            <div className="disguise-preview">
              <div style={{ minWidth: 0 }}>
                <div className="disguise-kicker">
                  <span>AUTO-DISGUISE</span> PREVIEW
                </div>
                <div className="disguise-text">{preview.disguisedText}</div>
              </div>
              <div className="clue-icon-wrap">
                <ClueIcon iconId={preview.iconId} size={36} />
              </div>
            </div>
          )}

          <p className="footer-note">
            {isPlant
              ? "OTHER PLAYERS SEE A DECOY SCREEN — NO ONE KNOWS IT'S YOU"
              : isDecoy
                ? 'SOMEONE IS SECRETLY PLANTING A FAKE RIGHT NOW — EVERYONE TYPES TOGETHER'
                : 'ALL ANSWERS GET FUNKY-DISGUISED SO NO ONE KNOWS WHO WROTE WHAT'}
          </p>

          <button type="submit" className="sb-btn sb-btn-ochre" disabled={!text.trim()}>
            {isPlant
              ? 'PLANT MY FAKE'
              : isDecoy
                ? 'LOCK IN HUNCH'
                : 'PLANT MY ANSWER'}
          </button>
        </form>
      )}

      <div className="spacer" />

      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginTop: 12,
          gap: 10
        }}
      >
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--sb-muted)' }}>
          ROUND {compose.roundNumber}/{compose.totalRounds} · {compose.submittedCount}/
          {compose.expectedCount} LOCKED
        </span>
        {snapshot.youAreHost && (
          <button
            type="button"
            className="sb-chip"
            onClick={() => {
              playFoley('tap');
              onForceAdvance();
            }}
          >
            SKIP TIMER
          </button>
        )}
      </div>
    </div>
  );
}
