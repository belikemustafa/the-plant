import type { ClientMessage, RoomSnapshot, ServerMessage, SpyAvatarId } from '../../worker/types';

export interface RoomClientCallbacks {
  onSnapshot: (snapshot: RoomSnapshot) => void;
  onError: (message: string) => void;
  onStatusChange: (status: 'connecting' | 'connected' | 'reconnecting' | 'closed') => void;
}

export function getOrCreatePlayerId(roomCode: string): string {
  const key = `the_plant_pid_${roomCode.toUpperCase()}`;
  try {
    const existing = localStorage.getItem(key);
    if (existing) return existing;
    const id = `ag_${crypto.randomUUID().slice(0, 12)}`;
    localStorage.setItem(key, id);
    return id;
  } catch {
    return `ag_${Math.random().toString(36).slice(2, 12)}`;
  }
}

export class RoomClient {
  private ws: WebSocket | null = null;
  private closedByUser = false;
  private reconnectAttempt = 0;
  private reconnectTimer: number | null = null;
  private pingTimer: number | null = null;

  constructor(
    private readonly roomCode: string,
    private readonly playerId: string,
    private name: string,
    private avatarId: SpyAvatarId,
    private readonly callbacks: RoomClientCallbacks
  ) {}

  connect(): void {
    this.closedByUser = false;
    this.openSocket();
  }

  private openSocket(): void {
    this.callbacks.onStatusChange(this.reconnectAttempt > 0 ? 'reconnecting' : 'connecting');
    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const url = `${proto}//${window.location.host}/ws/room/${encodeURIComponent(this.roomCode)}`;
    const ws = new WebSocket(url);
    this.ws = ws;

    ws.addEventListener('open', () => {
      this.reconnectAttempt = 0;
      this.callbacks.onStatusChange('connected');
      this.send({
        type: 'join',
        playerId: this.playerId,
        name: this.name,
        avatarId: this.avatarId
      });
      this.startHeartbeat();
    });

    ws.addEventListener('message', (ev) => {
      if (typeof ev.data !== 'string') return;
      try {
        const msg = JSON.parse(ev.data) as ServerMessage;
        if (msg.type === 'state') {
          this.callbacks.onSnapshot(msg.snapshot);
        } else if (msg.type === 'error') {
          this.callbacks.onError(msg.message);
        }
      } catch {
        // Ignore malformed server frames
      }
    });

    ws.addEventListener('close', () => {
      this.stopHeartbeat();
      if (this.closedByUser) {
        this.callbacks.onStatusChange('closed');
        return;
      }
      this.scheduleReconnect();
    });

    ws.addEventListener('error', () => {
      ws.close();
    });
  }

  private startHeartbeat(): void {
    this.stopHeartbeat();
    this.pingTimer = window.setInterval(() => {
      if (this.ws?.readyState === WebSocket.OPEN) {
        this.send({ type: 'ping' });
      }
    }, 20_000);
  }

  private stopHeartbeat(): void {
    if (this.pingTimer !== null) {
      window.clearInterval(this.pingTimer);
      this.pingTimer = null;
    }
  }

  private scheduleReconnect(): void {
    this.callbacks.onStatusChange('reconnecting');
    const delay = Math.min(8_000, 600 * Math.pow(1.6, this.reconnectAttempt));
    this.reconnectAttempt += 1;
    this.reconnectTimer = window.setTimeout(() => {
      if (!this.closedByUser) this.openSocket();
    }, delay);
  }

  send(msg: ClientMessage): void {
    if (msg.type === 'update_profile') {
      this.name = msg.name;
      this.avatarId = msg.avatarId;
    }
    if (this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(msg));
    }
  }

  disconnect(): void {
    this.closedByUser = true;
    this.stopHeartbeat();
    if (this.reconnectTimer !== null) {
      window.clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    this.ws?.close();
    this.ws = null;
  }
}
