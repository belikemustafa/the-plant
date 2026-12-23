import { useState } from 'react';
import type { RoomSettings, RoomSnapshot, ToneTag } from '../../worker/types';
import { QrCode } from './QrCode';
import { SoundIcon, SpyAvatar } from './SpyArt';
import { playFoley } from '../utils/sound';

interface Props {
  snapshot: RoomSnapshot;
  muted: boolean;
  onToggleMute: () => void;
  onUpdateSettings: (patch: Partial<RoomSettings>) => void;
  onStartMatch: () => void;
  onLeaveRoom: () => void;
}

const ALL_TONES: Array<{ id: ToneTag; label: string }> = [
  { id: 'general', label: 'General' },
  { id: 'funny', label: 'Funny' },
  { id: 'personal', label: 'Personal' },
  { id: 'naughty', label: 'Naughty' }
];

const GK_ROUND_OPTIONS: Array<{ value: RoomSettings['gkRoundSetting']; label: string }> = [
  { value: 'auto', label: 'Auto (1/Player)' },
  { value: 3, label: '3' },
  { value: 5, label: '5' },
  { value: 7, label: '7' }
];

export function LobbyView({
  snapshot,
  muted,
  onToggleMute,
  onUpdateSettings,
  onStartMatch,
  onLeaveRoom
}: Props) {
  const [copied, setCopied] = useState(false);

  const inviteUrl = `${window.location.origin}/?room=${snapshot.roomCode}`;
  const isHost = snapshot.youAreHost;
  const needed = Math.max(0, 3 - snapshot.activeConnectedCount);

  const handleCopyInvite = async () => {
    playFoley('tap');
    try {
      if (navigator.share) {
        await navigator.share({
          title: 'Join THE PLANT',
          text: `Join my room in THE PLANT — code ${snapshot.roomCode}`,
          url: inviteUrl
        });
        return;
      }
    } catch {
      // User canceled share sheet or unsupported; fall back to clipboard
    }

    try {
      await navigator.clipboard.writeText(inviteUrl);
    } catch {
      // Fallback copy via temporary input
      const el = document.createElement('input');
      el.value = inviteUrl;
      document.body.appendChild(el);
      el.select();
      document.execCommand('copy');
      el.remove();
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };

  const toggleGk = () => {
    if (!isHost) return;
    if (snapshot.settings.enableGk && !snapshot.settings.enableSpotlight) return;
    playFoley('tap');
    onUpdateSettings({ enableGk: !snapshot.settings.enableGk });
  };

  const toggleSpotlight = () => {
    if (!isHost) return;
    if (snapshot.settings.enableSpotlight && !snapshot.settings.enableGk) return;
    playFoley('tap');
    onUpdateSettings({ enableSpotlight: !snapshot.settings.enableSpotlight });
  };

  const toggleTone = (tone: ToneTag) => {
    if (!isHost) return;
    const exists = snapshot.settings.tones.includes(tone);
    if (exists && snapshot.settings.tones.length === 1) return;
    playFoley('tap');
    const next = exists
      ? snapshot.settings.tones.filter((t) => t !== tone)
      : [...snapshot.settings.tones, tone];
    onUpdateSettings({ tones: next });
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
      {/* Top Header */}
      <header className="sb-header">
        <div className="sb-wordmark" onClick={onLeaveRoom} role="button" tabIndex={0}>
          <span className="sb-wordmark-top">THE</span>
          <span className="sb-wordmark-bottom">PLANT</span>
        </div>
        <div className="sb-header-right">
          <div className={`sb-ready-pill ${snapshot.canStart ? '' : 'is-waiting'}`}>
            {snapshot.activeConnectedCount} / 3 MIN
          </div>
          <button
            type="button"
            className="sb-icon-btn"
            aria-label={muted ? 'Unmute sound' : 'Mute sound'}
            onClick={onToggleMute}
          >
            <SoundIcon muted={muted} />
          </button>
        </div>
      </header>

      {/* Perforated Studio Pass Ticket */}
      <section className="studio-pass">
        <div className="studio-pass-head">STUDIO PASS — ENTRANCE PERMIT</div>
        <div className="studio-pass-body">
          <div className="qr-bracket">
            <QrCode value={inviteUrl} size={102} />
          </div>
          <div className="pass-code-col">
            <div className="pass-code-label">ROOM CODE</div>
            <div className="pass-code-value">{snapshot.roomCode}</div>
            <div className="pass-code-hint">Scan QR or open link on phone</div>
          </div>
        </div>
        <button
          type="button"
          className="sb-btn sb-btn-crimson sb-btn-sm"
          onClick={handleCopyInvite}
        >
          {copied ? 'INVITE LINK COPIED' : 'COPY INVITE LINK'}
        </button>
      </section>

      {/* Spy Silhouette Roster */}
      <section className="agent-roster" aria-label="Players in room">
        {snapshot.players.map((p) => (
          <div key={p.id} className={`agent-slot ${p.connected ? '' : 'is-offline'}`}>
            <SpyAvatar
              avatarId={p.avatarId}
              size={58}
              ringColor={p.id === snapshot.yourPlayerId ? '#E3A638' : undefined}
            />
            <span className="agent-name">{p.name}</span>
            {p.isHost && <span className="agent-subtag">HOST</span>}
            {!p.isHost && p.id === snapshot.yourPlayerId && <span className="agent-subtag">YOU</span>}
          </div>
        ))}
      </section>

      {/* Category Selection Cards */}
      <section className="cat-pair">
        <button
          type="button"
          className={`cat-tile ${snapshot.settings.enableGk ? '' : 'is-off'}`}
          disabled={!isHost}
          onClick={toggleGk}
        >
          {snapshot.settings.enableGk && <span className="cat-check-corner">ON</span>}
          <span className="cat-tile-title">
            GENERAL <span className="cat-tile-accent-red">KNOWLEDGE</span>
          </span>
          <span className="cat-tile-desc">1 secret Plant adds a 4th fake answer</span>
        </button>

        <button
          type="button"
          className={`cat-tile ${snapshot.settings.enableSpotlight ? '' : 'is-off'}`}
          disabled={!isHost}
          onClick={toggleSpotlight}
        >
          {snapshot.settings.enableSpotlight && <span className="cat-check-corner">ON</span>}
          <span className="cat-tile-title">
            ABOUT A <span className="cat-tile-accent-ochre">PLAYER</span>
          </span>
          <span className="cat-tile-desc">1 case per agent · everyone writes &amp; votes</span>
        </button>
      </section>

      {/* About-a-Player Tone Filter */}
      {snapshot.settings.enableSpotlight && (
        <section className="settings-strip">
          <div className="settings-label">
            <span>ABOUT A PLAYER TONES</span>
            <span>{isHost ? 'TAP TO TOGGLE' : 'HOST SETS'}</span>
          </div>
          <div className="chip-row">
            {ALL_TONES.map((t) => {
              const on = snapshot.settings.tones.includes(t.id);
              return (
                <button
                  key={t.id}
                  type="button"
                  disabled={!isHost}
                  className={`sb-chip ${on ? 'is-on' : ''} ${t.id === 'naughty' ? 'is-naughty' : ''}`}
                  onClick={() => toggleTone(t.id)}
                >
                  {t.label}
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* GK Round Count */}
      {snapshot.settings.enableGk && (
        <section className="settings-strip">
          <div className="settings-label">
            <span>GENERAL KNOWLEDGE CASES</span>
            <span>SECRET PLANT ROTATES</span>
          </div>
          <div className="chip-row">
            {GK_ROUND_OPTIONS.map((opt) => (
              <button
                key={String(opt.value)}
                type="button"
                disabled={!isHost}
                className={`sb-chip ${snapshot.settings.gkRoundSetting === opt.value ? 'is-on' : ''}`}
                onClick={() => {
                  playFoley('tap');
                  onUpdateSettings({ gkRoundSetting: opt.value });
                }}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </section>
      )}

      <div className="spacer" />

      {isHost ? (
        <button
          type="button"
          className="sb-btn sb-btn-ochre"
          disabled={!snapshot.canStart}
          onClick={() => {
            playFoley('stamp');
            onStartMatch();
          }}
        >
          {snapshot.canStart
            ? 'START CASE 01'
            : `WAITING FOR ${needed} MORE AGENT${needed === 1 ? '' : 'S'}`}
        </button>
      ) : (
        <div className="status-strip status-strip-dark">
          {snapshot.canStart
            ? 'READY — WAITING FOR HOST TO START CASE 01'
            : `NEED ${needed} MORE AGENT${needed === 1 ? '' : 'S'} TO BEGIN`}
        </div>
      )}
    </div>
  );
}
