import { generateRoomCode, parseValidRoomCode } from './engine';
export { PlantRoom } from './room';
export { parseValidRoomCode };

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const { pathname } = url;

    // POST /api/rooms -> create a fresh unused 4-char room code
    if (pathname === '/api/rooms' && request.method === 'POST') {
      for (let attempt = 0; attempt < 8; attempt++) {
        const roomCode = generateRoomCode();
        const id = env.PLANT_ROOMS.idFromName(roomCode);
        const stub = env.PLANT_ROOMS.get(id);
        const res = await stub.fetch(`https://room.internal/init?code=${roomCode}`, {
          method: 'POST'
        });
        if (res.ok) {
          return Response.json(
            { roomCode },
            {
              status: 201,
              headers: { 'Cache-Control': 'no-store' }
            }
          );
        }
      }
      return Response.json({ error: 'Could not allocate room code. Retry.' }, { status: 503 });
    }

    // GET /api/rooms/:code -> check room summary
    const apiRoomMatch = pathname.match(/^\/api\/rooms\/([^/]+)$/);
    if (apiRoomMatch && request.method === 'GET') {
      const roomCode = parseValidRoomCode(apiRoomMatch[1]);
      if (!roomCode) {
        return Response.json({ error: 'Invalid room code.' }, { status: 400 });
      }
      const id = env.PLANT_ROOMS.idFromName(roomCode);
      const stub = env.PLANT_ROOMS.get(id);
      return stub.fetch(`https://room.internal/status?code=${roomCode}`);
    }

    // GET /ws/room/:code -> WebSocket upgrade into room Durable Object
    const wsMatch = pathname.match(/^\/ws\/room\/([^/]+)$/);
    if (wsMatch) {
      const roomCode = parseValidRoomCode(wsMatch[1]);
      if (!roomCode) {
        return new Response('Invalid room code', { status: 400 });
      }
      const id = env.PLANT_ROOMS.idFromName(roomCode);
      const stub = env.PLANT_ROOMS.get(id);
      const forwardUrl = new URL(request.url);
      forwardUrl.searchParams.set('code', roomCode);
      return stub.fetch(new Request(forwardUrl.toString(), request));
    }

    // Serve static SPA assets
    return env.ASSETS.fetch(request);
  }
} satisfies ExportedHandler<Env>;
