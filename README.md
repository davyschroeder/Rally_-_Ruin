# Rally & Ruin.

An original English-language, isometric HTML5 real-time strategy game. Version 0.17.0 includes a guided tutorial, five campaign operations, playable and spectator skirmishes with up to four commanders and code-based co-op and free-for-all multiplayer for two to four people.

## Play.

Download the repository ZIP, extract it, and open **index.html** in a modern desktop browser to play solo. No install or external asset downloads are needed. Choose **Tutorial** to learn the controls, **Campaign → First Light** to start the campaign or **Skirmish** to choose a faction, starting credits, map, fog of war, opponents and difficulty.

To host multiplayer on a trusted network, use Node.js 22.13+ with built-in SQLite, preferably Node 24. From this folder, run the following command.

```sh
node server.mjs
```

Open [localhost on port 8080](http://localhost:8080). Other computers on your LAN should open the host computer’s LAN address on port 8080. All players must connect to the same server. Choose **Multiplayer → Host room** and give the five-character code to the guests. They enter it and choose **Join**. The host can start with two to four people. After refreshing the same tab, choose **Multiplayer → Rejoin**. Leaving through the game menu counts as surrender.

For a local-only test use `node server.mjs --host 127.0.0.1 --port 8080`. The built-in LAN server keeps rooms in memory. Restarting it clears matches. Static hosting and file URLs support solo play only. Do not expose the development server directly to the public internet.

## Watch a skirmish.

**Skirmish → Play vs CPU** is the default. Choose **CPU vs CPU** to give the first seat to the computer. Choose two to four players, a faction for each, a map, a difficulty and starting credits. Select **Watch battle** to see the entire battlefield. All CPUs use the same difficulty and initial attack timer. Each one controls its own base, spending and army.

Select a colored CPU panel or press **1–4** to visit that base. Drag to pan, use the minimap to jump to a location and pinch or scroll to zoom. **Space** returns to the selected base. The speed button cycles through 1×, 2× and 4× without changing the speed of other modes. The menu lets you pause, save or restart the match. You can keep watching after a CPU is eliminated. The result screen identifies the winning CPU and shows all kill counts.

Atlas Union factory vehicles have 20% more health. Sunward Pact haulers deliver 25% more credits. Vesper Corps combat units have an 18% movement speed bonus. These are shared unit types with different bonuses.

For a reproducible head-to-head check, run `node scripts/faction-check.mjs 1 0`. The two arguments select difficulty (0–3) and map (0–2). The script runs all six ordered pairs with 5,500 credits per side and stops each test at 30 simulated minutes. Factions and seats are zero-indexed in the JSON output. A null result means no winner at the cutoff. The playable game has no such time limit.

## Tutorial.

Choose **Tutorial** in the main menu. The 31 objectives take you from selecting a Bulwark to winning a practice battle. Learn movement, concrete placement, base expansion, supply collection, production, Tech Points, group formations, recon and attack-move. The enemy has no defenders or reinforcements. Take as much time as you need.

Follow the gold rings and highlighted buttons. On a desktop, right-click the movement target or select **Move** and left-click. You can also tap on a touchscreen. Wrong orders are blocked. **Show target** restores the camera. **Do it for me** performs the current action and **Finish now** speeds through the wait. In Research choose the gold upgrade or use the help button.

Use **Menu** or **Esc** for **Retry this step**, settings, the manual, a full restart or the main menu. In Research, Esc returns to the previous step. With browser storage enabled you can resume from **Tutorial → Resume training** after closing the page. A checkpoint records the start of each step. Reloading during construction, for example, lets you place the factory again. Training uses its own slot and leaves your solo save and campaign unlocks alone.

## Co-op and difficulty.

Choose **Multiplayer → Co-op**. The host chooses a map, one or two enemy CPUs, and a difficulty. Select **Host room**, then share the same website URL and five-character room code with one to three friends. They choose **Multiplayer**, enter the code and press **Join**. The host starts the game when everyone is ready. Joining and rejoining use the host settings. **Free for all** remains available for players who want to compete against one another.

Each player controls a separate base, army, economy and research queue. Your team shares vision and recon scans. You can repair a teammate’s completed structures with a Constructor and heal their units with Repair drones. There is no friendly fire. Press **V** or **Ping** and click the battlefield or minimap to mark a target for six seconds. Click a teammate’s name to jump to their ping or base. If your HQ falls, you can spectate. The team wins by eliminating every CPU HQ and loses when its last HQ falls.

Choose **Easy**, **Normal**, **Hard** or **Extreme** in **Settings → Game**, Campaign, Skirmish or Co-op. The default is Normal. Harder levels shorten the attack timers, speed up production and raise army limits. A CPU sends six or more units together and keeps at least two defenders at home on Easy and Normal or three on Hard and Extreme. It delays departures during a raid, repairs damaged structures and can replace a lost hauler. Each group moves at the pace of its slowest member. Extreme also gives each CPU an extra tank. A change in the pause menu affects new games. Saved games, the next mission after a victory and running multiplayer matches retain their current difficulty. Training is untimed.

At higher difficulties CPUs more often adjust their production to scouted units, evaluate different approaches to the base, vary intervals according to funds and local forces, retreat after losses and raid supply lines. The four-minute Green Line clock starts on completion of your first Factory.

CPU vehicles need at least 85% health to join a new attack. Damaged vehicles can break off, return for repairs and regroup at home. If power or the Repair Station is lost they wait for service or field repairs. Repair drones favor groups under fire and veteran crews. Constructors can interrupt construction to save the Command Center or a critically damaged building, then finish the paid project. Hard and Extreme can train a second Constructor when urgent jobs overlap.

Extreme prioritizes Freight network and can run a second Hauler. It budgets for a Repair Station, power and a second Vehicle Factory. Both factories can work at once when credits and unit capacity allow.

In Campaign and Play vs CPU, opponents can defend immediately. The first attack requires the first completed **human Vehicle Factory**. In co-op the first human teammate to finish one starts the shared clock. A CPU Factory has no effect on that clock. Subsequent opponents wait an extra 8.5 seconds per seat. A ready group still needs enough troops and a secure base. The clock continues if the Factory is later sold or destroyed.

| Difficulty | Earliest first attack after your Factory | CPU vs CPU, from match start |
| --- | --- | --- |
| Easy | 90 s | 150 s |
| Normal | 60 s | 120 s |
| Hard | 40 s | 105 s |
| Extreme | 20 s | 90 s |

## Cloudflare multiplayer.

The Cloudflare build serves the game and its room API from one address. Workers Static Assets delivers the game files. A Worker and a D1 database store the room roster and ordered commands. Clients poll the server and run the same simulation locally. This version uses HTTP and supports two to four players. Players can use different networks.

When deploying the Worker without a static asset bundle, bind `RELEASE_COMMIT` to a full, immutable public GitHub commit in this repository. Only the files listed in `scripts/static-files.mjs` can be served through that route. Reuse the production D1 binding on updates.

To host a separate public copy under your own Cloudflare account, use Node 24 and run these commands from the repository root. Deployment will create or update a Worker and a D1 database and may incur charges under your Cloudflare plan. Check the selected account before deploying.

```sh
npx wrangler@4.173.1 login
npm run deploy:cloudflare
```

On first use the build copies `wrangler.example.jsonc` to a local `wrangler.jsonc`. Keep that file for repeat deployments. Wrangler provisions the DB binding and may prompt to save the assigned database ID. Allow the configuration update and confirm the D1 migration when prompted. On a different machine use the same local configuration with the existing database ID. If the migration needs to be retried, run `npx wrangler@4.173.1 d1 migrations apply DB --remote`.

Once the migration succeeds, share the Worker URL printed by Wrangler. Everyone should open that URL. Choose **Multiplayer → Host room** and share the five-character code. Friends enter the code under **Multiplayer → Join**. The host chooses **Start** when everyone is in the lobby. A room expires six hours after creation. Refresh the same tab and choose **Rejoin** to resume. Keep codes private. The public game URL is accessible to anyone with the address.

To check the bundle without publishing, run `npm run build:cloudflare`, then `npx wrangler@4.173.1 deploy --dry-run`. Run `npx wrangler@4.173.1 d1 migrations apply DB --local` to check the schema locally. For details see [Wrangler provisioning](https://developers.cloudflare.com/workers/wrangler/configuration/#automatic-provisioning) and [D1 migrations](https://developers.cloudflare.com/d1/reference/migrations/).

## Field guide.

| Action | Control |
| --- | --- |
| Select / add units | Click, drag a selection box or hold Shift |
| Select all visible units of a type | Double-click or double-tap a unit |
| Move / focus fire / repair / set rally point | Right-click the target with the appropriate selection |
| Tactical map | M or the expand button on the minimap. M or Esc closes it. |
| Attack-move | Q then click the terrain or minimap |
| Cycle formation for the next group move | G or the formation button below the map |
| Stop selected units | X |
| Select all combat units | F |
| Construction / tech tree | B / T |
| Lay a concrete foundation | C, then tap one tile or drag a rectangle. Hold Shift to repeat |
| Store / recall a control group | Ctrl + 1–9 or Shift + 1–9 to save. Press the number to recall, twice to center. |
| Pan / zoom | Move the mouse to the screen edge, WASD, arrows, middle-drag / mouse wheel |
| Return to headquarters | Space |
| Cancel an order or open the game menu | Esc |

Mouse edge scrolling is on by default. Change it in **Settings → Controls → Pan at screen edges**.

## Build your base.

**Build** and **Support** share the right panel. Use the double arrow to fold it or press **B** to open Build again. Select a building to see its health, current job and commands in a separate panel at the lower right. You can keep placing foundations while training vehicles. The minimap sits at the lower left. Selecting units shows their orders alongside it. Constructors get a build and repair order, haulers get Gather and combat units get larger Move and Attack buttons.

The expand button on the minimap opens the tactical map. The match continues. Tap to center the camera or choose a destination for an active order. With fog of war on, enemy headquarters appear on the field and both maps only while in sight of a unit, an ally or a scan. Autonomous attack routes to hidden headquarters stay hidden. Supply sites remain marked, but their stocks require vision. Red rings mark recent fighting in sight and mint flags show friendly rally points. The objective shrinks to a target button after ten seconds. Tap it to read the objective again. Significant mission changes reopen it.

Credits flash red after an unaffordable purchase, below the cost of a tile or when automatic production needs funds. Red power warns of overload. The population display includes queued units when they fill the last slots. Turning on reduced motion in the operating system keeps these warnings steady.

Go to **Settings → Interface** for a live preview and separate Desktop, Tablet and Phone sizes from 65% to 125%. This browser remembers the settings. The tutorial keeps its guided controls at 100%.

New battles use a 5,600 × 5,600 map. Start with one Command Center and one Constructor. The tutorial adds a practice tank. The Command Center trains extra Constructors.

The Command Center occupies 3 × 3 tiles with one row of concrete around it. Each tile is a 2:1 diamond.

1. Choose **Concrete** or press **C**. Tap once for one tile or drag between opposite corners. The preview shows the size, number of new tiles and price. Release to spend $10 per new tile. Existing concrete and blocked tiles cost nothing. If the total exceeds your balance, the whole order is cancelled. Hold Shift to keep placing concrete.
2. Lay a 2 × 2 foundation, choose **Power** under **Build** and tap the prepared site. An idle Constructor travels there to build the Power Station. Select the construction site to check progress.
3. Build a **Supply Depot**, then **Barracks** and a **Vehicle Factory**. Barracks also unlock Guard Towers. The Factory unlocks the Repair Station and Research Lab. The Lab unlocks the Airfield.

Guard Towers need one tile. Power Stations, Supply Depots, Barracks, Repair Stations and Research Labs use 2 × 2 tiles. Factories and Airfields need 3 × 3. Clear any units from the building footprint.

Amber arrows mark the exit of a Command Center, Supply Depot, Barracks, Vehicle Factory or Airfield while placing a building. Keep that strip clear. You can pave it with concrete. A queued site already reserves its exit. A rally point tells units where to go after leaving the building.

Place up to six additional sites while your Constructors are busy. The build queue above the controls shows progress and missing prerequisites. Click a project to locate it. On a phone, swipe across the queue to see more. Each placement reserves its footprint and charges the full price. Cancel a waiting project with **×** for a full refund. Each free Constructor takes a ready project, so you can build several structures at once.

Start on a green tile along an edge of your own concrete. Touching a corner is insufficient. You can drag in either direction. A rock, another player’s tile or a gap can cut off part of the rectangle. You only pay for the connected tiles. Stay within eight tiles of a completed building.

You can also start a separate outpost beside any stocked supply cache. Keep the cache clear for haulers. Begin within 2½ tiles of the cache and extend to 4½ tiles. Send a Constructor to finish a building and extend the range to eight tiles. Once the cache is depleted, its ground becomes available and the normal connection and range rules apply.

Empty tiles are passable. Sold or destroyed buildings leave their concrete available for reuse while in range. Teammates have separate build ranges and foundations.

Older solo saves keep their terrain, positions and structures. Start a new match to see the new terrain. Previously purchased slabs convert to individual tiles when loaded. Older tutorial checkpoints restart at the first lesson. For multiplayer, all players should reload and create a fresh room after upgrading.

Keep the Command Center alive. A Supply Depot includes a hauler. The gold caches are finite. A Constructor builds and repairs structures. Build a Vehicle Factory and a Research Lab to reach the advanced branches of the tech tree. Maintain power to keep towers firing and queues moving. In the Support tab, use a recon sweep to scout. Repair drones and emergency credit grants unlock at two and five eliminations.

The game has three factions with different bonuses, fourteen structures, eight unit types, twenty-four shared technologies, four exclusive technologies for each faction and three support powers. A unit gains a rank every two eliminations, up to three. Each rank increases its damage.

## Production and fortifications.

Select a producer to see its queue. Each icon groups consecutive identical units. The ring shows progress on the next unit. The building header gives its remaining time and the queue total includes the current power penalty. During placement, look for amber exit markings, blue approach arrows at supply depots and repair stations, and dashed circles for tank servicing or defensive range.

Select a completed building and choose **Manage**. Levels 2 and 3 increase durability and improve the building's function. A producer can repeat one unit when its queue empties. It waits for funds and capacity before charging. Turning repeat off leaves prepaid orders in place. In a Vehicle Factory, link a saved group to send new vehicles to its members. Selecting a group remains local. Linking sends the selected group IDs through the shared command log.

Use **Build → Fortify** to build walls, gates, bunkers, minefields or tank traps on connected concrete. Each uses one tile. Use Shift to place more. A gate opens to both sides and cannot close on a unit. For a wide crossing, open several adjacent gates. Infantry can walk through tank traps. Recon reveals hostile mines. Each minefield is consumed when enemy ground units trigger it.

## Vehicle repairs.

Build a **Repair Station** for $1,000 and supply 4 power. Select the station and set **Repair when below** for your ground vehicles. The default is 35% HP. Set it to 0% to disable automatic trips. Vehicles below the threshold travel to a powered station, repair to full health, then resume their orders or return to their post. Constructors keep their jobs and haulers keep their loads. Manual move or stop orders interrupt a trip. Low power suspends automatic service.

To override the fleet threshold, select vehicles, open **Tactics** below the map and choose **Apply limit**. Choose **Use fleet** to reset the selection. Vehicles leaving for repair at or below 25% health deploy a brief smoke screen. Close observers and scans can still spot them.

## Movement and formations.

Select units and choose **Save group** followed by a slot from 1 to 9. On desktop, use Ctrl with the number or Shift if the browser reserves Ctrl for tab switching. A new assignment replaces the contents of that slot. Tap a saved number to select the surviving members. Double-tap to center the view. The group strip shows the most common unit types, surviving count, mean health and current order. Swipe sideways to see more groups. Control groups are local and included in solo saves.

Select combat units and open **Tactics** for Patrol, Defend area and Escort. For Patrol, choose two positions or hold Shift while adding intermediate points, up to eight in total. For Defend area, set the radius, then choose a center. Escort follows a friendly Hauler, Constructor or Longbow. A new move or hold order ends the assignment.

Friendly vehicles approaching head-on steer aside before meeting. In a narrow pass a vehicle can pull over to let the other column through, then continue to its original destination. Crowding can still slow large formations.

Below the map, set **Autonomous mode** for your selected combat units. **Defend Base** assigns posts near your HQ. **Attack Bases** targets a rival HQ and chooses another when it falls. **Off** cancels the autonomous assignment. **Fire at will** starts enabled. Toggle it to limit fire to explicit orders. **Hold Position** stops movement and pursuit. **Attack** lets you designate a target or attack-move to a location.

Idle combat units automatically protect nearby workers, troops and structures. Up to three units intercept each visible intruder, then return to their posts. Others can still fire within range. A move or attack order takes priority. Use **Stop** or **X** to hold position until the next order.

Select multiple units, press **G** to choose a formation, then right-click a destination. Compact lets units travel at their own speeds. Tactical places armor in front, infantry in the middle and artillery behind. Line, Column, Wedge and Tactical set a common speed limit based on the slowest unit. Routes can split around an obstacle. Each unit looks for its own parking spot near the destination.

Follow the gaps in the sandstone ridges of Cinder Pass, forested bluffs of Eden Valley or ice spurs of Frostline. The highway and its side trails follow clear ground through the passes. You can see roads and barriers on the minimap. Roads are landmarks with normal movement speed. Start a new match to see the network. Old saves keep their original obstacles without overlaying new roads. Ground units steer around them, structures, construction sites, rocks, trees, stocked supply caches and parked units. Aircraft can fly over them. Short grass and gravel are passable. The dashed lines show the current planned route and the rings show the group's target positions. Vehicle tracks fade after a few seconds. Disable **Smoke, dust and explosions** in Graphics to turn off tracks and dust.

## Research and tank ranks.

The fifth tab is unique to your faction. Atlas unlocks armor and ordnance, Sunward improves logistics and power, and Vesper gains mobility and concealment. **Economy**, **Operations**, **Defense** and **Support** each contain two shared paths of three upgrades. Support adds faster utility production, stronger repair drones, larger supply grants and three vision upgrades. The TECH button glows while you have points. A gold dot on a category means it has an affordable upgrade available.

Select upgrades in any category to add them to one research queue. You can schedule a full path in order if you have enough points and a finished Research Lab for tiers II and III. Points are spent when you schedule a project. Use **×** in the queue to cancel a project and refund its cost along with any dependent projects. Other branches keep their places. On small screens swipe the queue sideways.

Choose **Close** or press **T** or **Esc** when ready. Solo action and research pause while the panel is open. Online battles keep running. The tutorial takes you straight back to the guided exercise after its one required upgrade.

During a match, press **T** or click **TECH ★** in the top bar to open Research. Start with 1 Tech Point. Earn another every 60 seconds of game time and every three eliminations. A powered Research Lab reduces the passive interval to 30 seconds. Upgrading a Lab shortens that interval to 20 or 15 seconds. Only the strongest Lab counts. Each upgrade costs 1, 2 or 3 TP according to tier. Cancel an active project to recover the points. Research leaves your credits untouched.

Bulwark tanks begin as Rookies and progress to Veteran, Elite and Ace after 2, 4 and 6 eliminations. Only the firing tank’s rank at the time of the shot increases the size and duration of the impact. This also applies to the single burst on a killing hit. A destroyed tank’s own rank has no effect. Elite and Ace shots add secondary flashes. Audio and combat bonuses are unchanged.

## Battlefield and results.

Wrecks, ruins, craters and scorched ground fade over 20 minutes of game time from the moment of impact. Pausing a solo battle pauses the fade. Vehicles start smoking below 55% health. Below 33%, flames grow as the hull takes more damage. Repairs reduce both effects. Black smoke trails behind a moving engine, while defensive smoke stays pale. Wreck fires burn out within 21 seconds and smoke clears within 34 seconds of game time. These effects do not affect movement or construction. Open **Battle report** after a match to compare cumulative income, surviving combat strength by health-adjusted cost, combat unit losses and kills. The timeline includes research, first contact, attacks, retreats and destroyed structures. Older saves only record new samples.

## Audio and progress.

Play **Settings → Audio → Test effects → Salvo** to compare cannon fire, incoming shells and vehicle destruction in stereo. There are also individual previews for Tank, Impact, Wreck and Collapse.

**Settings → Audio → Unit voices** controls spoken confirmations and attack warnings. Select a crew under **Unit radio** to preview different responses. Combat and support units have distinct lines. Base alarms take priority over regular messages. All eight crews use distinct pre-generated English AI voices from [Supertonic 3](https://huggingface.co/Supertone/supertonic-3) with light radio processing. Tap the same crew again to hear movement, action and warning lines. The game plays local recordings and falls back to captions if audio is unavailable. Zero volume or Mute disables both.

Surveillance Protocol plays in the main menu. During base building, Watchful Silence and Radio Silence sometimes leave 15–30 seconds of quiet between tracks. Wind and game effects continue. Choose **Settings → Audio → Play** or **Next** to skip a break.

Action music starts when four mobile combat units on each side fire in the same area within two game seconds, or six attackers fire at enemy structures there. In a player match your side must be involved. A spectator can hear the change for any battle.

Mechanical March, Mechanical March II or Tactical Reset fades in over five seconds and plays to the end even if combat stops. The next action track starts if a major battle is still underway. Otherwise the base music fades up over three seconds. You can always skip a track manually.

Choose **Settings → Audio → Add MP3 files** to loop a personal playlist in the current tab. Local files stay on your device and play continuously through scene changes. Use **Settings → Audio → Test effects** to audition six examples from the 22 original stereo effects. The game places sounds across the stereo field and attenuates distant sounds. Adjust effects volume, ambient wind and music independently.

The game ships with the effects embedded in `assets/soundbank.js`. Regenerating this file is optional. Run `python3 scripts/soundbank.py` with NumPy, SciPy and FFmpeg with libmp3lame installed if you change the synthesis code.

The solo pause menu offers a manual save slot. Settings, campaign unlocks and saves use browser storage and are specific to the current origin and profile.

## Development.

No third-party packages are required for local play. Run the tests with `node --test test/*.test.mjs`. For a hosted Worker bundle with a D1 binding named `DB`, apply the SQL migration from `drizzle/`, run `bash scripts/build.sh`, then `node scripts/validate-artifact.mjs`. The generated Worker embeds the game and fetches the soundtrack from the public game host. This build step is optional for local use.

Read [HANDOFF.MD](HANDOFF.MD) before making changes. Game artwork was generated for this project. The Barlow Condensed font is distributed under its [SIL Open Font License](assets/Barlow-LICENSE.txt).

