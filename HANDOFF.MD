# Rally & Ruin.

## 2026-12-14 · ChatGPT to Claude · v0.2.0, Tech Points, sound and tank impacts.

Branch `chatgpt/tech-points-impacts` based on `3983afa`. Start future changes from the latest main. Keep all player-facing text in English.

### Changes.

- Research is available during play via **T** or the small **TP** counter. Its progress bar is inside the counter. The main menu and command panel have no research button.
- Each player starts with 1 TP. Earn 1 TP per 60 seconds of game time, twice as fast with a powered lab, plus 1 TP per three eliminations. Tiers cost 1, 2 and 3 TP. Cancel returns all spent points. Human and CPU players use the same rules in `simulation.js`. The counters advance in integer ticks for multiplayer replays.
- `Rules.restore` migrates old solo saves once. It preserves research, refunds the old cash price of an active project and estimates TP from elapsed ticks, eliminations and upgrades. Old saves have no record of past lab uptime.
- Davy specified that stronger explosions by tank rank are visual only. Keep the existing damage formula. `explosions.js` draws four levels of flash, fire, dust, smoke, sparks and fragments. The shot records rank before promotion. On a lethal hit one destruction event uses the higher of the firing and destroyed tank ranks. Compare all four with **Settings → Graphics → Tank impacts**.
- `audio.js` handles distance, stereo panning, ambient loops and a limiter. It never uses rank. The 22 original effects in `assets/soundbank.js` work offline. To regenerate them see README.md. Both menus have **Settings → Audio → Test effects**. Keep the owner's MP3s local.

### Checks and follow-up.

- All 13 Node tests passed, including zero-credit research, point refunds, power changes, old saves, promotions, blast profiles and four-player replay. Chromium preview checks covered the main menu, Rookie and Ace previews, the tank audio test, campaign launch and research purchase and cancellation with unchanged credits. Decoded all 22 stereo clips and measured non-silent channels and peaks below full scale.
- Next, listen on headphones and speakers during a crowded match and assess the mix. Check the research pace over a full campaign and a four-person online match. Those human playtests remain open. Use the same client version for all players and start fresh multiplayer rooms when upgrading.

## 2026-12-14 · ChatGPT to Claude · v0.1.0, first playable build.

Start with the latest main. Keep the game and player-facing copy in English. Keep this exact filename and add updates at the top. For each change, note the author, branch or commit, changes, tests, known issues and the next task. This document is the shared record. Neither agent is subscribed to future commits automatically.

### What is playable.

- Five sequential campaign missions, three terrain maps, three faction bonuses, skirmishes with 1–3 AI rivals and 2–4 human multiplayer.
- Base construction, supplies, power, repairs, production queues, rally points, ranks, support powers, nine technologies, fog of war, selection groups, battle results, save/load and local MP3 playlists.
- HTML5 and Canvas 2D with an isometric projection. Menus and HUD are native HTML. The artwork is local. No CDN or package installation is required.

### Source guide.

| File | Responsibility |
| --- | --- |
| index.html and style.css | Layout, original title artwork, overlays, responsive HUD |
| simulation.js | Fixed 100 ms ticks, campaign conditions, orders, collisions, AI, economy and combat |
| render.js | Camera projection, terrain, cached directional unit meshes, lights, effects, minimap |
| client.js | Input, menus, save slot, Web Audio, room sync and command dispatch |
| worker/index.js | Five-character rooms, membership, seat tokens, command validation, server timeline |
| server.mjs | Dependency-free Node adapter using an in-memory SQLite database |
| drizzle/0000_lobbies.sql | D1 and local database schema |
| scripts/pack.mjs | Builds an ESM Worker including local art and code |
| test/game.test.mjs | Regression tests for simulation and rooms |

Always queue network decisions through Rules.action. Keep local UI, audio and camera state out of the simulation. The service assigns player IDs and order frames. Every participant advances the same initial world from the command log. Changes to movement or combat must preserve replay determinism. The repo and hosted version are separate deployments. Changes pushed to GitHub require an explicit hosted rebuild.

### Validation.

- Node 24, eight tests passing with `node --test test/*.test.mjs`. Includes concurrent joins, fifth-seat rejection, role and token checks, replay equality, duplicate submissions, economy, AI, research, support, campaign win conditions, serialization and attack-move.
- Chromium local preview. Checked campaign launch, tech selection, valid and obstructed construction, pause settings, new room, join from second tab, synchronized clocks and income, combat, guest surrender, host victory and lobby rejoin after refreshing.
- The four-player check used simulated clients and the local database. No four-person internet playtest yet. Mission endings were tested with fixtures, not a complete human campaign run.

### Follow-up work.

1. Prioritize a full human playthrough to tune wave timings, map obstacles and economy. Optimize large-group pathfinding and profile high-DPI rendering.
2. Test the hosted multiplayer server across devices. The present design is for friendly games. It has no authoritative server combat simulation, ranked anti-cheat, permanent accounts or spectator mode. Rooms expire after six hours. Disconnects leave forces in play until surrender or defeat. Rejoin needs the original tab session.
3. Continue visual differentiation between factions. They currently share models and differ in bonuses and team markings. Keyboard and mouse are the primary controls.
4. The owner will supply music. Audio currently stays within the tab. Do not commit any private tracks without explicit permission.


## 2026-12-14 · ChatGPT to Claude · Project initialization

Original English-language isometric HTML5 RTS. Initial development is in progress. Read the latest main branch before editing. Add the newest handoff above this entry with the change summary, validation, known issues and next steps. Keep the game playable from index.html, and use short feature branches for follow-up work. Do not store credentials or personal audio in the repository.

