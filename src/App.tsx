import { useEffect, useRef, useState } from 'react';
import type { RoomSettings, RoomSnapshot, SpyAvatarId } from '../worker/types';
import { getOrCreatePlayerId, RoomClient } from './net/roomClient';
import { LandingView } from './components/LandingView';
import { LobbyView } from './components/LobbyView';
import { ComposeView } from './components/ComposeView';
import { VoteView } from './components/VoteView';
import { RevealView } from './components/RevealView';
import { PodiumView } from './components/PodiumView';
import { isMuted, playFoley, toggleMuted } from './utils/sound';

const PROFILE_STORAGE_KEY = 'the_plant_profile_v1';

function readInitialProfile(): { name: string; avatarId: SpyAvatarId } {
  try {
    const raw = localStorage.getItem(PROFILE_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as { name?: string; avatarId?: SpyAvatarId };
      return {
        name: parsed.name ?? '',
        avatarId: parsed.avatarId ?? 'trench'
      };
    }
  } catch {
    // Ignore
  }
  return { name: '', avatarId: 'trench' };
}

function saveProfile(name: string, avatarId: SpyAvatarId): void {
  try {
    localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify({ name, avatarId }));
  } catch {
    // Ignore
  }
}

function readUrlRoomCode(): string {
  const params = new URLSearchParams(window.location.search);
  return (params.get('room') ?? '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4);
}

function useCountdown(phaseEndsAt: number | null, serverNow: number, paused: boolean): number {
  const [seconds, setSeconds] = useState(0);

  useEffect(() => {
    if (!phaseEndsAt) {
      setSeconds(0);
      return;
    }
    const clockOffset = serverNow - Date.now();
    const update = () => {
      const approxServerNow = Date.now() + clockOffset;
      const rem = Math.max(0, Math.ceil((phaseEndsAt - approxServerNow) / 1000));
      setSeconds(rem);
    };
    update();
    if (paused) return;
    const id = window.setInterval(update, 250);
    return () => window.clearInterval(id);
  }, [phaseEndsAt, serverNow, paused]);

  return seconds;
}

export function App() {
  const initialProfile = readInitialProfile();
  const [initialUrlCode] = useState(() => readUrlRoomCode());
  const [snapshot, setSnapshot] = useState<RoomSnapshot | null>(null);
  const [connStatus, setConnStatus] = useState<'idle' | 'connecting' | 'connected' | 'reconnecting' | 'closed'>('idle');
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [muted, setMuted] = useState(() => isMuted());

  const clientRef = useRef<RoomClient | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 3200);
  };

  const connectToRoom = (roomCode: string, name: string, avatarId: SpyAvatarId) => {
    saveProfile(name, avatarId);
    clientRef.current?.disconnect();

    const playerId = getOrCreatePlayerId(roomCode);
    const client = new RoomClient(roomCode, playerId, name, avatarId, {
      onSnapshot: (snap) => {
        setBusy(false);
        setSnapshot(snap);
      },
      onError: (message) => {
        setBusy(false);
        playFoley('alert');
        showToast(message);
      },
      onStatusChange: (status) => {
        setConnStatus(status);
      }
    });

    clientRef.current = client;
    setBusy(true);

    // Keep URL shareable without reloading
    const nextUrl = `${window.location.pathname}?room=${roomCode}`;
    window.history.replaceState(null, '', nextUrl);
    client.connect();
  };

  const handleCreateRoom = async (name: string, avatarId: SpyAvatarId) => {
    setBusy(true);
    try {
      const res = await fetch('/api/rooms', { method: 'POST' });
      const data = (await res.json()) as { roomCode?: string; error?: string };
      if (!res.ok || !data.roomCode) {
        setBusy(false);
        showToast(data.error ?? 'Could not create room. Try again.');
        return;
      }
      connectToRoom(data.roomCode, name, avatarId);
    } catch {
      setBusy(false);
      showToast('Network issue while creating room.');
    }
  };

  const handleJoinRoom = async (roomCode: string, name: string, avatarId: SpyAvatarId) => {
    setBusy(true);
    try {
      const res = await fetch(`/api/rooms/${encodeURIComponent(roomCode)}`);
      if (!res.ok) {
        setBusy(false);
        playFoley('alert');
        showToast(`Room ${roomCode} not found — check the 4-letter code.`);
        return;
      }
      connectToRoom(roomCode, name, avatarId);
    } catch {
      setBusy(false);
      showToast('Network issue while checking room.');
    }
  };

  const handleLeaveRoom = () => {
    clientRef.current?.disconnect();
    clientRef.current = null;
    setSnapshot(null);
    setConnStatus('idle');
    window.history.replaceState(null, '', window.location.pathname);
  };

  useEffect(() => {
    return () => {
      clientRef.current?.disconnect();
    };
  }, []);

  const activePhaseEndsAt =
    snapshot?.phase === 'compose'
      ? snapshot.compose?.phaseEndsAt ?? null
      : snapshot?.phase === 'vote'
        ? snapshot.vote?.phaseEndsAt ?? null
        : null;

  const secondsLeft = useCountdown(
    activePhaseEndsAt,
    snapshot?.now ?? Date.now(),
    Boolean(snapshot?.underMinPause)
  );

  return (
    <main className="phone-shell">
      {connStatus === 'reconnecting' && snapshot && (
        <div className="status-strip" style={{ background: 'var(--sb-crimson)', color: '#fff' }}>
          RECONNECTING TO ROOM {snapshot.roomCode}...
        </div>
      )}

      {!snapshot ? (
        <LandingView
          initialRoomCode={initialUrlCode}
          initialName={initialProfile.name}
          initialAvatar={initialProfile.avatarId}
          busy={busy}
          onCreateRoom={handleCreateRoom}
          onJoinRoom={handleJoinRoom}
        />
      ) : snapshot.phase === 'lobby' ? (
        <LobbyView
          snapshot={snapshot}
          muted={muted}
          onToggleMute={() => setMuted(toggleMuted())}
          onUpdateSettings={(patch: Partial<RoomSettings>) =>
            clientRef.current?.send({ type: 'update_settings', patch })
          }
          onStartMatch={() => clientRef.current?.send({ type: 'start_match' })}
          onLeaveRoom={handleLeaveRoom}
        />
      ) : snapshot.phase === 'compose' && snapshot.compose ? (
        <ComposeView
          key={`compose-${snapshot.compose.roundNumber}`}
          snapshot={snapshot}
          secondsLeft={secondsLeft}
          onSubmitCompose={(text) => clientRef.current?.send({ type: 'submit_compose', text })}
          onForceAdvance={() =>
            clientRef.current?.send({ type: 'host_control', action: 'force_advance' })
          }
        />
      ) : snapshot.phase === 'vote' && snapshot.vote ? (
        <VoteView
          key={`vote-${snapshot.vote.roundNumber}`}
          snapshot={snapshot}
          secondsLeft={secondsLeft}
          onSubmitVote={(optionId) =>
            clientRef.current?.send({ type: 'submit_vote', optionId })
          }
          onForceAdvance={() =>
            clientRef.current?.send({ type: 'host_control', action: 'force_advance' })
          }
        />
      ) : snapshot.phase === 'reveal' && snapshot.reveal ? (
        <RevealView
          key={`reveal-${snapshot.reveal.roundNumber}`}
          snapshot={snapshot}
          onNextRound={() => clientRef.current?.send({ type: 'next_round' })}
        />
      ) : (
        <PodiumView
          snapshot={snapshot}
          onPlayAgain={() =>
            clientRef.current?.send({ type: 'host_control', action: 'play_again' })
          }
          onLeaveRoom={handleLeaveRoom}
        />
      )}

      {/* Below-3-Player Non-Destructive Pause Modal */}
      {snapshot?.underMinPause && (
        <div className="pause-overlay" role="dialog" aria-modal="true">
          <div className="pause-modal">
            <div
              style={{
                fontFamily: 'var(--font-mono)',
                fontSize: 11,
                fontWeight: 800,
                color: 'var(--sb-crimson)',
                letterSpacing: '0.1em'
              }}
            >
              HOLDING CASE · {snapshot.activeConnectedCount}/3 AGENTS ONLINE
            </div>
            <h2
              style={{
                fontFamily: 'var(--font-display)',
                fontSize: 30,
                margin: '4px 0 8px',
                lineHeight: 1
              }}
            >
              AGENT MISSING
            </h2>
            <p style={{ margin: '0 0 16px', fontSize: 13.5, fontWeight: 600 }}>
              An agent dropped offline. If they reconnect, the case resumes automatically.
            </p>
            {snapshot.youAreHost ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <button
                  type="button"
                  className="sb-btn sb-btn-ochre sb-btn-sm"
                  onClick={() => {
                    playFoley('tap');
                    clientRef.current?.send({ type: 'host_control', action: 'keep_playing' });
                  }}
                >
                  KEEP PLAYING ANYWAY
                </button>
                <button
                  type="button"
                  className="sb-btn sb-btn-crimson sb-btn-sm"
                  onClick={() => {
                    playFoley('stamp');
                    clientRef.current?.send({ type: 'host_control', action: 'end_case' });
                  }}
                >
                  END CASE &amp; VIEW SCORES
                </button>
              </div>
            ) : (
              <div className="status-strip status-strip-dark" style={{ marginBottom: 0 }}>
                WAITING FOR RECONNECT OR HOST DECISION
              </div>
            )}
          </div>
        </div>
      )}

      {toast && (
        <div className="sb-toast" role="alert">
          {toast}
        </div>
      )}
    </main>
  );
}
