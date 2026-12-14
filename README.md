# Rally & Ruin.

An original English-language, isometric HTML5 real-time strategy game. Version 0.3.0 includes five campaign operations, a configurable skirmish against up to three CPU opponents and code-based free-for-all multiplayer for two to four people.

## Play.

Download the repository ZIP, extract it, and open **index.html** in a modern desktop browser to play solo. No install or external asset downloads are needed. Start with **Campaign → First Light**, or try **Skirmish** to choose a faction, starting credits, map, fog of war, opponents and difficulty.

To host multiplayer on a trusted network, use Node.js 22.13+ with built-in SQLite, preferably Node 24. From this folder, run the following command.

```sh
node server.mjs
```

Open [localhost on port 8080](http://localhost:8080). Other computers on your LAN should open the host computer’s LAN address on port 8080. All players must connect to the same server. Choose **Multiplayer → Host room** and give the five-character code to the guests. They enter it and choose **Join**. The host can start with two to four people. After refreshing the same tab, choose **Multiplayer → Rejoin**. Leaving through the game menu counts as surrender.

For a local-only test use `node server.mjs --host 127.0.0.1 --port 8080`. The built-in LAN server keeps rooms in memory. Restarting it clears matches. Static hosting and file URLs support solo play only. Do not expose the development server directly to the public internet.

## Field guide.

| Action | Control |
| --- | --- |
| Select / add units | Click, drag a selection box or hold Shift |
| Select all visible units of a type | Double-click a unit |
| Move / focus fire / repair / set rally point | Right-click the target with the appropriate selection |
| Attack-move | Q then click the terrain or minimap |
| Cycle formation for the next group move | G or the formation button under Orders |
| Stop selected units | X |
| Select all combat units | F |
| Construction / tech tree | B / T |
| Store / recall a control group | Ctrl + 1–9 / 1–9 |
| Pan / zoom | WASD, arrows, middle-drag / mouse wheel |
| Return to headquarters | Space |
| Cancel an order or open the game menu | Esc |

Keep the Command Center alive. A Supply Depot includes a hauler. The gold caches are finite. A Constructor builds and repairs structures. Build a Vehicle Factory and a Research Lab to reach the advanced branches of the tech tree. Maintain power to keep towers firing and queues moving. In the Support tab, use a recon sweep to scout. Repair drones and emergency credit grants unlock at two and five eliminations.

The game has three factions with different bonuses, eight structures, eight unit types, nine technologies and three support powers. A unit gains a rank every two eliminations, up to three. Each rank increases its damage.

## Movement and formations.

Select multiple units, press **G** to choose a formation, then right-click a destination. Compact lets units travel at their own speeds. Line, Column and Wedge set a common speed limit based on the slowest unit. Routes can split around an obstacle. Each unit looks for its own parking spot near the destination.

Ground units steer around structures, construction sites, rocks, trees, stocked supply caches and parked units. Aircraft can fly over them. Short grass and gravel are passable. The dashed lines show the current planned route and the rings show the group's target positions. Vehicle tracks fade after a few seconds. Disable **Smoke, dust and explosions** in Graphics to turn off tracks and dust.

## Research and tank ranks.

During a match, press **T** or click **TECH ★** in the top bar to open Research. Start with 1 Tech Point. Earn another every 60 seconds of game time and every three eliminations. A powered Research Lab reduces the passive interval to 30 seconds. Additional labs give no further speed bonus. Each upgrade costs 1, 2 or 3 TP according to tier. Cancel an active project to recover the points. Research leaves your credits untouched.

Bulwark tanks begin as Rookies and progress to Veteran, Elite and Ace after 2, 4 and 6 eliminations. Each promotion increases the size and duration of the visual burst. Elite and Ace add secondary flashes. Compare the four ranks in **Settings → Graphics → Tank impacts**. Rank has no effect on audio. The existing combat bonuses are unchanged.

## Audio and progress.

Choose **Settings → Audio → Add MP3 files** from either menu. Select multiple local files to loop a playlist in this browser tab. Music is not uploaded or included in the repository. Use **Settings → Audio → Test effects** to audition four examples from the 22 original stereo effects. The game places sounds across the stereo field and attenuates distant sounds. Adjust effects volume, ambient wind and music independently.

The game ships with the effects embedded in `assets/soundbank.js`. Regenerating this file is optional. Run `python3 scripts/soundbank.py` with NumPy, SciPy and FFmpeg with libmp3lame installed if you change the synthesis code.

The solo pause menu offers a manual save slot. Settings, campaign unlocks and saves use browser storage and are specific to the current origin and profile.

## Development.

No third-party packages are required for local play. Run the tests with `node --test test/*.test.mjs`. For a hosted Worker bundle with a D1 binding named `DB`, apply the SQL migration from `drizzle/`, run `bash scripts/build.sh`, then `node scripts/validate-artifact.mjs`. The generated Worker includes all assets. This build step is optional for local use.

Read [HANDOFF.MD](HANDOFF.MD) before making changes. Game artwork was generated for this project. The Barlow Condensed font is distributed under its [SIL Open Font License](assets/Barlow-LICENSE.txt).

