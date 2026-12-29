# Teamplay

Six phone games for a team break or an office tournament. One person opens a room and can play along or run the scoreboard. Everyone else scans a QR code, follows a link or enters a six-digit code, then chooses a nickname and an avatar. No accounts or installs for players.

[Play Teamplay online](https://teamplay.sri-venkat-r-6582.chatgpt.site/) · [Source on GitHub](https://github.com/sri-venkat-22/Teamplay)

Choose **Practice** to try any game with four bots. For multiplayer, choose **Host game**, open the lobby and share its QR code or invite link.

![Teamplay game library](docs/home.png)

## Try it locally

Use Node.js 22.14+ and npm. From the repository root, run

```sh
npm ci
npm run build
npm start
```

Open [localhost:4173](http://localhost:4173) and choose **Practice** for three rounds against four bots. For multiplayer, choose **Host game** and keep the server running. Phones must be able to reach the computer on the same Wi-Fi. The server prints its network address. Set `PUBLIC_URL` to override the address used by invites.

## Pick a game

Filter the library by duration or switch to list view for a quick comparison. Select a cover to see the rules. Bookmarks, layout and sound preferences stay in this browser.

| Game | How to score |
| --- | --- |
| [Meeting Mutants](docs/meeting.png) | Study a fictional video meeting for eight seconds. Find the three desks that changed for 2 points each. No camera access. |
| [Pitch, Please](docs/pitch.png) | Pick a product, audience and promise from a random hand. Vote anonymously on other pitches. Each vote earns 1 point. A house pitch gives small groups another choice. |
| [After Hours](docs/mystery.png) | Send a teammate the record they requested for 2 points. Use your time log and their location clue to solve a case for 3. An archive supplies missed leads. |
| [Lunch Rush](docs/lunch.png) | Pick a stall, see the counts, then stay or switch secretly. Dumplings pay 5 points, pizza 3 and unlimited toast 1. Overfull lines pay zero unless you spend one of two priority passes. Capacity scales with table size. |
| [The 51% Club](docs/poll.png) | Vote privately on a workplace dilemma, then predict the percentage who picked A. Earn 100 minus the error in percentage points. |
| [Emoji Dispatch](docs/emoji.png) | Send three emojis to describe a mission. One disappears. Earn 3 for decoding your incoming clue and 2 if someone solves yours. |

**Quick game** keeps 2–10 players together for eight rounds, about four to eight minutes. Tied players share first place. When everyone locks in early, the next decision starts immediately.

Hosts can preview the bracket under **Tournaments** by setting the expected player count. **Office knockout** seats up to 100 players at balanced tables of 2–5. Each table sends one winner to the next stage after four rounds. Scores and passes reset. Ties go to the strongest individual rounds, then a random draw. At 100 players the bracket goes from 20 tables to four to one. Players can switch between their table and the full standings. Eliminated players can watch.

<img src="docs/meeting.png" width="200" alt="Study a meeting"> <img src="docs/pitch.png" width="200" alt="Vote on an anonymous pitch"> <img src="docs/mystery.png" width="200" alt="Solve a time and location puzzle">

## Design choices

- A shared room layout keeps the timer, score and main action in consistent places across all six games. A side panel shows live scores on larger screens. Phones open the same scores on demand.
- React and TypeScript share [message types](shared/model.ts) with Node.js. The local server uses a WebSocket per phone to keep choices, deadlines and results in sync.
- The [room](server/room.ts) owns timers, scores and advancement. The [office games](server/office.ts) and [quick breaks](server/games.ts) build a separate view for each phone so other players cannot inspect private choices. Players in small groups may infer votes from totals.
- A seat token in session storage supports same-tab refresh. Another connected player takes over after a 30-second host disconnect. Local rooms live in memory, so restarting the Node.js server clears them.

## Hosting

The public site runs the same game engine in a [Cloudflare Worker](hosting/worker.ts) through ChatGPT Sites. Phones send moves over HTTPS and check for room updates about once a second during play. Practice waits for a move or the next timer. A [D1 table](drizzle/0001_rooms.sql) stores room state between requests. Rooms expire after two hours of inactivity. Expired records are deleted when a new room opens.

With a Sites project configured in `.openai/hosting.json` and a D1 binding named `DB`, `npm run build` bundles the Worker and game assets into `dist/server/index.js`. A regular checkout builds for the Node.js server by default.

Run `npm run check` to type-check, build and test. The suite includes local 100-client WebSocket tournaments with accelerated result timers. For development, `npm run dev` rebuilds and restarts on edits.

The games adapt the Breakroom concepts and Lunch Bluff prototype. [Artwork and credits](docs/artwork.md) cover the original illustrations, generated game covers and reused assets.
