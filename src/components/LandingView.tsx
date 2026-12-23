import { useState, type FormEvent } from 'react';
import type { SpyAvatarId } from '../../worker/types';
import { SPY_AVATARS, SpyAvatar } from './SpyArt';
import { playFoley } from '../utils/sound';

interface Props {
  initialRoomCode: string;
  initialName: string;
  initialAvatar: SpyAvatarId;
  busy: boolean;
  onCreateRoom: (name: string, avatarId: SpyAvatarId) => void;
  onJoinRoom: (roomCode: string, name: string, avatarId: SpyAvatarId) => void;
}

export function LandingView({
  initialRoomCode,
  initialName,
  initialAvatar,
  busy,
  onCreateRoom,
  onJoinRoom
}: Props) {
  const [name, setName] = useState(initialName);
  const [avatarId, setAvatarId] = useState<SpyAvatarId>(initialAvatar);
  const [code, setCode] = useState(initialRoomCode);
  const [mode, setMode] = useState<'join' | 'home'>(initialRoomCode ? 'join' : 'home');

  const cleanName = name.trim();
  const cleanCode = code.trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4);

  const handleSubmitJoin = (e: FormEvent) => {
    e.preventDefault();
    if (!cleanName || cleanCode.length !== 4 || busy) return;
    playFoley('stamp');
    onJoinRoom(cleanCode, cleanName, avatarId);
  };

  const handleCreate = () => {
    if (!cleanName || busy) return;
    playFoley('stamp');
    onCreateRoom(cleanName, avatarId);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
      <div style={{ textAlign: 'center', margin: '8px 0 16px' }}>
        <div
          style={{
            display: 'inline-block',
            background: 'var(--sb-crimson)',
            color: 'var(--sb-parchment)',
            fontFamily: 'var(--font-mono)',
            fontSize: 10,
            fontWeight: 800,
            letterSpacing: '0.14em',
            padding: '4px 10px',
            marginBottom: 8
          }}
          className="cut-banner"
        >
          PHONE-ONLY PARTY GAME · 3+ PLAYERS
        </div>
        <h1
          style={{
            margin: 0,
            fontFamily: 'var(--font-display)',
            fontSize: 58,
            lineHeight: 0.9,
            letterSpacing: '0.03em',
            transform: 'rotate(-1.2deg)'
          }}
        >
          THE <span style={{ color: 'var(--sb-crimson)' }}>PLANT</span>
        </h1>
        <p
          style={{
            margin: '8px auto 0',
            maxWidth: 320,
            fontSize: 13,
            color: 'var(--sb-muted)',
            fontWeight: 600
          }}
        >
          One secret bluffer. Funky-disguised answers. Spot the truth or fool the room.
        </p>
      </div>

      {initialRoomCode && (
        <div className="role-banner role-banner-ochre" style={{ marginBottom: 12 }}>
          <div>
            <div className="role-banner-kicker">INVITE PASS DETECTED</div>
            <div className="role-banner-title">JOINING ROOM {initialRoomCode}</div>
          </div>
          <span className="sb-code-badge">{initialRoomCode}</span>
        </div>
      )}

      <div className="input-panel">
        <div className="input-label-row">
          <span>
            YOUR <span className="input-label-accent">CODENAME</span>
          </span>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, opacity: 0.6 }}>
            {name.length}/16
          </span>
        </div>
        <input
          className="sb-input"
          placeholder="Enter your name (e.g. Maya)"
          value={name}
          maxLength={16}
          onChange={(e) => setName(e.target.value)}
          autoComplete="off"
        />
      </div>

      <div className="settings-strip" style={{ marginBottom: 16 }}>
        <div className="settings-label">
          <span>PICK YOUR SILHOUETTE</span>
          <span>{SPY_AVATARS.find((a) => a.id === avatarId)?.label}</span>
        </div>
        <div className="avatar-picker">
          {SPY_AVATARS.map((a) => (
            <button
              key={a.id}
              type="button"
              className={`avatar-pick-btn ${avatarId === a.id ? 'is-picked' : ''}`}
              onClick={() => {
                playFoley('tap');
                setAvatarId(a.id);
              }}
            >
              <SpyAvatar avatarId={a.id} size={46} />
              <span
                style={{
                  fontFamily: 'var(--font-mono)',
                  fontSize: 9,
                  fontWeight: 800,
                  textTransform: 'uppercase',
                  letterSpacing: '0.06em'
                }}
              >
                {a.label}
              </span>
            </button>
          ))}
        </div>
      </div>

      {mode === 'join' ? (
        <form onSubmit={handleSubmitJoin} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div className="input-panel" style={{ marginBottom: 0 }}>
            <div className="input-label-row">
              <span>
                4-LETTER <span className="input-label-accent">ROOM CODE</span>
              </span>
            </div>
            <input
              className="sb-input sb-input-code"
              placeholder="88XM"
              value={code}
              maxLength={4}
              onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4))}
              autoComplete="off"
            />
          </div>
          <button
            type="submit"
            className="sb-btn sb-btn-crimson"
            disabled={!cleanName || cleanCode.length !== 4 || busy}
          >
            {busy ? 'OPENING DOSSIER...' : `ENTER ROOM ${cleanCode || '----'}`}
          </button>
          <button
            type="button"
            className="sb-btn sb-btn-dark sb-btn-sm"
            onClick={() => {
              playFoley('tap');
              setMode('home');
            }}
          >
            OR HOST A NEW ROOM
          </button>
        </form>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <button
            type="button"
            className="sb-btn sb-btn-ochre"
            disabled={!cleanName || busy}
            onClick={handleCreate}
          >
            {busy ? 'PRINTING PASS...' : 'CREATE NEW ROOM'}
          </button>
          <button
            type="button"
            className="sb-btn sb-btn-dark sb-btn-sm"
            onClick={() => {
              playFoley('tap');
              setMode('join');
            }}
          >
            HAVE A ROOM CODE? JOIN ROOM
          </button>
        </div>
      )}

      <div className="spacer" />
      <p className="footer-note">NO ACCOUNTS · SCAN QR OR SHARE LINK TO PLAY</p>
    </div>
  );
}
