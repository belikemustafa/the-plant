import { describe, it, expect, vi } from 'vitest';

vi.mock('cloudflare:workers', () => ({
  DurableObject: class DurableObject {
    ctx: unknown;
    env: unknown;
    constructor(ctx: unknown, env: unknown) {
      this.ctx = ctx;
      this.env = env;
    }
  }
}));

import worker, { parseValidRoomCode } from '../worker/index';

describe('worker routing & room API', () => {
  it('validates and normalizes 4-character alphanumeric room codes', () => {
    expect(parseValidRoomCode('88xm')).toBe('88XM');
    expect(parseValidRoomCode(' K4R9 ')).toBe('K4R9');
    expect(parseValidRoomCode('AB')).toBeNull();
    expect(parseValidRoomCode('ABCDE')).toBeNull();
    expect(parseValidRoomCode('AB-1')).toBeNull();
    expect(parseValidRoomCode(undefined)).toBeNull();
  });

  it('POST /api/rooms allocates a 4-char room code via PLANT_ROOMS Durable Object', async () => {
    const stubFetch = vi.fn(async () => Response.json({ created: true }));
    const env = {
      PLANT_ROOMS: {
        idFromName: vi.fn((name: string) => ({ name })),
        get: vi.fn(() => ({ fetch: stubFetch }))
      },
      ASSETS: {
        fetch: vi.fn(async () => new Response('SPA'))
      }
    } as unknown as Env;

    const res = await worker.fetch(new Request('https://the-plant.example/api/rooms', { method: 'POST' }), env);
    expect(res.status).toBe(201);
    const data = (await res.json()) as { roomCode: string };
    expect(data.roomCode).toMatch(/^[A-Z0-9]{4}$/);
    expect(stubFetch).toHaveBeenCalledTimes(1);
  });

  it('rejects malformed room codes on GET /api/rooms/:code and /ws/room/:code', async () => {
    const env = {
      PLANT_ROOMS: { idFromName: vi.fn(), get: vi.fn() },
      ASSETS: { fetch: vi.fn(async () => new Response('SPA')) }
    } as unknown as Env;

    const badApi = await worker.fetch(new Request('https://the-plant.example/api/rooms/BAD!'), env);
    expect(badApi.status).toBe(400);

    const badWs = await worker.fetch(new Request('https://the-plant.example/ws/room/TOO-LONG'), env);
    expect(badWs.status).toBe(400);
  });

  it('Important #4 & #6: PlantRoom rejects WS upgrade for uninitialized room and persists/broadcasts tickRoom state even on failed message', async () => {
    const { PlantRoom } = await import('../worker/room');
    const storageMap = new Map<string, unknown>();
    let alarmSet: number | null = null;
    const sentMessages: string[] = [];

    const makeMockSocket = (initialAttachment: unknown = null) => {
      let att: unknown = initialAttachment;
      return {
        serializeAttachment(v: unknown) {
          att = v;
        },
        deserializeAttachment() {
          return att;
        },
        send(data: string) {
          sentMessages.push(data);
        }
      } as unknown as WebSocket;
    };

    const mockWs = makeMockSocket({ playerId: 'p1', roomCode: '88XM' });
    const ws2 = makeMockSocket();
    const ws3 = makeMockSocket();

    const mockCtx = {
      storage: {
        async get(k: string) {
          return storageMap.get(k);
        },
        async put(k: string, v: unknown) {
          storageMap.set(k, v);
        },
        async setAlarm(t: number) {
          alarmSet = t;
        },
        async deleteAlarm() {
          alarmSet = null;
        }
      },
      acceptWebSocket: vi.fn(),
      getWebSockets: () => [mockWs, ws2, ws3]
    } as unknown as DurableObjectState;

    const doInstance = new PlantRoom(mockCtx, {} as Env);

    // Important #6: WS upgrade on uninitialized room returns 404 (doesn't auto-create empty room)
    const uninitWsRes = await doInstance.fetch(
      new Request('https://room.internal/ws?code=ZZZZ', {
        headers: { Upgrade: 'websocket' }
      })
    );
    expect(uninitWsRes.status).toBe(404);

    // Initialize room, join 3 players, start match, then expire compose timer and send stale submit_compose
    await doInstance.fetch(new Request('https://room.internal/init?code=88XM', { method: 'POST' }));
    await doInstance.webSocketMessage(mockWs, JSON.stringify({ type: 'join', playerId: 'p1', name: 'Maya', avatarId: 'trench' }));
    await doInstance.webSocketMessage(ws2, JSON.stringify({ type: 'join', playerId: 'p2', name: 'Sam', avatarId: 'fedora' }));
    await doInstance.webSocketMessage(ws3, JSON.stringify({ type: 'join', playerId: 'p3', name: 'Zoe', avatarId: 'shades' }));
    await doInstance.webSocketMessage(mockWs, JSON.stringify({ type: 'start_match' }));

    // Force current round compose timer into the past
    const stored = storageMap.get('room_v1') as { currentRound: { phaseEndsAt: number }; phase: string };
    stored.currentRound.phaseEndsAt = Date.now() - 5000;
    sentMessages.length = 0;

    // Send late submit_compose -> tickRoom transitions compose -> vote, then submit_compose fails -> MUST still broadcast new 'vote' state and schedule vote alarm!
    await doInstance.webSocketMessage(mockWs, JSON.stringify({ type: 'submit_compose', text: 'too late' }));
    expect(stored.phase).toBe('vote');
    expect(sentMessages.some((m) => m.includes('"phase":"vote"'))).toBe(true);
    expect(alarmSet).toBeGreaterThan(Date.now());
  });
});
