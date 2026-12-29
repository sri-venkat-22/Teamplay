# Canteen Chaos

Three phone games for a team break or an office tournament. One person opens a room and can play along or run the scoreboard. Everyone else scans a QR code, follows a link or enters a six-digit code, then chooses a nickname and an avatar. No accounts or installs for players.

<img src="docs/home.png" alt="Game selection on a phone" width="200"> <img src="docs/lunch.png" alt="Deciding whether to switch lunch stalls" width="200"> <img src="docs/emoji.png" alt="Decoding an emoji message" width="200">

## Try it locally

Use Node.js 22.14+ and npm. From the repository root, run

```sh
npm ci
npm run build
npm start
```

Open [localhost:4173](http://localhost:4173) and choose **Practice with bots** for three rounds against four bots. For multiplayer, choose **Create room** and keep the server running. Phones must be able to reach the computer on the same Wi-Fi. The server prints its network address. Set `PUBLIC_URL` to override the address used by invites.

## Pick a game

| Game | How to score |
| --- | --- |
| Lunch Rush | Pick a stall, see the counts, then stay or switch secretly. Dumplings pay 5 points, pizza 3 and unlimited toast 1. Overfull lines pay zero unless you spend one of two priority passes. Capacity scales with table size. |
| The 51% Club | Vote privately on a workplace dilemma, then predict the percentage who picked A. Earn 100 minus the error in percentage points. |
| Emoji Dispatch | Send three emojis to describe a mission. One disappears. Earn 3 for decoding your incoming clue and 2 if someone solves yours. |

**Quick game** keeps 2–10 players together for eight rounds, about five minutes. Tied players share first place. When everyone locks in early, the next decision starts immediately.

**Office knockout** seats up to 100 players at balanced tables of 2–5. Each table sends one winner to the next stage after four rounds. Scores and passes reset. Ties go to the strongest individual rounds, then a random draw. At 100 players the bracket goes from 20 tables to four to one. Eliminated players can watch.

## Design choices

- React and TypeScript share [message types](shared/model.ts) with Node.js. A single WebSocket per phone keeps choices, deadlines and results in sync.
- The [room](server/room.ts) owns timers, scores and advancement. [Game rules](server/games.ts) build a separate view for each phone so other players cannot inspect private choices. In small polls, people can still infer votes from the totals.
- A seat token in session storage supports same-tab refresh. Another connected player takes over after a 30-second host disconnect. Rooms live in memory, so restarting the server clears them. The design targets trusted groups on a single server.

Run `npm run check` to type-check, build and test. The suite includes a local 100-client WebSocket tournament with accelerated result timers. For development, `npm run dev` rebuilds and restarts on edits.

The games adapt the Breakroom concepts and Lunch Bluff prototype. [Artwork and credits](docs/artwork.md) cover the original illustrations, generated scenery and reused assets.
