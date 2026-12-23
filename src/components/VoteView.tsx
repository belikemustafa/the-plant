import { useState } from 'react';
import type { RoomSnapshot } from '../../worker/types';
import { ClueIcon, ShhhIcon } from './SpyArt';
import { playFoley } from '../utils/sound';

interface Props {
  snapshot: RoomSnapshot;
  secondsLeft: number;
  onSubmitVote: (optionId: string) => void;
  onForceAdvance: () => void;
}

export function VoteView({ snapshot, secondsLeft, onSubmitVote, onForceAdvance }: Props) {
  const vote = snapshot.vote!;
  const [selectedId, setSelectedId] = useState<string | null>(vote.myVoteOptionId);

  const activeSelection = vote.myVoteOptionId ?? selectedId;
  const hasLocked = Boolean(vote.myVoteOptionId);
  const caseNum = String(vote.roundNumber).padStart(2, '0');
  const caseLabel =
    vote.mode === 'gk'
      ? `CASE ${caseNum}: GENERAL KNOWLEDGE`
      : `CASE ${caseNum}: ABOUT ${(vote.targetPlayerName ?? 'AGENT').toUpperCase()}`;

  const timerText = `0:${String(secondsLeft).padStart(2, '0')}`;

  const handleLockVote = () => {
    if (!activeSelection || hasLocked || !vote.canVote) return;
    playFoley('stamp');
    onSubmitVote(activeSelection);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
      {/* Compact Header */}
      <header className="sb-header">
        <div className="sb-wordmark-inline">
          THE <span>PLANT</span>
        </div>
        <div className="sb-header-right">
          <span className="sb-code-badge">{snapshot.roomCode}</span>
          <span className={`sb-timer-badge ${secondsLeft <= 6 ? 'is-urgent' : ''}`}>
            {timerText}
          </span>
        </div>
      </header>

      {/* Poker Face Banner for GK Secret Plant */}
      {vote.pokerFace && (
        <div className="role-banner role-banner-crimson" style={{ marginBottom: 8 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <ShhhIcon size={32} />
            <div>
              <div className="role-banner-kicker">POKER FACE ACTIVE</div>
              <div className="role-banner-title">YOU SIT THIS ROUND OUT</div>
            </div>
          </div>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: 12, fontWeight: 800 }}>
            {vote.votedCount}/{vote.expectedVoterCount}
          </span>
        </div>
      )}

      {/* Tilted Case Dossier */}
      <div className="dossier-folder" style={{ marginTop: 6 }}>
        <span className="dossier-tab dossier-tab-crimson">{caseLabel}</span>
        <div className="dossier-body">
          <p className="dossier-question">{vote.prompt}</p>
        </div>
      </div>

      {/* Vertical Stack of Numbered Clue Cards */}
      <div className="clue-stack">
        {vote.options.map((opt) => {
          const isSelected = activeSelection === opt.id;
          const lockedOut = !vote.canVote || hasLocked || opt.isMine;

          return (
            <button
              key={opt.id}
              type="button"
              disabled={lockedOut}
              className={`clue-card ${isSelected ? 'is-selected' : ''} ${
                opt.isMine ? 'is-locked-mine' : ''
              }`}
              onClick={() => {
                playFoley('tap');
                setSelectedId(opt.id);
              }}
            >
              <span className="clue-num">{opt.labelNumber}</span>
              <div>
                <div className="clue-copy">{opt.disguisedText}</div>
                {opt.isMine && (
                  <span className="clue-mine-tag">
                    {vote.pokerFace ? 'YOUR BAIT — LOCKED' : 'YOUR ENTRY — LOCKED'}
                  </span>
                )}
                {isSelected && hasLocked && (
                  <span className="clue-mine-tag" style={{ background: 'var(--sb-crimson)', color: '#fff' }}>
                    LOCKED VOTE
                  </span>
                )}
              </div>
              <span className="clue-icon-wrap">
                <ClueIcon iconId={opt.iconId} size={34} />
              </span>
            </button>
          );
        })}
      </div>

      <div className="spacer" />

      {/* Status Strip */}
      <div className="status-strip">
        {vote.mode === 'gk'
          ? `1 PLAYER IS SECRETLY SITTING OUT · ${vote.votedCount}/${vote.expectedVoterCount} VOTED`
          : `PICK YOUR FAVORITE — MOST VOTED WINS · ${vote.votedCount}/${vote.expectedVoterCount} VOTED`}
      </div>

      {/* Bottom CTA */}
      {vote.spectator ? (
        <div className="status-strip status-strip-dark">SPECTATING LIVE VOTE</div>
      ) : vote.pokerFace ? (
        <div className="status-strip status-strip-dark">
          IF ANYONE PICKS YOUR BAIT, YOU WIN THE ROUND
        </div>
      ) : hasLocked ? (
        <div className="status-strip status-strip-dark">
          SUSPICION LOCKED — WAITING FOR OTHER AGENTS
        </div>
      ) : (
        <button
          type="button"
          className="sb-btn sb-btn-crimson"
          disabled={!activeSelection}
          onClick={handleLockVote}
        >
          LOCK IN VOTE
        </button>
      )}

      {snapshot.youAreHost && (
        <div style={{ textAlign: 'center', marginTop: 10 }}>
          <button
            type="button"
            className="sb-chip"
            onClick={() => {
              playFoley('tap');
              onForceAdvance();
            }}
          >
            REVEAL NOW
          </button>
        </div>
      )}
    </div>
  );
}
