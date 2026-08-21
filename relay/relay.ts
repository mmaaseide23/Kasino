/* Kasino relay — a blind pipe between two browsers.
 *
 * It knows nothing about Kasino. Two players open a WebSocket to the same room and
 * everything either of them sends is copied to the other, verbatim. The payloads are
 * AES-GCM ciphertext: the key lives in the fragment of the invitation link, which a
 * browser never sends to a server, so this process cannot read a single card. It also
 * never learns the key from the room name — the room is one hash of the secret and the
 * key is a different one.
 *
 * Deploy: paste this into a Deno Deploy playground and press Save. Nothing to configure.
 *
 * Rooms are held in memory, so a deployment spread over several isolates would otherwise
 * split a pair of players who happen to land on different ones. BroadcastChannel carries
 * a room across every isolate of the deployment, which is what stitches them back together.
 */

const ROOM = /^[a-z0-9]{4,32}$/;
const MAX_FRAME = 32 * 1024;      // a redacted deck is the largest thing sent, ~1 KB
const MAX_PER_ROOM = 8;           // a game needs two; the rest is an abuse ceiling

type Room = { sockets: Set<WebSocket>; bus: BroadcastChannel | null };
const rooms = new Map<string, Room>();

function roomFor(name: string): Room {
  const found = rooms.get(name);
  if (found) return found;
  let bus: BroadcastChannel | null = null;
  try {
    // One channel object per room per isolate. A channel never delivers to the object
    // that posted, so local peers are served directly below and this reaches only the
    // isolates we cannot see — nobody is sent the same message twice.
    bus = new BroadcastChannel("kasino:" + name);
    bus.onmessage = (e: MessageEvent) => {
      const room = rooms.get(name);
      if (!room) return;
      for (const s of room.sockets) if (s.readyState === WebSocket.OPEN) s.send(e.data);
    };
  } catch {
    bus = null;                   // no BroadcastChannel here; a single isolate still works
  }
  const room: Room = { sockets: new Set(), bus };
  rooms.set(name, room);
  return room;
}

function forget(name: string) {
  const room = rooms.get(name);
  if (!room || room.sockets.size) return;
  try { room.bus?.close(); } catch { /* already gone */ }
  rooms.delete(name);
}

Deno.serve((req: Request) => {
  const url = new URL(req.url);

  if (req.headers.get("upgrade")?.toLowerCase() !== "websocket") {
    return new Response("kasino relay\n", {
      headers: { "content-type": "text/plain; charset=utf-8" },
    });
  }

  const name = url.pathname.replace(/^\/r\//, "");
  if (!ROOM.test(name)) return new Response("bad room", { status: 400 });

  const room = roomFor(name);
  if (room.sockets.size >= MAX_PER_ROOM) return new Response("room full", { status: 429 });

  const { socket, response } = Deno.upgradeWebSocket(req);

  socket.onopen = () => room.sockets.add(socket);

  socket.onmessage = (e: MessageEvent) => {
    if (typeof e.data !== "string" || e.data.length > MAX_FRAME) {
      socket.close(1009, "too big");
      return;
    }
    for (const s of room.sockets) {
      if (s !== socket && s.readyState === WebSocket.OPEN) s.send(e.data);
    }
    room.bus?.postMessage(e.data);
  };

  const gone = () => { room.sockets.delete(socket); forget(name); };
  socket.onclose = gone;
  socket.onerror = gone;

  return response;
});
