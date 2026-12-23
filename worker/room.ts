import { DurableObject } from 'cloudflare:workers';
import {
  advanceFromReveal,
  buildSnapshotForPlayer,
  createEmptyRoom,
  handleHostControl,
  joinRoom,
  markDisconnected,
  nextAlarmAt,
  startMatch,
  submitCompose,
  submitVote,
  tickRoom,
  updateProfile,
  updateSettings
} from './engine';
import type { ClientMessage, InternalRoom, ServerMessage } from './types';

interface SocketAttachment {
  playerId: string;
  roomCode: string;
}

const ROOM_STORAGE_KEY = 'room_v1';

export class PlantRoom extends DurableObject<Env> {
  private room: InternalRoom | null = null;

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
  }

  private async loadRoom(): Promise<InternalRoom | null> {
    if (!this.room) {
      const stored = await this.ctx.storage.get<InternalRoom>(ROOM_STORAGE_KEY);
      if (stored) {
        this.room = stored;
      }
    }
    return this.room;
  }

  private async persistAndSchedule(now: number = Date.now()): Promise<void> {
    if (!this.room) return;
    await this.ctx.storage.put(ROOM_STORAGE_KEY, this.room);
    const alarmAt = nextAlarmAt(this.room, now);
    if (alarmAt !== null) {
      await this.ctx.storage.setAlarm(alarmAt);
    } else {
      await this.ctx.storage.deleteAlarm();
    }
  }

  private send(ws: WebSocket, msg: ServerMessage): void {
    try {
      ws.send(JSON.stringify(msg));
    } catch {
      // Ignore already-closed sockets
    }
  }

  private broadcastState(): void {
    if (!this.room) return;
    const now = Date.now();
    for (const ws of this.ctx.getWebSockets()) {
      const att = ws.deserializeAttachment() as SocketAttachment | null;
      if (!att?.playerId) continue;
      const msg: ServerMessage = {
        type: 'state',
        snapshot: buildSnapshotForPlayer(this.room, att.playerId, now)
      };
      this.send(ws, msg);
    }
  }

  private logEvent(event: string, extra: Record<string, unknown> = {}): void {
    console.log(
      JSON.stringify({
        component: 'PlantRoom',
        event,
        roomCode: this.room?.roomCode ?? null,
        phase: this.room?.phase ?? null,
        players: this.room?.players.length ?? 0,
        ...extra
      })
    );
  }

  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);
    const roomCode = (url.searchParams.get('code') ?? '').toUpperCase().slice(0, 4);

    if (request.method === 'POST' && url.pathname === '/init') {
      const existing = await this.loadRoom();
      if (existing && existing.players.length > 0) {
        return Response.json({ created: false, exists: true }, { status: 409 });
      }
      const now = Date.now();
      this.room = createEmptyRoom(roomCode || 'PLNT', now);
      await this.persistAndSchedule(now);
      this.logEvent('room_initialized');
      return Response.json({ created: true, roomCode: this.room.roomCode });
    }

    if (request.headers.get('Upgrade')?.toLowerCase() === 'websocket') {
      const existing = await this.loadRoom();
      if (!existing) {
        return new Response('Room not found', { status: 404 });
      }
      const pair = new WebSocketPair();
      const [client, server] = Object.values(pair);
      server.serializeAttachment({
        playerId: '',
        roomCode: existing.roomCode
      } satisfies SocketAttachment);
      this.ctx.acceptWebSocket(server);
      return new Response(null, { status: 101, webSocket: client });
    }

    if (request.method === 'GET') {
      const existing = await this.loadRoom();
      if (!existing) {
        return Response.json({ exists: false, roomCode }, { status: 404 });
      }
      return Response.json({
        exists: true,
        roomCode: existing.roomCode,
        phase: existing.phase,
        playerCount: existing.players.length
      });
    }

    return new Response('Not found', { status: 404 });
  }

  async webSocketMessage(ws: WebSocket, message: string | ArrayBuffer): Promise<void> {
    if (typeof message !== 'string') return;
    let parsed: ClientMessage;
    try {
      parsed = JSON.parse(message) as ClientMessage;
    } catch {
      this.send(ws, { type: 'error', message: 'Invalid message format.' });
      return;
    }

    if (parsed.type === 'ping') {
      this.send(ws, { type: 'pong' });
      return;
    }

    const room = await this.loadRoom();
    if (!room) {
      this.send(ws, { type: 'error', message: 'Room not found.' });
      return;
    }

    const now = Date.now();
    // Advance any elapsed timers first; capture whether state changed so failed messages never drop transitions
    const ticked = tickRoom(room, now);

    if (parsed.type === 'join') {
      const res = joinRoom(room, parsed.playerId, parsed.name, parsed.avatarId, now);
      if (!res.ok) {
        if (ticked) {
          await this.persistAndSchedule(now);
          this.broadcastState();
        }
        this.send(ws, { type: 'error', message: res.error });
        return;
      }
      ws.serializeAttachment({
        playerId: parsed.playerId.trim().slice(0, 48),
        roomCode: room.roomCode
      } satisfies SocketAttachment);
      await this.persistAndSchedule(now);
      this.logEvent('player_joined', { playerId: parsed.playerId });
      this.broadcastState();
      return;
    }

    const att = ws.deserializeAttachment() as SocketAttachment | null;
    const playerId = att?.playerId;
    if (!playerId) {
      if (ticked) {
        await this.persistAndSchedule(now);
        this.broadcastState();
      }
      this.send(ws, { type: 'error', message: 'Join the room first.' });
      return;
    }

    let result: { ok: true } | { ok: false; error: string } = { ok: false, error: 'Unknown action.' };

    switch (parsed.type) {
      case 'update_profile':
        result = updateProfile(room, playerId, parsed.name, parsed.avatarId);
        break;
      case 'update_settings':
        result = updateSettings(room, playerId, parsed.patch);
        break;
      case 'start_match':
        result = startMatch(room, playerId, now);
        if (result.ok) this.logEvent('match_started');
        break;
      case 'submit_compose':
        result = submitCompose(room, playerId, parsed.text, now);
        break;
      case 'submit_vote':
        result = submitVote(room, playerId, parsed.optionId, now);
        break;
      case 'next_round':
        result = advanceFromReveal(room, playerId, now);
        break;
      case 'host_control':
        result = handleHostControl(room, playerId, parsed.action, now);
        if (result.ok) this.logEvent('host_control', { action: parsed.action });
        break;
    }

    if (!result.ok) {
      if (ticked) {
        await this.persistAndSchedule(now);
        this.broadcastState();
      }
      this.send(ws, { type: 'error', message: result.error });
      return;
    }

    await this.persistAndSchedule(now);
    this.broadcastState();
  }

  async webSocketClose(ws: WebSocket): Promise<void> {
    await this.handleSocketDrop(ws);
  }

  async webSocketError(ws: WebSocket): Promise<void> {
    await this.handleSocketDrop(ws);
  }

  private async handleSocketDrop(ws: WebSocket): Promise<void> {
    const att = ws.deserializeAttachment() as SocketAttachment | null;
    if (!att?.playerId) return;
    const room = await this.loadRoom();
    if (!room) return;

    // Only mark disconnected if no other active socket belongs to the same playerId
    const stillOpen = this.ctx.getWebSockets().some((other) => {
      if (other === ws) return false;
      const otherAtt = other.deserializeAttachment() as SocketAttachment | null;
      return otherAtt?.playerId === att.playerId;
    });

    if (!stillOpen) {
      const now = Date.now();
      markDisconnected(room, att.playerId, now);
      await this.persistAndSchedule(now);
      this.logEvent('player_disconnected', { playerId: att.playerId });
      this.broadcastState();
    }
  }

  async alarm(): Promise<void> {
    const room = await this.loadRoom();
    if (!room) return;
    const now = Date.now();
    const mutated = tickRoom(room, now);
    await this.persistAndSchedule(now);
    if (mutated) {
      this.logEvent('alarm_transition');
      this.broadcastState();
    }
  }
}
