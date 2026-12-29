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

Vite bundles the [React client](src/main.tsx). The client and [Node.js server](server/index.ts) share [TypeScript message types](shared/model.ts) and exchange moves over WebSockets (`ws`).

## How it works

- **Five games run locally.** The [chess bot](src/chessRules.ts) uses `chess.js` to evaluate legal moves against the opponent’s best immediate reply.
- **Seven team games share a [room engine](server/room.ts).** It rejects stale moves and advances when everyone locks in or time expires. Four practice bots follow the same rules.
- **The server calculates scores.** In [Lunch Rush](server/games.ts), it counts the final queues before awarding points, so the order of submissions never decides who eats.
- **Each player gets a private view.** On reconnect, the [client](src/connection.ts) sends a seat token to recover the current round and any pending selection.
- **A full knockout goes from 100 → 20 → 4 → 1.** The server balances tables of 2–5 and advances one winner per table every four rounds.

## Hosting

![Browsers connect to Amazon CloudFront over HTTPS and secure WebSockets. CloudFront forwards requests to Amazon EC2.](docs/teamplays-hosting.svg)

CloudFront routes traffic to one EC2 instance. Node.js [serves the app](server/site.ts) and handles WebSocket connections at `/play`. Rooms live in memory, so a restart clears active games.

## Performance and scalability

In a [local test](test/load.ts) with 100 simulated players in one room, the [compact protocol](shared/wire.ts) cut gameplay JSON by **84%** over two rounds (18.55 MB → 2.89 MB). It packs standings into arrays and confirms moves privately.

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
