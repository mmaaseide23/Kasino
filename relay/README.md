# The relay

Two browsers need somewhere to meet. This is that place, and it is deliberately the
dumbest thing that will do the job: two players open a WebSocket to the same room and
everything either of them sends is copied to the other, verbatim.

It cannot read the game. The invitation link carries a secret in its `#fragment`, which
a browser never sends to a server. Two different hashes of that secret produce the room
name the relay sees and the AES-GCM key it does not, so every frame through here is
ciphertext and the room name tells you nothing about the key.

`relay.ts` is 88 lines and has no dependencies, no configuration and no state worth
keeping.

The one running this game is `wss://weak-mule-9436.mmaaseide23.deno.net`, already set in
`index.html`. Deploy your own only if you want to.

## Deploying it

1. Go to [deno.com/deploy](https://deno.com/deploy) and sign in with GitHub.
2. **New Playground**. Delete the sample, paste in all of `relay.ts`, press **Save**.
3. Copy the URL it gives you — something like
   `https://kasino-relay-abc123.deno.dev`.

Then put it in `index.html`, at the top of the fourth script block, as a `wss://` URL:

```js
const NET_RELAY='wss://kasino-relay-abc123.deno.dev';
```

`wss://`, not `https://` — it is a WebSocket, and it must be the secure scheme or a page
served over HTTPS will refuse to open it.

That is the whole setup. Until it is set, **Play someone remotely** explains itself
instead of failing.

## Checking it

Opening the URL in a browser should print `kasino relay`. That is the whole health check.

## What it costs

Deno Deploy's free tier is far past what this needs. A whole match is a few hundred
frames of a few hundred bytes; a busy day of games would not register.

## Running it locally

```
deno run --allow-net --unstable-broadcast-channel relay.ts
```

Then set `NET_RELAY='ws://localhost:8000'` (plain `ws://` is fine against a page served
from `localhost`). The flag is only needed locally — on Deno Deploy `BroadcastChannel`
is always available.

## Why BroadcastChannel

Rooms live in memory. A deployment spread over several isolates — which is normal, and
certain if the two players are in different regions — would otherwise put a pair of
players in two different rooms that happen to share a name. `BroadcastChannel` on Deno
Deploy carries a message to every isolate of the deployment, which stitches them back
together. A channel never delivers to the object that posted, and the relay keeps exactly
one channel object per room per isolate, so local peers are served directly and nobody is
sent the same frame twice.

## If you would rather host it elsewhere

The protocol is small enough to reimplement in an afternoon:

- `GET /` → any 200. Used only as a health check.
- `GET /r/<room>` with `Upgrade: websocket` → join `<room>`, where `<room>` matches
  `^[a-z0-9]{4,32}$`.
- Every text frame received is forwarded verbatim to every *other* socket in that room.
  Nothing is added, parsed, stored or acknowledged.

Cap frames at 32 KB and sockets per room at a handful, and you are done. The client needs
no changes beyond `NET_RELAY`.
