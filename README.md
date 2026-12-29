<h1 align="center">
  <picture>
    <source media="(prefers-reduced-motion: reduce)" srcset="docs/teamplays-banner.svg#still">
    <img src="docs/teamplays-banner.svg" alt="Teamplays — Take a break. Play together.">
  </picture>
</h1>

<p align="center">
  <strong>12 games · 1–100 players · No sign-up</strong>
</p>

<p align="center">
  <a href="https://d17y2r3jjd7kaj.cloudfront.net/"><img src="docs/play-live.svg" width="154" alt="Play live"></a>
</p>

## Tech stack

Solo and shared-device games run in the browser. For team games, Node.js keeps the official clock and score so players on different devices see the same result.

| Technology | Role in Teamplays |
| --- | --- |
| [React](src/Room.tsx) and CSS | The seven team games reuse the same timer and scoreboard. Standings sit beside the game on desktop and open on demand on phones. |
| [TypeScript](shared/model.ts) | Shared types define moves, room updates and reconnect tickets. Every move includes a turn number so a delayed tap can’t affect the next round. |
| [Node.js and WebSockets](server/index.ts) | The `ws` library keeps one connection open per player. The server pushes changes as they happen, so phones don’t need to poll for scores. |
| [Browser storage](src/Library.tsx) | Bookmarks and unfinished puzzles persist across visits in `localStorage`. The seat token and score history stay in the current tab’s `sessionStorage`. |
| [Vite](hosting/ec2.mjs) | Vite bundles the web app and the server separately. The release packages both with `ws`, keeping build work off the EC2 instance. |

## How it works

- **Five games run locally.** The [chess bot](src/chessRules.ts) uses `chess.js` to evaluate legal moves against the opponent’s best immediate reply.
- **Seven team games share a [room engine](server/room.ts).** It rejects stale moves and advances when everyone locks in or time expires. Four practice bots follow the same rules.
- **The server calculates scores.** In [Lunch Rush](server/games.ts), it counts the final queues before awarding points, so the order of submissions never decides who eats.
- **Each player gets a private view.** On reconnect, the [client](src/connection.ts) sends a seat token to recover the current round and any pending selection.
- **A full knockout goes from 100 → 20 → 4 → 1.** The server balances tables of 2–5 and advances one winner per table every four rounds.

## Hosting

![Browsers connect to Amazon CloudFront over HTTPS and secure WebSockets. CloudFront forwards requests to Amazon EC2.](docs/teamplays-hosting.svg)

**Amazon CloudFront** is the public entry point for both the website and live games. **One Amazon EC2 instance** runs the Node.js server behind it.

1. **When the page loads**, the browser fetches fresh HTML over HTTPS. The [server](server/site.ts) lets browsers cache versioned JavaScript and CSS for a year because each changed file gets a new name.
2. **When a player joins**, the [client](src/connection.ts) opens a secure WebSocket at `/play` on the same hostname. CloudFront forwards the connection to EC2. The room code identifies the game, and the server issues a token for that player’s seat.
3. **During a round**, moves and results travel over the open connection. The server sends each player their own clues and a shared scoreboard, keeping hidden answers private until the reveal.

Room state lives in the Node.js process. A player can recover from a dropped connection while the room exists, but restarting the process clears every active game.

## Performance and scalability

**Room size drives network traffic.** Each player receives the whole room’s scoreboard. With 100 players split across ten rooms, one refresh sends 1,000 entries in total. Put everyone in one tournament and the same refresh sends 10,000.

The [compact protocol](shared/wire.ts) sends only a private confirmation when a player edits a pick. At each phase change, the server calculates standings once and sends each row as an array, saving the cost of repeating field names like `score` and `rank`.

### What the load test measured

The [local load test](test/load.ts) ran two rounds of In Sync with 100 simulated players. All 1,000 moves per run received a response. The figures below count gameplay JSON received by all players, excluding the lobby.

| Room layout | Full → compact (MB) | Saved |
| --- | ---: | ---: |
| 10 rooms of 10 | 2.51 → 0.65 | **74%** |
| 1 room of 100 | 18.54 → 2.89 | **84%** |

The test ran on one machine. Measuring live response times and EC2 capacity requires a separate test over the network.

### Handling busy rooms

- **When players join together**, the server assigns seats immediately and [groups tournament arrivals](test/network.test.ts) into a single roster update per 200 ms window.
- **When a phone falls behind**, the server closes its connection if more than 256 KiB of unsent data accumulates. The phone reconnects and gets a fresh snapshot, skipping outdated updates.
- **To scale beyond one instance**, new rooms could run on different servers. Each join and reconnect would need to reach the server that holds that room’s state.

<details>
<summary>Reproduce the comparison locally</summary>

With a local test server running on port 4173, run these commands in a second terminal. Compare the `playMB` values for each pair. The `--legacy` flag selects full updates.

```sh
npm run test:load -- --players 100 --size 10 --rounds 2 --legacy
npm run test:load -- --players 100 --size 10 --rounds 2
npm run test:load -- --players 100 --size 100 --rounds 2 --legacy
npm run test:load -- --players 100 --size 100 --rounds 2
```

</details>

## Development commands

| Command | Purpose |
| --- | --- |
| `npm run dev` | Rebuild and restart on edits |
| `npm run check` | Type-check, build and run tests |
| `npm run test:load` | Simulate 100 players on a running local server |
| `npm run build:demo` | Build the standalone demo |

## Future improvements

- Save room snapshots so games can resume after a restart.
- Distribute rooms across EC2 instances as traffic grows.
