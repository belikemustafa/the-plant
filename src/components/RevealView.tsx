import { useEffect } from 'react';
import type { RoomSnapshot } from '../../worker/types';
import { SpyAvatar } from './SpyArt';
import { playFoley } from '../utils/sound';

interface Props {
  snapshot: RoomSnapshot;
  onNextRound: () => void;
}

export function RevealView({ snapshot, onNextRound }: Props) {
  const reveal = snapshot.reveal!;
  const { summary } = reveal;

  useEffect(() => {
    playFoley(summary.winnerIds.includes(snapshot.yourPlayerId) ? 'win' : 'stamp');
  }, [reveal.roundNumber, snapshot.yourPlayerId, summary.winnerIds]);

  const playerMap = new Map(snapshot.players.map((p) => [p.id, p]));
  const heroPlayerId =
    summary.mode === 'gk' ? summary.plantPlayerId : summary.winnerIds[0];
  const heroPlayer = heroPlayerId ? playerMap.get(heroPlayerId) : null;

  // Sort options so the key reveals (Plant & Truth or Most Voted) appear at the top
  const sortedOptions = [...summary.options].sort((a, b) => {
    const rank = (opt: (typeof summary.options)[number]) => {
      if (summary.mode === 'gk') {
        if (opt.kind === 'plant') return 0;
        if (opt.kind === 'truth') return 1;
        return 2;
      }
      return opt.isWinner ? 0 : 1 - Math.min(0.5, opt.voterIds.length * 0.05);
    };
    return rank(a) - rank(b);
  });

  const sortedBoard = [...snapshot.players]
    .filter((p) => !p.spectator)
    .sort((a, b) => b.score - a.score);

  const isLastRound = reveal.roundNumber >= reveal.totalRounds;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
      {/* Top Bar */}
      <header className="sb-header" style={{ marginBottom: 8 }}>
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--sb-muted)' }}>
          CASE {String(reveal.roundNumber).padStart(2, '0')} OF{' '}
          {String(reveal.totalRounds).padStart(2, '0')}
        </span>
        <span
          style={{
            fontFamily: 'var(--font-display)',
            fontSize: 20,
            letterSpacing: '0.06em',
            color: 'var(--sb-parchment)'
          }}
        >
          CASE SUMMARY
        </span>
        <span className="sb-code-badge" style={{ fontSize: 12, padding: '4px 8px' }}>
          {snapshot.roomCode}
        </span>
      </header>

      {/* Hero Medallion & Headline */}
      <section className="reveal-hero">
        {heroPlayer && (
          <SpyAvatar avatarId={heroPlayer.avatarId} size={78} ringColor="#D93829" />
        )}
        <div style={{ minWidth: 0 }}>
          <h2 className="reveal-headline">
            {summary.headline.split(' ').map((word, idx) => (
              <span
                key={idx}
                className={idx === 0 ? 'reveal-headline-accent' : undefined}
              >
                {word}{' '}
              </span>
            ))}
          </h2>
          <span className="reveal-sub-pill">{summary.subheadline}</span>
        </div>
      </section>

      {/* Stamped Option Breakdown */}
      <section>
        {sortedOptions.map((opt) => {
          const isPlantCard = opt.kind === 'plant';
          const isTruthCard = opt.kind === 'truth';
          const isMostVoted = summary.mode === 'spotlight' && opt.isWinner;

          // In GK, hide 0-vote built-in decoys to keep mobile view crisp & punchy
          if (summary.mode === 'gk' && opt.kind === 'decoy' && opt.voterIds.length === 0) {
            return null;
          }

          const stampLabel = isPlantCard
            ? 'THE PLANT'
            : isTruthCard
              ? 'THE TRUTH'
              : isMostVoted
                ? 'MOST VOTED'
                : opt.kind === 'decoy'
                  ? 'DECOY'
                  : opt.authorName
                    ? opt.authorName.toUpperCase()
                    : 'ENTRY';

          const stampClass =
            isPlantCard || isMostVoted
              ? 'reveal-stamp-crimson'
              : isTruthCard
                ? 'reveal-stamp-ochre'
                : 'reveal-stamp-ink';

          const voterLabel = isPlantCard
            ? 'FOOLED:'
            : isTruthCard
              ? 'SPOTTED BY:'
              : 'VOTED BY:';

          return (
            <div key={opt.id} className="reveal-card">
              <div className="reveal-card-top">
                <div style={{ minWidth: 0 }}>
                  <div
                    style={{
                      fontFamily: 'var(--font-mono)',
                      fontSize: 11,
                      fontWeight: 800,
                      opacity: 0.65,
                      marginBottom: 2
                    }}
                  >
                    {opt.labelNumber}
                    {opt.authorName ? ` · BY ${opt.authorName.toUpperCase()}` : ''}
                  </div>
                  <div style={{ fontSize: 15, fontWeight: 700, lineHeight: 1.25 }}>
                    {opt.disguisedText}
                  </div>
                </div>
                <span className={`reveal-stamp ${stampClass}`}>{stampLabel}</span>
              </div>

              <div className="voter-row">
                <span>{voterLabel}</span>
                {opt.voterIds.length === 0 ? (
                  <span style={{ opacity: 0.55 }}>NOBODY</span>
                ) : (
                  opt.voterIds.map((vid, idx) => (
                    <span
                      key={vid}
                      className={`voter-chip ${
                        isPlantCard
                          ? idx % 2 === 0
                            ? 'voter-chip-crimson'
                            : 'voter-chip-ochre'
                          : ''
                      }`}
                    >
                      {playerMap.get(vid)?.name ?? 'AGENT'}
                    </span>
                  ))
                )}
              </div>
            </div>
          );
        })}
      </section>

      {/* Compact Leaderboard */}
      <section className="leader-list" aria-label="Leaderboard">
        {sortedBoard.map((p, idx) => {
          const delta = summary.pointsAwarded[p.id] ?? 0;
          return (
            <div key={p.id} className={`leader-row ${idx === 0 ? 'is-top' : ''}`}>
              <div className="leader-left">
                <span>{idx + 1}.</span>
                <span>{p.name}</span>
              </div>
              <div>
                {delta > 0 && <span className="leader-delta">+{delta}</span>}
                <span className="leader-score">{p.score}</span>
              </div>
            </div>
          );
        })}
      </section>

      <div className="spacer" />

      {snapshot.youAreHost ? (
        <button
          type="button"
          className="sb-btn sb-btn-crimson"
          onClick={() => {
            playFoley('stamp');
            onNextRound();
          }}
        >
          {isLastRound ? 'VIEW FINAL PODIUM' : 'NEXT CASE'}
        </button>
      ) : (
        <div className="status-strip status-strip-dark">
          WAITING FOR HOST TO OPEN {isLastRound ? 'FINAL PODIUM' : 'NEXT CASE'}
        </div>
      )}
    </div>
  );
}
