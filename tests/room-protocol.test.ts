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
});
