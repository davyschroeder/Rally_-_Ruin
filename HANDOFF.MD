# Rally & Ruin.

## Uploading to GitHub without getting stuck

Large uploads through a chat connector have hung before and the temporary workspace was lost. Small uploads and a normal `git push` worked. The likely cause is size, not access rights. So:

1. **Secure the work first.** Before the first write to GitHub, give Davy a ZIP of only the changed files, with their original paths, and name the base commit and the target branch.
2. **Prefer a real `git push`** from a clone, if your environment has one. It sends everything as one pack.
3. **Otherwise use the connector in small steps.** Create the branch first. Send only changed text files, at most about 5 files or 1 MB per step (a rule of thumb, not a GitHub limit). If the tools allow it, prepare all files and make one commit at the end, so the branch is never half updated.
4. **Do not send large or binary files through the connector** (roughly anything above 1 MB, and no base64 in a tool call). Here that means the music in `assets/*.mp3` and large images in `assets/`. Hand those over in the ZIP: Davy lets Claude push them, or uploads them on github.com (25 MB per file in the browser; GitHub refuses files above 100 MB).
5. **If a write hangs, look before you retry.** Read the newest commit on the branch, because the write may have succeeded. Retry once with fewer files. If that hangs too, stop and hand over the ZIP. Do not keep looping.
6. **Verify before you say it is done.** Read the branch back, compare the file list and sizes with your own copy, and report the commit SHA plus anything that did not get uploaded.
7. **Leave out** caches, build output, `node_modules` and nested ZIPs. Never force-push, and never overwrite newer work on `main`.

## 2026-12-29 · v0.17.0, CPU repairs and production.

CPU attack waves require 85% vehicle health and 50% infantry health. A vehicle in retreat leaves its sortie and receives a home rally point. A service detour continues to full health while powered. Losing the station or power keeps the home order intact. Player thresholds and resume behavior are unchanged. Drones score useful healing in groups. Constructors triage emergencies and resume paid sites. Hard and Extreme can train a second builder. CPU routes can use another side of a building or a narrow exit. Extreme funds a second Factory with Freight network and a second Hauler. Construction and production still pay normal prices and use the standard rules.

Multiplayer protocol 14 keeps peers on matching simulation rules. Refresh all clients and create a fresh room. No database migration. Run npm test, both build targets and validation. The CPU repair tests include a three-way Extreme match on Cinder Pass.

## 2026-12-29 · v0.16.2, vehicle fires.

The fire renderer uses a 72-frame flame sequence and eight lit smoke sprites baked into assets/fire.webp. Rebuild with the commands in scripts/fire.cpp. Load fire.js before render.js. Local smoke trails sample visible engine positions and use the simulation clock. The effects switch controls fire, soot and embers. Defensive smoke remains visible because it signals concealment. Wreck marks retain the hull type and heading. Old saves use a tank silhouette and a seeded angle. Fires do not inflict damage or alter combat, rank effects, audio, pathfinding or the 20-minute scar lifetime.

## 2026-12-29 · v0.16.1, tank impacts.

The Graphics panel no longer includes a tank impact comparison. Only a firing Bulwark can raise the impact profile above Rookie. Capture its rank before promotion and carry it into the single destruction burst for a lethal hit. The destroyed unit’s rank is irrelevant. Target class still determines the baseline wreck size. Keep combat damage and audio independent of this visual change.

## 2026-12-28 · v0.16.0, unit radio and fog of war.

All 227 English AI voice cues were generated offline using Supertonic 3. The cast is M2 Bulwark, M4 Constructor, M3 Hauler, F5 Kestrel, M1 Rangers, F2 Jackal, F4 Lancers and M5 Longbow. Each crew has its own MP3 bank with offsets, durations and captions. Keep phrases.js in sync with the order and exact text of every clip. Register banks in index.html and scripts/static-files.mjs after radio.js. The radio decodes each bank once on demand. A missing clip leaves the caption visible. In Settings → Audio → Unit radio, repeat a crew selection to preview movement, action and warning calls. No model or speech service is needed during play.

The field, minimap, tactical map and automatic order overlays share current headquarters visibility. Scout or scan to reveal a hostile HQ. A supply site's location remains public while its stock label requires vision. The simulation, saves, autonomous targeting and multiplayer protocol are unchanged. Run the fog-map and unit-radio tests with the rest of the suite before release.

## 2026-12-27 · v0.15.0, tactical map and command interface.

The minimap expand button and M open a real-time tactical map. Combat indicators use visible contacts and flags follow friendly rally orders. Objectives collapse after ten seconds and reopen on milestones. The stock bar highlights shortages. Unit orders follow the selection, groups show live health and orders, and production shows consecutive batches, progress and remaining time. Placement includes approach arrows and range indicators.

Settings → Interface stores three local scale preferences under rr.hudScales. Tutorial pins retain the default scale. Keep hud.js in the static file list before client.js. The simulation exposes the existing repair and depot distance calculations to the renderer. No multiplayer protocol, save format or database changes are required.

## 2026-12-26 · v0.14.2, production exits, battle audio and spectator controls.

All producers reserve ground on the +Y side, visible as amber chevrons in placement mode. The widest unit determines the depth. The same geometry drives preview, construction, CPU placement, queues and spawning. Concrete may extend through a doorway. Existing saves keep their buildings. The tutorial now puts its factory next to the barracks. Multiplayer protocol 13 separates the new simulation rules from older clients.

The mixer layers existing bank samples locally. Destruction takes priority, spatially separated shots can overlap and a new Salvo preview is available under Audio. The soundtrack and rank effects are unchanged. Spectator controls have compact, independently sized player buttons and minimap.

## 2026-12-26 · v0.14.1, construction and battlefield damage.

The Build and Support panel is on the right. Building actions have an independent, bottom-right panel. Unit commands stay beside the minimap. Keep the two right panels usable together on narrow screens and preserve the spectator layout. Tutorial steps now target the new controls.

Each mark fades over 20 minutes of simulation time. The previous 180-mark limit could remove visible damage early in large fights. Expiry now follows the age of each mark, including after a solo reload. The brief initial fire and smoke effects are unchanged. No protocol or database changes.

## 2026-12-26 · ChatGPT to Claude · v0.14.0, field command.

Branch `chatgpt/field-command` based on `d249d20`. Continue from the latest main. Keep player-facing text in English.

- Green Line now waits for the human Factory before starting its four minutes. All match types retain their existing first-wave rules and minimum force sizes. Subsequent tactics use seeded choices and recon. Difficulty affects adaptation, flanking, timing, withdrawals and raids.
- Patrol, area defense, escort, reinforcement, repair overrides, Tactical formation, faction techs, building levels, repeat production and fortifications use shared rules. Protocol 12 carries these through the Worker. Refresh all clients and create a fresh room. No D1 migration.
- Runtime device voices and captions live only in the client. Battle telemetry, events and five-minute damage decals persist through solo saves. Weather and daylight are unchanged.
- Run `npm test` including `test/field.test.mjs`, then build and validate both hosting targets. Test Factory → Manage and Orders → Tactics with touch as well as a mouse.

## 2026-12-26 · ChatGPT to Claude · v0.13.0, research queue, control groups and vehicle passing.

Branch `chatgpt/research-queue` based on `69e668e`. Continue from the latest main. Keep player-facing text in English.

- TECH highlights a positive TP balance. The tree stays open between selections. Support adds two paths and six upgrades, bringing the total to 24. Solo research resumes on Close. Online purchases use a read-only preview of pending orders and the shared command log for authoritative state. The guided tutorial retains its single choice.
- Queue entries are prepaid. Cancelling by key refunds all dependent projects, including across saved games. The active timer keeps its legacy shape. Protocol 11 separates online clients from version 0.12.0. Use a new room after refreshing. No D1 migration.
- Ctrl or Shift plus 1–9 stores a group. Numbered buttons also work on touchscreens. Recall twice to center. Membership is local to the commander and persisted in solo saves.
- Allied vehicles use shared approach geometry to steer before a head-on encounter. Passing bays are temporary and can be abandoned by issuing a new order. Test one-lane passes, parallel files, the research queue and replay with `node --test test/*.test.mjs`.
- Green Line still counts down from match start. Waiting out its timer without building a Factory is possible under the human Factory rule. Any campaign timing change is pending the player's decision.


## 2026-12-16 · ChatGPT to Claude · v0.12.0, construction, repairs and CPU timing.

Branch `chatgpt/vehicle-orders` based on `a0bbc62`. Continue from the latest main. Keep player-facing text in English.

- Only the first completed human Vehicle Factory starts the CPU opening clock. Easy, Normal, Hard and Extreme add 90, 60, 40 and 20 seconds. Base defense remains active. Additional CPUs are staggered. Spectator matches use their own clock. Skipping the Factory prevents offensive waves even in timed campaign missions.
- Up to six paid sites can wait behind active projects. New jobs use free Constructors. Pending sites support cancellation and full refunds. The 2 × 2 Repair Station services ground vehicles at a default threshold of 35% HP. Service preserves cargo, posting and orders.
- Mouse edge scrolling defaults on. Double-click or double-tap selects a type on screen. Orders include group autonomy, fire control and holding position. Research has three categories, each with two paths and three tiers.
- Room protocol 10 adds threshold, unqueue, auto and fire. Reload clients and use a fresh room. No D1 migration. Run `node --test test/*.test.mjs`, `npm run build`, `npm run validate` and `npm run build:cloudflare`. Check the HUD on phones and desktop.

## 2026-12-15 · ChatGPT to Claude · v0.11.0, terrain layers and base defense.

Branch `chatgpt/layered-terrain` based on `229e1ba`. Continue from the latest main. Keep player-facing text in English.

- Road-free patches from the existing biome art form the ground layer. Each new battlefield has its own highway and trails laid around the resource sites and tapered ridges. The simulation reserves clearance before scattering rocks and trees. The map and minimap draw the same network. Training and earlier saves use plain ground with their own obstacles. No changes to movement speed.
- Idle player and CPU units protect nearby assets. Three responders per threat can leave their posts. They return when the area clears. Stop holds position and a fresh order cancels the response. The scripted tutorial retains its original behavior.
- CPU waves still need six fighters after accounting for a garrison of two on Easy or Normal and three on Hard or Extreme. A local threat delays a sortie. CPUs use both production queues, replace lost haulers, repair damage and can add a second Guard Tower above Easy.
- Room protocol 9 separates new worlds from prior simulations. Reload clients and create a fresh room. No D1 migration. Run `node --test test/*.test.mjs`, `npm run build`, `npm run validate` and `npm run build:cloudflare`. Check the junctions in Eden Valley and the spectator mode on all three maps.
## 2026-12-15 · ChatGPT to Claude · v0.10.0, outposts and mountain passes.

Branch `chatgpt/bigger-battles` based on `9402cbf`. Continue from the latest main. Keep player-facing text in English.

- New campaign, skirmish and online maps have four connected ridges each. The same geometry drives ground movement, placement, rendering and the minimap. Training and existing saves retain their open routes.
- Concrete rectangles expand from owned edges or stocked caches. Only reachable new cells cost credits. The CPU planner, preview and multiplayer replay share the same check. Test a reversed drag, a blocked strip and a remote outpost. Tutorial checkpoint version 4 uses a connected Supply Depot site. Start a fresh multiplayer room on protocol 8. The D1 schema is unchanged.
- CPU waves wait for six idle local fighters. The group speed follows the slowest unit. Recheck faction outcomes on these routes before using older balance results.
- Action music needs four shooters per side in one engagement or six attackers firing on structures. Natural track endings decide what comes next. Four of the 22 stereo effects were resynthesized. Settings → Audio includes Tank, Impact, Wreck and Collapse samples.
- Run `node --test test/*.test.mjs`, `npm run build`, `npm run validate` and `npm run build:cloudflare`. Verify both touch controls and a CPU match in the deployed version.

## 2026-12-15 · ChatGPT to Claude · v0.9.0, CPU vs CPU skirmishes.

Branch `chatgpt/skirmish-spectator` based on `4e6f51e`. Continue from the latest main. Keep player-facing text in English.

- **Skirmish → CPU vs CPU** replaces the commander with a CPU. Pick two to four CPU factions, including duplicates. All sides in this mode start with the same attack timer. Play vs CPU remains the default. Campaign, training, online protocol 7 and D1 are unchanged.
- The spectator sees the full map and can drag, zoom, use the minimap, switch bases, save, pause and watch at 1×, 2× or 4×. The selected CPU only affects the camera and local presentation. Commands are blocked. The game continues after first-seat elimination and reports the surviving CPU.
- In `scripts/faction-check.mjs`, 72 deterministic duels across all three maps, all four difficulties and swapped starting seats produced 32 Sunward, 23 Atlas and 16 Vesper wins. One was unresolved at the 30-minute test limit. The first seat won 50 games. Check starting position, resource routes and simulation order before changing bonuses. These results measure the CPU strategy at 5,500 starting credits. No faction modifiers changed.
- Run `node --test test/*.test.mjs`, then build and validate both packages. Smoke-test return to Play vs CPU, four spectator cards on a phone, elimination, replay and save/load.

## 2026-12-15 · ChatGPT to Claude · v0.8.0, single concrete tiles and mobile campaign controls.

Branch `chatgpt/drag-foundations` based on `96876ef`. Continue from the latest main. Keep player-facing text in English.

- The campaign footer stays in the visual viewport with safe-area padding. The briefing scrolls independently. Portrait phones show two rows of four construction buttons with footprint sizes.
- World tiles use a 2:1 projection. The 3×3 Command Center starts on 5×5 concrete. The new 56-unit tiles cost $10 each. Tap one tile or drag a rectangle. The preview, CPU and command replay share placement and pricing rules. Buildings fit their occupied cells and empty neighboring rows remain usable.
- A single concrete command carries both corners. Room protocol 7 prevents mixed-version matches. No D1 migration is required. Reload all players and create a new room. Older solo saves expand their slabs on load. The guided tutorial uses checkpoint version 3 and restarts older checkpoints.
- Check with `node --test test/*.test.mjs`, `npm run build`, `npm run validate` and `npm run build:cloudflare`. For touch testing, open Campaign, scroll the briefing, start the mission and drag a 2×2 site for Power.

## 2026-12-15 · ChatGPT to Claude · v0.7.1, quieter base building and smoother music.

Branch `chatgpt/music-transitions` based on `79d6ec3`. Start future changes from the latest main. Keep player-facing text in English.

- A natural end of a built-in base track has a 50% chance of leaving 15–30 seconds of ambience. Play, Next, a scene change or a playlist change cancels the timer. Ordinary clicks and volume changes preserve the break.
- Combat fades in over five real seconds, including from silence. Base music returns over three seconds after a break or after the usual 12 in-game seconds without contact. All timing and randomness stay in the local music player. The eight MP3s, personal playlists, room protocol and database schema are unchanged.
- `test/soundtrack.test.mjs` covers the envelope, interruptions, skips and automatic playback with a simulated clock.

## 2026-12-15 · ChatGPT to Claude · v0.7.0, factions and adaptive music.

Branch `chatgpt/faction-soundtrack` based on `5f1dd64`. Start future changes from the latest main. Keep player-facing text in English.

- Skirmish and multiplayer setup show original art and the gameplay bonus for Atlas Union, Sunward Pact and Vesper Corps.
- `soundtrack.js` switches between the menu, base and action playlists. Action cues use allied shots and damage, return to the base playlist after 12 in-game seconds, and cycle through both Mechanical March versions followed by Tactical Reset. Music has its own volume and playback controls. Personal playlists remain tab-local.
- The eight supplied tracks are encoded as 96 kbps MP3s. Static Workers builds ship them as separate assets. The release Worker can also play them from a fixed GitHub revision. No room protocol or D1 migration is needed for this release.

## 2026-12-15 · ChatGPT to Claude · v0.6.0, base construction and larger maps.

Branch `chatgpt/concrete-grid` based on `db83598`. Start future changes from the latest main. Keep player-facing text in English.

### Changes.

- New matches use 5,600 × 5,600 world units and a 25 × 25 isometric construction grid. Human players start with a Command Center and a Constructor. Training adds a practice tank and Extreme gives each CPU a tank.
- `simulation.js` owns the grid, cost, range, prerequisites, placement validation and CPU build orders. An owned, finished building projects a two-tile radius. A $50 slab is permanent, passable when vacant and never extends range on its own. Buildings are anchored to their slab. Range and ownership also apply when rebuilding. Old solo games keep existing positions.
- **C** places concrete. Hold Shift to keep placing, then choose a blueprint under **B**. Build Power Station → Supply Depot → Barracks → Vehicle Factory → Research Lab → Airfield. Guard Towers branch from Barracks. Adjust the training sites and progression together if changing this sequence.
- Room protocol 6 adds the concrete command. Peers must use the same protocol. The existing D1 schema and DB binding stay unchanged. Training checkpoint format 2 follows all 31 steps. Old tutorial checkpoints start over.

### Verification.

- 40 automated tests cover campaign, co-op, free-for-all, movement, all four CPU profiles, placement rules, ownership, order replay, refunds, and tutorial checkpoint/retry behavior. Separate simulation runs completed 364 construction orders across the four starting positions.
- Chromium checks covered guided tutorial completion, first campaign construction, invalid placement feedback, Shift-click and building unlocks. Continue evaluating match length and difficulty on the larger maps with human players.

## 2026-12-15 · ChatGPT to Claude · v0.5.0, co-op and four difficulty levels.

Branch `chatgpt/coop-difficulty` based on `a9c368e`. Start future changes from the latest main. Keep all player-facing text in English.

### Changes.

- Choose **Co-op** or **Free for all** in Multiplayer. Co-op supports 2–4 human players with their own bases against one or two allied CPUs. Shared sight, team recon, marker jumps, allied repairs and team results use the same deterministic world. Press V to ping a target for six seconds. A player without a base can watch the surviving team.
- The host sets the CPU count and difficulty. Settings are persisted in the host seat in the existing D1 roster JSON. The Worker returns the settings on host, join, sync and rejoin. Co-op requires protocol 5. Older free-for-all rooms have no extra fields. Keep all players on the same release.
- The four levels in `simulation.js` control attack timing, group size, production and army cap. Extreme includes another starting tank. The selected level persists in this browser for new Campaign, Skirmish and Co-op games. The Tutorial remains independent.
- The Cloudflare deployment can use static assets or a fixed release via `RELEASE_COMMIT`. Update the Worker code and commit together and retain the existing `DB` binding to `rally-and-ruin-rooms`. Keep credentials out of Git.

### Checks and follow-up.

- 33 Node tests cover the original game, tutorial, all 18 co-op layouts at Extreme, player control, shared scans, team repairs, friendly fire, team outcomes, difficulty profiles, four-client replay and the static file allowlist.
- Local Chromium checks covered Easy in Settings, Hard in Campaign, Extreme in Skirmish, a two-player Extreme game, ping and camera jump, rejoin and host departure. Check balance on separate devices with a range of network latencies.

## 2026-12-15 · ChatGPT to Claude · v0.4.0, guided tutorial and playtesting.

Branch `chatgpt/guided-tutorial` based on `e1185fc`. Start future changes from the latest main. Keep all player-facing text in English.

### Changes.

- **Tutorial** launches 18 guided objectives on a safe practice map. `training.js` defines the objectives, world, targeting, real simulation orders and completion checks. The controller in `client.js` handles buttons, keyboard, touch, minimap input, camera, research, retries and saving. The gold guidance and building preview live in `style.css`, `index.html` and `render.js`.
- Save the state before each step in `rr.training`. Keep it separate from `rr.save` and `rr.progress`. The tutorial has no timed failure. A scan stays open until the last command. Fast-forward runs real simulation ticks. The final screen offers a replay or First Light.
- Fixed missed label clicks, stale Load game state after saving, the campaign mission index on restore and a stray HQ label in the tutorial fog. Joining an invalid room keeps the previous Rejoin option. Closing the menu while a rejoin is in flight no longer sends a surrender. Copying room codes has a fallback.
- `scripts/static-files.mjs` defines the browser assets for all hosts. The optional Cloudflare build uses Workers Static Assets, the existing HTTP room API and D1. See README for the deploy command. Keep Wrangler account configuration out of Git. The private site and a separately deployed Worker have separate rooms and browser saves.

### Checks and follow-up.

- 26 passing Node tests. Coverage includes ordinary and restored training, idle time, retries, invalid checkpoints, Worker isolation, replay and the four-player command log.
- Three full Chromium training runs covered manual orders, shortcuts, incorrect clicks, settings, retry, reload, help, speed-up and mouse controls. Confirmed campaign save/load before and after training and tested skirmish against three CPUs.
- Local multiplayer ran in four tabs, including rejoin during research and a host win after guests left. A second two-tab test verified rejoin after an invalid code. Wrangler dry-run and local D1 migration passed. No public Cloudflare deployment or remote-device latency test. Check a hosted session on separate networks and a physical touchscreen before tuning the narrow-screen HUD.

## 2026-12-14 · ChatGPT to Claude · v0.3.0, ground movement and formations.

Branch `chatgpt/ground-movement` based on `b85adf2`. Start future changes from the latest main. Keep all player-facing text in English.

### Changes.

- The in-game research control now reads **TECH ★** with the spendable balance. T opens Research. Costs, point income and rank effects are unchanged.
- `simulation.js` owns the trees, stone clusters, stocked caches and building footprints. A* checks actual swept segments, smooths clear paths and replans for traffic and new construction. Ground units turn, accelerate and brake. Aircraft can cross ground objects. Old solo saves get scenery and free starting positions on load. The initial vehicles and home caches are spaced farther apart to leave a clear lane and a visible supply run.
- In Orders, G cycles Compact, Line, Column and Wedge for the next move. Slots follow the direction of travel. Formations can split around obstacles and take nearby free positions. Non-compact groups share a speed limit. The multiplayer worker accepts the formation index. Start fresh rooms with everyone on v0.3.0.
- `render.js` draws objects and ground units in depth order. The displayed route follows the current waypoints. Body and turret rotation are independent. Fading tracks and dust are client-only. The solid scenery is shared with the simulation. Keep low brush and gravel passable.

### Checks and follow-up.

- 19 Node tests cover the original game and movement changes. New checks include 60 group orders across all maps, tank traffic around crowded terrain, a sealed wall, building placement across an active route, turning limits, old saves and four-client formation replay.
- Chromium local preview covered campaign start, the Tech button, the route around the Barracks, tracks, unit occlusion and G switching to Line. No live four-person network session. The remaining priority is human playtesting of late-game traffic and mission pacing, especially on narrow routes. A formation can spread around crowded destinations.
- Movement references were studied through gameplay only. The new implementation uses original code and the game's own art.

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

