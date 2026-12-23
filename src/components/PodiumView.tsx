import { useEffect } from 'react';
import type { RoomSnapshot } from '../../worker/types';
import { SpyAvatar } from './SpyArt';
import { playFoley } from '../utils/sound';

interface Props {
  snapshot: RoomSnapshot;
  onPlayAgain: () => void;
  onLeaveRoom: () => void;
}

export function PodiumView({ snapshot, onPlayAgain, onLeaveRoom }: Props) {
  useEffect(() => {
    playFoley('win');
  }, []);

  const ranked = [...snapshot.players]
    .filter((p) => !p.spectator)
    .sort((a, b) => b.score - a.score);
  const top = ranked[0];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
      <header className="sb-header">
        <div className="sb-wordmark-inline">
          CASE <span>CLOSED</span>
        </div>
        <span className="sb-code-badge">{snapshot.roomCode}</span>
      </header>

      {top && (
        <section
          className="cut-card"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 14,
            marginBottom: 14,
            boxShadow: '6px 6px 0 var(--sb-ochre)'
          }}
        >
          <SpyAvatar avatarId={top.avatarId} size={76} ringColor="#D93829" />
          <div>
            <div
              style={{
                fontFamily: 'var(--font-mono)',
                fontSize: 10,
                fontWeight: 800,
                letterSpacing: '0.12em',
                color: 'var(--sb-crimson)'
              }}
            >
              TOP SECRET WINNER
            </div>
            <div
              style={{
                fontFamily: 'var(--font-display)',
                fontSize: 34,
                lineHeight: 0.98,
                textTransform: 'uppercase'
              }}
            >
              {top.name}
            </div>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 15, fontWeight: 800 }}>
              {top.score} PTS
            </div>
          </div>
        </section>
      )}

      {/* Final Standings */}
      <section className="leader-list" style={{ marginTop: 0 }}>
        {ranked.map((p, idx) => (
          <div key={p.id} className={`leader-row ${idx === 0 ? 'is-top' : ''}`}>
            <div className="leader-left">
              <span>{idx + 1}.</span>
              <SpyAvatar avatarId={p.avatarId} size={30} />
              <span>{p.name}</span>
            </div>
            <span className="leader-score">{p.score} PTS</span>
          </div>
        ))}
      </section>

      {/* Match Superlatives */}
      {snapshot.awards.length > 0 && (
        <section style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 14 }}>
          {snapshot.awards.map((award) => (
            <div
              key={award.title}
              className="settings-strip"
              style={{
                marginBottom: 0,
                display: 'flex',
                alignItems: 'center',
                gap: 10
              }}
            >
              <SpyAvatar avatarId={award.avatarId} size={40} />
              <div>
                <div
                  style={{
                    fontFamily: 'var(--font-display)',
                    fontSize: 16,
                    letterSpacing: '0.05em',
                    color: 'var(--sb-ochre)'
                  }}
                >
                  {award.title} — {award.playerName.toUpperCase()}
                </div>
                <div style={{ fontSize: 12, color: 'var(--sb-parchment)', opacity: 0.85 }}>
                  {award.detail}
                </div>
              </div>
            </div>
          ))}
        </section>
      )}

      <div className="spacer" />

      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {snapshot.youAreHost ? (
          <button
            type="button"
            className="sb-btn sb-btn-ochre"
            onClick={() => {
              playFoley('stamp');
              onPlayAgain();
            }}
          >
            PLAY AGAIN (SAME ROOM)
          </button>
        ) : (
          <div className="status-strip status-strip-dark">
            WAITING FOR HOST TO START A NEW MATCH
          </div>
        )}
        <button
          type="button"
          className="sb-btn sb-btn-dark sb-btn-sm"
          onClick={() => {
            playFoley('tap');
            onLeaveRoom();
          }}
        >
          EXIT ROOM
        </button>
      </div>
    </div>
  );
}
