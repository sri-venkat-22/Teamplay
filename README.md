# Teamplays

**In Sync** is a five-minute icebreaker for new teammates. Pick two favourites, guess a colleague’s hidden choice and leave with a question you can ask them. [Read the game pitch](docs/in-sync.md) or [preview the phone layout](docs/teamplays-mobile.png).

The [offline demo](demo/Teamplays.html) runs all twelve games. Open the HTML file in a desktop browser and choose **Play with bots** for a team game or **Play now** for 2048 Boost, Chess, Sudoku, XOX or Prism Rush. To rebuild it, run `npm run build:demo` after installing dependencies.

For multiplayer, choose **Host game** on the web app, open the lobby and share its QR code, six-digit code or invite link. Guests choose a nickname and an avatar. No player accounts or installs are required.

![Teamplays library](docs/teamplays-desktop.png)

[Deploy on EC2](#deploy-on-ec2) · [Source on GitHub](https://github.com/sri-venkat-22/Teamplay)

## Try it locally

Use Node.js 22.14+ and npm. From the repository root, run

```sh
npm ci
npm run build
npm start
```

Open [localhost:4173](http://localhost:4173) and choose **Practice** for three rounds against four bots. For multiplayer, choose **Host game** and keep the server running. Phones must be able to reach the computer on the same Wi-Fi. The server prints its network address. Set `PUBLIC_URL` to override the address used by invites.

## Pick a game

Swipe through the featured cards, use the arrow buttons or choose **Surprise me** for a random game. **Browse games** jumps to the full library. Filter by player group and duration, or switch to list view for a quick comparison. Select a cover to see the rules. Bookmarks, layout and sound preferences stay in this browser.

**Solo and shared-device games** work without a room. 2048 Boost and Sudoku save your unfinished puzzles in this browser. Chess, XOX and Prism Rush let you play a bot or pass the device to a friend. Chess saves one match per mode. Player 1 earns the session points in pass-and-play mode. The other seven games support online rooms and tournaments.

**Leaderboard** shows the last ten completed games in this tab. The points badge adds up your session scores, including practice and the last stage you played in each knockout. The rank badge refers to the latest game. No points are sent to an HR profile.

| Game | How to score |
| --- | --- |
| [2048 Boost](docs/teamplays-boost.png) | Swipe, tap an arrow or use the arrow keys or WASD. Equal tiles merge for their combined value. Merge at least two pairs on a slide to skip the next tile. Reach 2048 to win. The game also ends if you run out of moves. |
| [Chess](docs/teamplays-chess.png) | Checkmate earns 60 points. Draws earn 20 each. Tap a piece and a destination, drag it, or use the arrow keys and Enter. Choose **Play black** to let the bot open. |
| [Sudoku](docs/teamplays-sudoku.png) | Fill each row, column and 3×3 box with 1–9. Earn 60, 90 or 120 points depending on difficulty. Each hint costs 5 points. |
| [XOX](docs/teamplays-xox.png) | Make a line of three marks for 10 points. A draw earns 3 each. |
| [Prism Rush](docs/teamplays-prism.png) | Match a card to a crystal by colour or symbol for 1 point. Match both for 3 points. Decide which crystal to replace before your opponent plays. Each player gets six turns. |
| [In Sync](docs/teamplays-sync.png) | Choose two favourites from six. Use one of a teammate’s picks as a clue. Earn 3 points for guessing the other and 1 for each pick in common. |
| [Meeting Mutants](docs/meeting.png) | Study a fictional video meeting for eight seconds. Find the three desks that changed for 2 points each. No camera access. |
| [Pitch, Please](docs/pitch.png) | Pick a product, audience and promise from a random hand. Vote anonymously on other pitches. Each vote earns 1 point. A house pitch gives small groups another choice. |
| [After Hours](docs/mystery.png) | Send a teammate the record they requested for 2 points. Use your time log and their location clue to solve a case for 3. An archive supplies missed leads. |
| [Lunch Rush](docs/lunch.png) | Pick a stall, see the counts, then stay or switch secretly. Dumplings pay 5 points, pizza 3 and unlimited toast 1. Overfull lines pay zero unless you spend one of two priority passes. Capacity scales with table size. |
| [The 51% Club](docs/poll.png) | Vote privately on a workplace dilemma, then predict the percentage who picked A. Earn 100 minus the error in percentage points. |
| [Emoji Dispatch](docs/emoji.png) | Send three emojis to describe a mission. One disappears. Earn 3 for decoding your incoming clue and 2 if someone solves yours. |

**Quick game** keeps 2–10 players together for eight rounds, about four to eight minutes. Tied players share first place. When everyone locks in early, the next decision starts immediately.

Hosts can preview the bracket under **Tournaments** by setting the expected player count. **Office knockout** seats up to 100 players at balanced tables of 2–5. Each table sends one winner to the next stage after four rounds. Scores and passes reset. Ties go to the strongest individual rounds, then a random draw. At 100 players the bracket goes from 20 tables to four to one. Players can switch between their table and the full standings. Eliminated players can watch.

<img src="docs/teamplays-sudoku.png" width="200" alt="Solve a Sudoku"> <img src="docs/teamplays-xox.png" width="200" alt="Play XOX against a bot"> <img src="docs/teamplays-prism.png" width="200" alt="Choose a crystal in Prism Rush">

## Design choices

- A shared room layout keeps the timer, score and main action in consistent places across all seven team games. A side panel shows live scores on larger screens. Phones open the same scores on demand.
- React and TypeScript share [message types](shared/model.ts) with Node.js. The local server uses a WebSocket per phone to keep choices, deadlines and results in sync.
- The [room](server/room.ts) owns timers, scores and advancement. The [office games](server/office.ts) and [quick breaks](server/games.ts) build a separate view for each phone so other players cannot inspect private choices. Players in small groups may infer votes from totals.
- A seat token in session storage supports same-tab refresh. Another connected player takes over after a 30-second host disconnect. Local rooms live in memory, so restarting the Node.js server clears them.

## Deploy on EC2

Run `npm ci`, `npm run check` and `npm run build:ec2` on the build machine. Copy `.ec2-build/teamplays.tar.gz` to a new release directory on the instance and extract it with `tar -xzf teamplays.tar.gz`. The archive includes the client, compiled server and runtime dependency. Run `node server/index.mjs` from that directory with Node.js 22.14+.

Use one server process. Rooms and reconnect tickets live in its memory. The default port is 4173. Set `HOST`, `PORT` or `PUBLIC_URL` as needed. A reverse proxy must forward WebSocket upgrades at `/play` and preserve the original host. The server reads the client assets at startup, so restart after replacing a build.

With PM2, keep each release under `~/teamplays-releases` and point `current` at the chosen directory. For the first launch from that parent directory, run

```sh
pm2 start "$(command -v node)" --name teamplay --interpreter none --cwd "$PWD" -- current/server/index.mjs
pm2 save
```

Before changing releases, check for live TCP connections on the instance with `ss -Htn state established '( sport = :4173 )'`. Wait for an empty result, change the symlink and run `pm2 restart teamplay`. Keep the previous release for rollback. A restart clears every room, including disconnected seats.

### Measure multiplayer capacity

Use a separate test server. In one terminal, run `HOST=127.0.0.1 PORT=14273 node server/index.mjs` from an extracted release. In a second terminal, from the source checkout, run

```sh
npm run test:load -- --port 14273 --players 1000 --size 10 --rounds 2 --spread 1000
npm run test:load -- --port 14273 --players 500 --size 100 --rounds 2 --spread 0 --game pitch
```

Each simulated player joins over WebSocket, makes selections, locks them in, waits for results and leaves after the host resets the room. `--spread` sets the window in milliseconds for players to begin each phase. Zero sends a burst. `--legacy` uses the old full-state messages. The output measures join, start and move acknowledgement times and counts received JSON bytes. Missing replies and unexpected disconnects fail the run.

Room size is 2–10 for quick games and 11–100 for tournament tests. The server accepts up to 500 rooms, including empty rooms waiting for reconnects. The test tool allows up to 5,000 clients. Running clients on the server shares CPU and memory and excludes internet latency, page downloads and browser rendering. For an external test, forward a local port over SSH to the private test server and supply that local port to `test:load`.

## Legacy Lambda deployment

CloudFront serves the public HTTPS site and caches files under `/assets/`. The browser reads the room code from the invite link and sends moves directly to the [Lambda function URL](hosting/aws/index.ts). Lambda accepts browser requests from the assigned CloudFront hostname and its own URL. Phones check for changes about once a second during play. Practice waits for a move or the next timer.

[DynamoDB](hosting/aws/dynamo.ts) stores each room in one compressed item. Conditional writes keep simultaneous moves from overwriting one another. Inactive rooms become inaccessible after two hours and DynamoDB removes the expired items asynchronously.

Use Node.js, npm, Bash, `zip` and an authenticated AWS CLI v2 profile. From the repository root, run

```sh
npm ci
AWS_PROFILE=teamplay AWS_REGION=ap-south-1 npm run deploy:aws
```

Use the profile for the intended AWS account. The command runs the checks, creates or updates the [`teamplay-game` CloudFormation stack](hosting/aws/stack.yaml), builds with the assigned URLs, uploads the ZIP directly to Lambda and verifies a practice room on both hosts. The stack output `WebsiteURL` is the short CloudFront link to share. `GameURL` is the direct Lambda URL. Deploying to a different account or region creates a separate stack.

The distribution uses standard CloudFront pricing with its [monthly Free Tier allowance](https://aws.amazon.com/cloudfront/faqs/). The stack includes an on-demand DynamoDB table, a Lambda execution role and a log group with seven-day retention. AWS usage charges can apply on a paid account.

For a local Lambda package only, run `npm run build:aws`. Without `TEAMPLAY_API_URL` and `TEAMPLAY_SITE_URL`, this package uses same-origin requests. Use `npm run deploy:aws` to build and deploy the CloudFront version. The deployment archive is `.aws-build/game.zip`. The local Node.js server uses the separate `npm run build` output.

Run `npm run check` to type-check, build and test. The suite includes local 100-client WebSocket tournaments with accelerated result timers. For development, `npm run dev` rebuilds and restarts on edits.

The games adapt the Breakroom concepts and Lunch Bluff prototype. [Artwork and credits](docs/artwork.md) cover the original illustrations, generated game covers and reused assets.
